const express2 = require("express");
const { posts: feedPosts, serializePost: serPost } = require("../store");


const feedRouter = express2.Router();


// GET /api/feed (paginated)
feedRouter.get("/", (req, res) => {
const page = Math.max(1, Number(req.query.page || 1));
const pageSize = Math.min(50, Math.max(1, Number(req.query.pageSize || 10)));
const sorted = feedPosts.slice().sort((a, b) => b.createdAt - a.createdAt);
const start = (page - 1) * pageSize;
const items = sorted.slice(start, start + pageSize).map((p) => serPost(p));
res.json({ items, page, pageSize, total: feedPosts.length, hasMore: start + pageSize < feedPosts.length });
});


module.exports = feedRouter;