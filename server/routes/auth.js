// server/routes/auth.js
const express = require("express");
const router = express.Router();
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET || "dev_secret_change_me";

// parse weird bodies that arrive as a raw string
function coerceJsonBody(req, res) {
  if (typeof req.body === "string") {
    try {
      req.body = JSON.parse(req.body);
    } catch {
      res.status(400).json({ error: "Invalid JSON" });
      return false;
    }
  }
  return true;
}

function makeToken(user) {
  return jwt.sign({ sub: user.id }, JWT_SECRET, { expiresIn: "7d" });
}

// POST /api/auth/register
router.post("/register", async (req, res, next) => {
  if (!coerceJsonBody(req, res)) return;
  try {
    const { username, email, password } = req.body || {};
    if (!username || !email || !password) {
      return res.status(400).json({ error: "username, email, password required" });
    }

    const hash = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: { username, email, passwordHash: hash },
      select: { id: true, username: true, email: true, createdAt: true },
    });

    const token = makeToken(user);
    res.status(201).json({ user, token });
  } catch (err) {
    // unique constraint → 409
    if (err.code === "P2002") {
      return res.status(409).json({ error: "username or email already exists" });
    }
    next(err);
  }
});

// POST /api/auth/login  (identifier = email OR username)
router.post("/login", async (req, res, next) => {
  if (!coerceJsonBody(req, res)) return;
  try {
    const { email, username, identifier, password } = req.body || {};
    const lookup = (email || username || identifier || "").trim();
    if (!lookup || !password) {
      return res.status(400).json({ error: "email/username and password required" });
    }

    const user = await prisma.user.findFirst({
      where: { OR: [{ email: lookup }, { username: lookup }] },
    });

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
    next(err);
  }
});

module.exports = router;
module.exports.authRequired = (req, res, next) => {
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
};
