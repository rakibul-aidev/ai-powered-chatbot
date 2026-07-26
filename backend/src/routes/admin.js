import { Router } from "express";
import { getConfig, updateConfig } from "../services/configStore.js";
import { getStats } from "../services/conversationStore.js";

export const adminRouter = Router();

// Simple secret-based auth middleware
const authAdmin = (req, res, next) => {
  const secret = req.headers["x-admin-secret"];
  if (!secret || secret !== process.env.ADMIN_SECRET) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  next();
};

/**
 * GET /api/admin/config
 * Returns full config including system prompt.
 */
adminRouter.get("/config", authAdmin, (_req, res) => {
  res.json(getConfig());
});

/**
 * PUT /api/admin/config
 * Updates bot configuration.
 * Body: { systemPrompt?, model?, maxTokens?, welcomeMessage?, botName?, theme? }
 */
adminRouter.put("/config", authAdmin, (req, res) => {
  const updated = updateConfig(req.body);
  res.json({ success: true, config: updated });
});

/**
 * GET /api/admin/stats
 * Returns server stats.
 */
adminRouter.get("/stats", authAdmin, (_req, res) => {
  res.json({
    ...getStats(),
    uptime: process.uptime(),
    memory: process.memoryUsage(),
  });
});
