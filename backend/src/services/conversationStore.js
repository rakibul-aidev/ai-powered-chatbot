/**
 * Conversation Store
 * ------------------
 * In-memory store for conversation history per session.
 * Each session gets its own message array.
 * Old sessions are pruned after MAX_AGE_MS.
 */

const MAX_MESSAGES = 40;       // per session
const MAX_SESSIONS = 500;
const MAX_AGE_MS = 2 * 60 * 60 * 1000; // 2 hours

const sessions = new Map(); // sessionId -> { messages: [], lastActive: Date }

// Prune old sessions every 10 minutes
setInterval(() => {
  const cutoff = Date.now() - MAX_AGE_MS;
  for (const [id, session] of sessions) {
    if (session.lastActive < cutoff) sessions.delete(id);
  }
  // If still too many, drop oldest
  if (sessions.size > MAX_SESSIONS) {
    const sorted = [...sessions.entries()].sort((a, b) => a[1].lastActive - b[1].lastActive);
    sorted.slice(0, sessions.size - MAX_SESSIONS).forEach(([id]) => sessions.delete(id));
  }
}, 10 * 60 * 1000);


export function getHistory(sessionId) {
  return sessions.get(sessionId)?.messages ?? [];
}

export function addMessage(sessionId, role, content) {
  if (!sessions.has(sessionId)) {
    sessions.set(sessionId, { messages: [], lastActive: Date.now() });
  }
  const session = sessions.get(sessionId);
  session.messages.push({ role, content });
  session.lastActive = Date.now();

  // Keep only the last MAX_MESSAGES (preserve pairs)
  if (session.messages.length > MAX_MESSAGES) {
    session.messages = session.messages.slice(-MAX_MESSAGES);
  }
}

export function clearHistory(sessionId) {
  sessions.delete(sessionId);
}

export function getStats() {
  return { activeSessions: sessions.size };
}
