// server/routes/posts.js
const express = require("express");
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
const router = express.Router();
const { authRequired } = require("./auth");

// CREATE post (requires login)
router.post("/", authRequired, async (req, res, next) => {
  try {
    const { imageUrls, caption = "", imageCaptions = [] } = req.body || {};
    if (!Array.isArray(imageUrls) || imageUrls.length === 0)
      return res.status(400).json({ error: "imageUrls[] required" });

    const cleanUrls = imageUrls.filter((u) => typeof u === "string" && u.trim());
    if (cleanUrls.length === 0)
      return res.status(400).json({ error: "imageUrls[] required" });

    const post = await prisma.post.create({
      data: {
        authorId: req.userId,
        imageUrls: cleanUrls,
        caption,
        imageCaptions,
      },
      include: { author: { select: { id: true, username: true } } },
    });

    res.status(201).json(post);
  } catch (err) {
    next(err);
  }
});

// READ one
router.get("/:id", async (req, res, next) => {
  try {
    const post = await prisma.post.findUnique({
      where: { id: req.params.id },
      include: { author: { select: { id: true, username: true } } },
    });
    if (!post) return res.status(404).json({ error: "Post not found" });
    res.json(post);
  } catch (err) {
    next(err);
  }
});

// DELETE (owner only)
router.delete("/:id", authRequired, async (req, res, next) => {
  try {
    const found = await prisma.post.findUnique({ where: { id: req.params.id } });
    if (!found) return res.status(404).json({ error: "Post not found" });
    if (found.authorId !== req.userId) return res.status(403).json({ error: "Forbidden" });

    await prisma.post.delete({ where: { id: req.params.id } });
    res.json({ ok: true, id: req.params.id });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
