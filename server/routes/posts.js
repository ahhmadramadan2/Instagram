// server/routes/posts.js
const express = require("express");
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
const router = express.Router();
const { authRequired } = require("./auth");

// util: normalize user id
function normalizeUserId(id) {
  if (!id) return null;
  const s = String(id);
  return /^\d+$/.test(s) ? Number(s) : s;
}

// util: clean string arrays
function cleanStringArray(arr) {
  if (!Array.isArray(arr)) return [];
  return arr
    .map((x) => (typeof x === "string" ? x.trim() : ""))
    .filter((x) => x.length > 0);
}

// pick a safe demo user ID for fallback
const DEMO_USER_ID = 1; // make sure a user with id=1 exists in your DB

/**
 * CREATE post (auth optional)
 */
router.post("/", async (req, res) => {
  try {
    // parse body
    const body = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});
    const caption = typeof body.caption === "string" ? body.caption : "";
    const imageUrls = cleanStringArray(body.imageUrls);
    const imageCaptions = cleanStringArray(body.imageCaptions);

    if (imageUrls.length === 0) {
      return res.status(400).json({ error: "imageUrls[] required (array of strings)" });
    }

    // try to get userId from auth if present
    let authorId = null;
    try {
      const hdr = req.headers.authorization || "";
      const [, token] = hdr.split(" ");
      if (token) {
        const payload = require("jsonwebtoken").verify(token, process.env.JWT_SECRET || "dev_secret_change_me");
        authorId = normalizeUserId(payload.sub);
      }
    } catch {
      // ignore auth errors, fallback to demo user
    }

    // fallback
    if (!authorId) authorId = DEMO_USER_ID;

    // create post
    const created = await prisma.post.create({
      data: {
        caption,
        imageUrls,
        imageCaptions,
        author: { connect: { id: authorId } },
      },
      include: { author: { select: { id: true, username: true } } },
    });

    return res.status(201).json(created);
  } catch (err) {
    const msg = String(err?.message || err);
    console.error("CREATE POST ERROR:", err);
    return res.status(500).json({ error: "Failed to create post", detail: msg });
  }
});

/** READ one post */
router.get("/:id", async (req, res) => {
  try {
    const post = await prisma.post.findUnique({
      where: { id: req.params.id },
      include: { author: { select: { id: true, username: true } } },
    });
    if (!post) return res.status(404).json({ error: "Post not found" });
    res.json(post);
  } catch (err) {
    console.error("READ POST ERROR:", err);
    res.status(500).json({ error: "Failed to load post" });
  }
});

/** DELETE (owner only, still requires auth) */
router.delete("/:id", authRequired, async (req, res) => {
  try {
    const post = await prisma.post.findUnique({ where: { id: req.params.id } });
    if (!post) return res.status(404).json({ error: "Post not found" });

    const userId = normalizeUserId(req.userId);
    if (String(post.authorId) !== String(userId)) {
      return res.status(403).json({ error: "Forbidden" });
    }

    await prisma.post.delete({ where: { id: req.params.id } });
    res.json({ ok: true, id: req.params.id });
  } catch (err) {
    console.error("DELETE POST ERROR:", err);
    res.status(500).json({ error: "Failed to delete post" });
  }
});

module.exports = router;
