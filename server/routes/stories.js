// server/routes/stories.js
const express = require('express');
const { me: meUser, stories, newId: nid } = require('../store');

const router = express.Router();

/**
 * DELETE /api/stories/:id
 * - Robust to number/string ID mismatch
 */
router.delete('/:id', (req, res) => {
  const id = String(req.params.id);
  const idx = stories.findIndex((s) => String(s?.id) === id);
  if (idx === -1) return res.status(404).json({ error: 'Story not found' });

  const removed = stories.splice(idx, 1)[0];
  res.json({ ok: true, id: String(removed.id) });
});

/**
 * POST /api/stories
 * Body: { imageUrl: string }  // (later you can add mediaBase64 or multipart)
 */
router.post('/', (req, res) => {
  const { imageUrl } = req.body || {};

  if (typeof imageUrl !== 'string' || !imageUrl.trim()) {
    return res.status(400).json({ error: 'imageUrl required' });
  }

  // Basic URL-ish check (keeps data: URLs too)
  const url = imageUrl.trim();
  if (!/^((https?:)?\/\/|data:)/i.test(url)) {
    return res.status(400).json({ error: 'imageUrl must be an http(s) URL or data URI' });
  }

  const story = {
    id: nid(),                // may be number; we normalize to string on output
    userId: meUser.id,
    imageUrl: url,
    createdAt: Date.now(),
  };

  stories.unshift(story);
  res.status(201).json({
    ...story,
    id: String(story.id),     // normalize for the client
  });
});

/**
 * GET /api/stories
 * - Sorted newest-first
 * - IDs normalized to string to avoid client-side type issues
 */
router.get('/', (_req, res) => {
  const sorted = (Array.isArray(stories) ? stories : [])
    .slice()
    .sort((a, b) => (b?.createdAt ?? 0) - (a?.createdAt ?? 0));

  res.set('Cache-Control', 'no-store');
  res.json(sorted.map((s) => ({ ...s, id: String(s.id) })));
});

module.exports = router;
