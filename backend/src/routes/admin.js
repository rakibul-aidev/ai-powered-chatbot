import { Router } from "express";
import { getConfig, updateConfig } from "../services/configStore.js";
import { getStats } from "../services/conversationStore.js";
import {
  addDocument,
  listDocuments,
  removeDocument,
  getStats as getKnowledgeStats,
} from "../services/knowledgeStore.js";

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
    knowledge: getKnowledgeStats(),
    uptime: process.uptime(),
    memory: process.memoryUsage(),
  });
});

/**
 * Knowledge base (RAG) management
 * --------------------------------
 * Lets the admin add plain-text documents (FAQs, policies, product docs)
 * that get chunked, indexed with TF-IDF, and retrieved at chat time to
 * ground the bot's answers in the business's own content.
 */

/**
 * GET /api/admin/knowledge
 * List indexed documents.
 */
adminRouter.get("/knowledge", authAdmin, (_req, res) => {
  res.json({ documents: listDocuments() });
});

/**
 * POST /api/admin/knowledge
 * Body: { title?: string, text: string }
 * Adds a document to the knowledge base.
 */
adminRouter.post("/knowledge", authAdmin, (req, res) => {
  const { title, text } = req.body;
  if (!text || typeof text !== "string" || !text.trim()) {
    return res.status(400).json({ error: "text is required" });
  }
  const doc = addDocument(title, text);
  res.json({ success: true, document: doc });
});

/**
 * DELETE /api/admin/knowledge/:docId
 * Removes a document (and its chunks) from the knowledge base.
 */
adminRouter.delete("/knowledge/:docId", authAdmin, (req, res) => {
  const result = removeDocument(Number(req.params.docId));
  res.json({ success: true, ...result });
});
