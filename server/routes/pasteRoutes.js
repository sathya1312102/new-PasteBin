const express = require("express");
const router = express.Router();
const Paste = require("../models/Paste");

const now = (req) => {
  if (process.env.TEST_MODE === "1" && req.headers["x-test-now-ms"]) {
    return new Date(parseInt(req.headers["x-test-now-ms"]));
  }
  return new Date();
};

// ✅ Health check
router.get("/api/healthz", async (req, res) => {
  try {
    await Paste.findOne();
    res.json({ ok: true });
  } catch {
    res.status(500).json({ ok: false });
  }
});

// ✅ Create Paste
router.post("/api/pastes", async (req, res) => {
  const { content, ttl_seconds, max_views } = req.body;

  if (!content || typeof content !== "string" || content.trim() === "") {
    return res.status(400).json({ error: "Invalid content" });
  }
  if (ttl_seconds !== undefined && ttl_seconds < 1) {
    return res.status(400).json({ error: "Invalid ttl_seconds" });
  }
  if (max_views !== undefined && max_views < 1) {
    return res.status(400).json({ error: "Invalid max_views" });
  }

  const paste = await Paste.create({
    content,
    ttlSeconds: ttl_seconds ?? null,
    maxViews: max_views ?? null
  });

  res.status(201).json({
    id: paste._id.toString(),
    url: `${req.protocol}://${req.get("host")}/p/${paste._id}`
  });
});

// ✅ Fetch Paste (API)
router.get("/api/pastes/:id", async (req, res) => {
  const paste = await Paste.findById(req.params.id);
  if (!paste) return res.status(404).json({ error: "Not found" });

  const currentTime = now(req);

  if (paste.ttlSeconds) {
    const expiresAt = new Date(paste.createdAt.getTime() + paste.ttlSeconds * 1000);
    if (currentTime > expiresAt) {
      return res.status(404).json({ error: "Expired" });
    }
  }

  if (paste.maxViews && paste.views >= paste.maxViews) {
    return res.status(404).json({ error: "View limit exceeded" });
  }

  paste.views += 1;
  await paste.save();

  res.json({
    content: paste.content,
    remaining_views: paste.maxViews
      ? paste.maxViews - paste.views
      : null,
    expires_at: paste.ttlSeconds
      ? new Date(paste.createdAt.getTime() + paste.ttlSeconds * 1000)
      : null
  });
});

// ✅ HTML View (THIS FIXES YOUR ERROR)
router.get("/p/:id", async (req, res) => {
  const paste = await Paste.findById(req.params.id);
  if (!paste) return res.status(404).send("Not Found");

  const currentTime = now(req);

  if (paste.ttlSeconds) {
    const expiresAt = new Date(paste.createdAt.getTime() + paste.ttlSeconds * 1000);
    if (currentTime > expiresAt) return res.status(404).send("Expired");
  }

  if (paste.maxViews && paste.views >= paste.maxViews) {
    return res.status(404).send("View limit exceeded");
  }

  paste.views += 1;
  await paste.save();

  res.send(`
    <html>
      <body>
        <pre>${paste.content.replace(/</g, "&lt;")}</pre>
      </body>
    </html>
  `);
});

module.exports = router;
