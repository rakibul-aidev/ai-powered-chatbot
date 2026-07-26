/**
 * Config Store
 * ------------
 * In-memory config that can be updated live via the admin API.
 * In production, persist to a file or database.
 */

let config = {
  model: "claude-opus-4-8",
  maxTokens: 1024,
  systemPrompt:
    "You are a helpful, friendly AI assistant. Answer questions clearly and concisely. " +
    "If you don't know something, say so honestly rather than guessing.",
  welcomeMessage: "Hi! I'm your AI assistant. How can I help you today?",
  botName: "AI Assistant",
  theme: "light",
};

export const getConfig = () => ({ ...config });

export const updateConfig = (updates) => {
  const allowed = ["model", "maxTokens", "systemPrompt", "welcomeMessage", "botName", "theme"];
  for (const key of allowed) {
    if (updates[key] !== undefined) config[key] = updates[key];
  }
  return getConfig();
};
