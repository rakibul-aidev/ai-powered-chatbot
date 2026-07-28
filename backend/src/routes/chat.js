import { Router } from "express";
import { v4 as uuid } from "uuid";
import { streamChat } from "../services/llm.js";
import { getHistory, addMessage, clearHistory } from "../services/conversationStore.js";
import { getConfig } from "../services/configStore.js";
import { retrieve } from "../services/knowledgeStore.js";

export const chatRouter = Router();

/**
 * POST /api/chat
 * Body: { message: string, sessionId?: string }
 * Streams SSE response.
 */
chatRouter.post("/", async (req, res) => {
  const { message, sessionId: clientSessionId } = req.body;

  if (!message || typeof message !== "string" || !message.trim()) {
    return res.status(400).json({ error: "message is required" });
  }
  if (message.length > 4000) {
    return res.status(400).json({ error: "message too long (max 4000 chars)" });
  }

  const sessionId = clientSessionId || uuid();

  // Build message history
  const history = getHistory(sessionId);
  addMessage(sessionId, "user", message.trim());
  const messages = [...history, { role: "user", content: message.trim() }];

  // Track assistant response for history
  let assistantText = "";
  const originalWrite = res.write.bind(res);
  res.write = (chunk, ...args) => {
    try {
      const str = chunk.toString();
      const deltaMatch = str.match(/"text":"([^"]+)"/);
      if (deltaMatch) assistantText += deltaMatch[1];
    } catch {}
    return originalWrite(chunk, ...args);
  };

  const originalEnd = res.end.bind(res);
  res.end = (...args) => {
    if (assistantText) addMessage(sessionId, "assistant", assistantText);
    return originalEnd(...args);
  };

  // Add session ID to first response header
  res.setHeader("X-Session-Id", sessionId);

  // RAG: pull the most relevant knowledge-base chunks for this message, if any are indexed
  const retrievedChunks = retrieve(message.trim(), 3);

  await streamChat(messages, res, retrievedChunks);
});

/**
 * GET /api/chat/config
 * Returns public bot config (no secrets).
 */
chatRouter.get("/config", (_req, res) => {
  const { model, welcomeMessage, botName, theme } = getConfig();
  res.json({ model, welcomeMessage, botName, theme });
});

/**
 * DELETE /api/chat/history/:sessionId
 * Clears conversation history for a session.
 */
chatRouter.delete("/history/:sessionId", (req, res) => {
  clearHistory(req.params.sessionId);
  res.json({ cleared: true });
});
