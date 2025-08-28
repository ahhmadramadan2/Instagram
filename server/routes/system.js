const expressSys = require("express");


const systemRouter = expressSys.Router();


// GET /api/health
systemRouter.get("/health", (_req, res) => {
res.json({ ok: true, time: Date.now() });
});


module.exports = systemRouter;