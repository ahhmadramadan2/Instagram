const express4 = require("express");
const { posts: allPosts } = require("../store");


const searchRouter = express4.Router();


// GET /api/search?q=...
searchRouter.get("/", (req, res) => {
const q = String(req.query.q || "").toLowerCase();
const results = allPosts
.filter((p) => p.caption.toLowerCase().includes(q))
.map((p) => ({ id: p.id, caption: p.caption, imageUrls: p.imageUrls, likesCount: p.likes.size, createdAt: p.createdAt }));
res.json({ posts: results, q });
});


module.exports = searchRouter;