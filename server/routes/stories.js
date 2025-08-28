const express3 = require("express");
const { me: meUser, stories, newId: nid } = require("../store");


const storiesRouter = express3.Router();

// DELETE /api/stories/:id  (remove a story)
storiesRouter.delete("/:id", (req, res) => {
  const idx = stories.findIndex((s) => s.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Story not found" });
  const removed = stories.splice(idx, 1)[0];
  res.json({ ok: true, id: removed.id });
});

// POST /api/stories (create story)
storiesRouter.post("/", (req, res) => {
const { imageUrl } = req.body || {};
if (typeof imageUrl !== "string" || !imageUrl.trim()) {
return res.status(400).json({ error: "imageUrl required" });
}
const story = { id: nid(), userId: meUser.id, imageUrl: imageUrl.trim(), createdAt: Date.now() };
stories.unshift(story);
res.status(201).json(story);
});


// GET /api/stories
storiesRouter.get("/", (_req, res) => {
res.json(stories);
});


module.exports = storiesRouter;