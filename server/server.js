
require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { Pool } = require("pg");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const feedRoutes = require('./routes/feed');
const storiesRoutes = require('./routes/stories');
const { requestLogger } = require('./middleware/logger');
const postsRouter = require("./routes/posts");

const JWT_SECRET = process.env.JWT_SECRET || "dev_secret_change_me";

const app = express();

// --- middleware
app.use(cors({ origin: ["http://localhost:5173"], credentials: true }));
app.use(express.json({ limit: "25mb" }));
app.use(express.urlencoded({ extended: true ,limit: '25mb'}));


app.use(requestLogger);

// routes
app.use('/api/feed', feedRoutes);
app.use('/api/stories', storiesRoutes);
app.use("/api/posts", postsRouter);

// tiny request logger (dev)
app.use((req, res, next) => {
  const ct = req.headers['content-type'] || '-';
  const len = req.headers['content-length'] || 0;
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl} ct=${ct} len=${len}`);
  next();
});


// ---- Postgres pool ----
const pool = new Pool({
  connectionString: process.env.DATABASE_URL, // e.g. postgresql://user:pass@localhost:5432/mydb?schema=public
  // ssl: { rejectUnauthorized: false }, // enable if needed in prod
});

// helpers
async function q(text, params = []) {
  const { rows } = await pool.query(text, params);
  return rows;
}
async function withTx(fn) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
}

// Ensure at least one user exists (used for guest posts)
async function ensureDefaultUserId() {
  const rows = await q(`SELECT id FROM users ORDER BY created_at NULLS FIRST, id ASC LIMIT 1`);
  if (rows.length) return rows[0].id;

  const created = await q(
    `INSERT INTO users (username, email, password_hash)
     VALUES ('demo', 'demo@example.com', 'x')
     RETURNING id`
  );
  return created[0].id;
}

// --- Health checks
app.get("/health", (_req, res) => res.json({ ok: true }));
app.get("/", (_req, res) => res.json({ ok: true, service: "api", time: Date.now() }));
app.get("/api/health", async (_req, res) => {
  try {
    await q(`SELECT 1`);
    res.json({ ok: true, db: "up" });
  } catch (e) {
    console.error("DB health check failed:", e);
    res.status(500).json({ ok: false, db: "down" });
  }
});

// =========================================================
// AUTH (pg-based; email OR username)
// =========================================================

function makeToken(user) {
  return jwt.sign({ sub: user.id }, JWT_SECRET, { expiresIn: "7d" });
}

function authRequired(req, res, next) {
  try {
    const hdr = req.headers.authorization || "";
    const [, token] = hdr.split(" ");
    if (!token) return res.status(401).json({ error: "Unauthorized" });
    const payload = jwt.verify(token, JWT_SECRET);
    req.userId = payload.sub;
    next();
  } catch {
    return res.status(401).json({ error: "Unauthorized" });
  }
}

// POST /api/auth/register
app.post("/api/auth/register", async (req, res) => {
  try {
    // PowerShell sometimes sends body as a string; coerce if needed
    if (typeof req.body === "string") req.body = JSON.parse(req.body);

    const { username, email, password } = req.body || {};
    if (!username || !email || !password) {
      return res.status(400).json({ error: "username, email, password required" });
    }
    const hash = await bcrypt.hash(password, 12);

    const rows = await q(
      `INSERT INTO users (username, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, username, email, created_at AS "createdAt"`,
      [username, email, hash]
    );

    const user = rows[0];
    const token = makeToken(user);
    res.status(201).json({ user, token });
  } catch (err) {
    // unique violation code (Postgres)
    if (err && err.code === "23505") {
      return res.status(409).json({ error: "username or email already exists" });
    }
    console.error("REGISTER ERROR:", err);
    res.status(500).json({ error: "Internal Server Error", detail: err?.message });
  }
});

// POST /api/auth/login  (identifier can be email OR username)
app.post("/api/auth/login", async (req, res) => {
  try {
    if (typeof req.body === "string") req.body = JSON.parse(req.body);

    const { email, username, identifier, password } = req.body || {};
    const lookup = (email || username || identifier || "").trim();
    if (!lookup || !password) {
      return res.status(400).json({ error: "email/username and password required" });
    }

    const userRows = await q(
      `SELECT id, username, email, password_hash AS "passwordHash", created_at AS "createdAt"
       FROM users
       WHERE email = $1 OR username = $1
       LIMIT 1`,
      [lookup]
    );
    const user = userRows[0];
    if (!user || !user.passwordHash) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const ok = await bcrypt.compare(password, user.passwordHash).catch(() => false);
    if (!ok) return res.status(401).json({ error: "Invalid credentials" });

    const token = makeToken(user);
    res.json({
      user: { id: user.id, username: user.username, email: user.email, createdAt: user.createdAt },
      token,
    });
  } catch (err) {
    console.error("LOGIN ERROR:", err);
    res.status(500).json({ error: "Internal Server Error", detail: err?.message });
  }
});

// GET /api/auth/me
app.get("/api/auth/me", authRequired, async (req, res) => {
  try {
    const rows = await q(
      `SELECT id, username, email, avatar_url AS "avatarUrl", created_at AS "createdAt"
       FROM users
       WHERE id = $1`,
      [req.userId]
    );
    const user = rows[0];
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json({ user });
  } catch (err) {
    console.error("ME ERROR:", err);
    res.status(500).json({ error: "Internal Server Error", detail: err?.message });
  }
});

// =========================================================
// FEED / POSTS / STORIES (pg-based)
// =========================================================

// FEED (posts only; sorted newest first; paginated)
app.get("/api/feed", async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page || "1", 10), 1);
    const pageSize = Math.min(Math.max(parseInt(req.query.pageSize || "10", 10), 1), 50);
    const offset = (page - 1) * pageSize;

    const items = await q(
      `SELECT id, author_id AS "authorId", caption,
              image_urls AS "imageUrls", image_captions AS "imageCaptions",
              likes_count AS "likesCount", comments_count AS "commentsCount",
              created_at AS "createdAt"
       FROM posts
       ORDER BY created_at DESC
       LIMIT $1 OFFSET $2`,
      [pageSize, offset]
    );
    res.json({ items });
  } catch (e) {
    console.error("FEED ERROR:", e);
    res.status(500).json({ error: "Failed to load feed", detail: e?.message });
  }
});

// CREATE POST (author optional → falls back to default user)
app.post("/api/posts", async (req, res) => {
  try {
    if (typeof req.body === "string") req.body = JSON.parse(req.body);

    const { imageUrls, caption = "" } = req.body || {};
    if (!Array.isArray(imageUrls) || imageUrls.length === 0) {
      return res.status(400).json({ error: "imageUrls must be a non-empty array" });
    }

    const authorId = await ensureDefaultUserId();

    const rows = await q(
      `INSERT INTO posts (author_id, caption, image_urls, image_captions)
       VALUES ($1, $2, $3, $4)
       RETURNING id, author_id AS "authorId", caption,
                 image_urls AS "imageUrls", image_captions AS "imageCaptions",
                 likes_count AS "likesCount", comments_count AS "commentsCount",
                 created_at AS "createdAt"`,
      [authorId, caption, imageUrls, []]
    );
    res.status(201).json(rows[0]);
  } catch (e) {
    console.error("CREATE POST ERROR:", e);
    res.status(500).json({ error: "Failed to create post", detail: e?.message });
  }
});

// helper: ensure post_likes table exists (dev)
async function ensurePostLikesTable() {
  try {
    await q(`SELECT 1 FROM post_likes LIMIT 1`);
  } catch {
    // create a generic table without FKs (works with INT or UUID ids)
    await q(`
      CREATE TABLE IF NOT EXISTS post_likes (
        user_id TEXT NOT NULL,
        post_id TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        PRIMARY KEY (user_id, post_id)
      )
    `);
    // NOTE: We store ids as TEXT so it works whether your ids are UUID or INT.
  }
}

// TOGGLE LIKE (per-user via default user; dev-friendly)
app.post("/api/posts/:id/like", async (req, res) => {
  const postId = String(req.params.id); // keep as string to support UUID or INT
  try {
    await ensurePostLikesTable();
    const userId = String(await ensureDefaultUserId());

    const result = await withTx(async (client) => {
      const exists = await client.query(
        `SELECT 1 FROM post_likes WHERE user_id = $1 AND post_id = $2`,
        [userId, postId]
      );

      let liked;
      if (exists.rows.length) {
        await client.query(`DELETE FROM post_likes WHERE user_id = $1 AND post_id = $2`, [userId, postId]);
        liked = false;
      } else {
        await client.query(`INSERT INTO post_likes (user_id, post_id) VALUES ($1, $2)`, [userId, postId]);
        liked = true;
      }

      const cnt = await client.query(
        `SELECT COUNT(*)::int AS "likesCount" FROM post_likes WHERE post_id = $1`,
        [postId]
      );
      const likesCount = cnt.rows[0]?.likesCount ?? 0;

      // update posts.likes_count (cast post_id if needed)
      await client.query(
        `UPDATE posts SET likes_count = $2 WHERE id::text = $1`,
        [postId, likesCount]
      );

      return { liked, likesCount };
    });

    res.json(result);
  } catch (e) {
    console.error("LIKE ERROR:", e);
    res.status(500).json({ error: "Failed to toggle like", detail: e?.message });
  }
});

// DELETE POST
app.delete("/api/posts/:id", async (req, res) => {
  const id = String(req.params.id);
  try {
    await q(`DELETE FROM posts WHERE id::text = $1`, [id]);
    res.json({ ok: true, id });
  } catch (e) {
    console.error("DELETE POST ERROR:", e);
    res.status(404).json({ error: "Post not found", detail: e?.message });
  }
});

// GET STORIES (active only)
app.get("/api/stories", async (_req, res) => {
  try {
    const rows = await q(
      `SELECT id, author_id AS "authorId", image_url AS "imageUrl",
              caption, created_at AS "createdAt", expires_at AS "expiresAt"
       FROM stories
       WHERE expires_at > now()
       ORDER BY created_at DESC`
    );
    res.json(rows);
  } catch (e) {
    console.error("STORIES ERROR:", e);
    res.status(500).json({ error: "Failed to load stories", detail: e?.message });
  }
});

// CREATE STORY
app.post("/api/stories", async (req, res) => {
  try {
    if (typeof req.body === "string") req.body = JSON.parse(req.body);

    const { imageUrl, caption = "", expiresInHours = 24 } = req.body || {};
    if (!imageUrl || typeof imageUrl !== "string") {
      return res.status(400).json({ error: "imageUrl is required" });
    }
    const authorId = await ensureDefaultUserId();

    const rows = await q(
      `INSERT INTO stories (author_id, image_url, caption, expires_at)
       VALUES ($1, $2, $3, now() + ($4 || ' hours')::interval)
       RETURNING id, author_id AS "authorId", image_url AS "imageUrl",
                 caption, created_at AS "createdAt", expires_at AS "expiresAt"`,
      [authorId, imageUrl, caption, String(expiresInHours)]
    );
    res.status(201).json(rows[0]);
  } catch (e) {
    console.error("CREATE STORY ERROR:", e);
    res.status(500).json({ error: "Failed to create story", detail: e?.message });
  }
});

// DELETE STORY
app.delete("/api/stories/:id", async (req, res) => {
  const id = String(req.params.id);
  try {
    await q(`DELETE FROM stories WHERE id::text = $1`, [id]);
    res.json({ ok: true, id });
  } catch (e) {
    console.error("DELETE STORY ERROR:", e);
    res.status(404).json({ error: "Story not found", detail: e?.message });
  }
});

// --- error handler (keep last)
app.use((err, req, res, _next) => {
  console.error("ERROR:", err);
  const payload = { error: "Internal Server Error" };
  if (process.env.NODE_ENV !== "production") {
    payload.detail = err?.message || String(err);
    if (err?.code) payload.code = err.code;
    if (err?.stack) payload.stack = err.stack.split("\n").slice(0, 6);
  }
  res.status(500).json(payload);
});

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => console.log(`API on http://localhost:${PORT}`));
