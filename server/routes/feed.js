// server/routes/feed.js
const express = require('express');
const { posts: feedPosts, serializePost: serPost } = require('../store');

const router = express.Router();

/**
 * GET /api/feed?page=1&pageSize=10
 * - page:      >= 1 (default 1)
 * - pageSize:  1..50 (default 10)
 */
router.get('/', (req, res) => {
  // Parse & clamp query params
  const pageRaw = parseInt(req.query.page, 10);
  const pageSizeRaw = parseInt(req.query.pageSize, 10);

  const page = Number.isFinite(pageRaw) && pageRaw > 0 ? pageRaw : 1;
  const pageSize = Number.isFinite(pageSizeRaw)
    ? Math.min(50, Math.max(1, pageSizeRaw))
    : 10;

  // Sort newest first; tolerate missing createdAt
  const sorted = (Array.isArray(feedPosts) ? feedPosts : [])
    .slice()
    .sort((a, b) => (b?.createdAt ?? 0) - (a?.createdAt ?? 0));

  const total = sorted.length;
  const start = (page - 1) * pageSize;

  // If page is beyond the end, return empty set (not 400)
  const slice =
    start >= total ? [] : sorted.slice(start, start + pageSize);

  const items = slice.map((p) => serPost(p));
  const hasMore = start + items.length < total;

  // Optional: avoid caching during dev
  res.set('Cache-Control', 'no-store');

  res.json({ items, page, pageSize, total, hasMore });
});

module.exports = router;
