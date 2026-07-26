import { useState, useEffect } from "react";
import { ChatWindow } from "./components/ChatWindow.jsx";
import { InputBar } from "./components/InputBar.jsx";
import { AdminPanel } from "./components/AdminPanel.jsx";
import { useChat } from "./hooks/useChat.js";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3001";

export default function App() {
  const { messages, isStreaming, error, sendMessage, clearHistory, stop } = useChat();
  const [botConfig, setBotConfig] = useState({ botName: "AI Assistant", welcomeMessage: "" });
  const isAdmin = window.location.pathname === "/admin";

  useEffect(() => {
    fetch(`${API_URL}/api/chat/config`)
      .then((r) => r.json())
      .then(setBotConfig)
      .catch(() => {});
  }, []);

  if (isAdmin) return <AdminPanel />;

  return (
    <div style={styles.root}>
      <style>{`
        @keyframes bounce { from { transform: translateY(0); } to { transform: translateY(-6px); } }
        @keyframes blink { 0%, 100% { opacity: 1; } 50% { opacity: 0; } }
        * { box-sizing: border-box; }
        body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }
      `}</style>

      {/* Header */}
      <div style={styles.header}>
        <div style={styles.headerLeft}>
          <span style={styles.headerIcon}>🤖</span>
          <span style={styles.headerName}>{botConfig.botName}</span>
        </div>
        <div style={styles.headerRight}>
          <span style={styles.onlineDot} />
          <span style={{ fontSize: "12px", color: "#6b7280" }}>Online</span>
        </div>
      </div>

      {/* Chat */}
      <ChatWindow
        messages={messages}
        isStreaming={isStreaming}
        welcomeMessage={botConfig.welcomeMessage}
        botName={botConfig.botName}
      />

      {/* Error */}
      {error && (
        <div style={styles.error}>⚠️ {error}</div>
      )}

      {/* Input */}
      <InputBar
        onSend={sendMessage}
        onStop={stop}
        onClear={clearHistory}
        isStreaming={isStreaming}
      />
    </div>
  );
}

const styles = {
  root: {
    display: "flex",
    flexDirection: "column",
    height: "100vh",
    maxWidth: "800px",
    margin: "0 auto",
    boxShadow: "0 0 40px rgba(0,0,0,.08)",
    background: "#fff",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "14px 20px",
    borderBottom: "1px solid #e5e7eb",
    background: "#1a1a2e",
    color: "#fff",
  },
  headerLeft: { display: "flex", alignItems: "center", gap: "10px" },
  headerIcon: { fontSize: "22px" },
  headerName: { fontWeight: "700", fontSize: "16px" },
  headerRight: { display: "flex", alignItems: "center", gap: "6px" },
  onlineDot: {
    width: "8px", height: "8px", borderRadius: "50%",
    background: "#10b981", boxShadow: "0 0 0 2px rgba(16,185,129,.3)",
  },
  error: {
    margin: "0 16px 8px",
    padding: "10px 14px",
    background: "#fef2f2",
    border: "1px solid #fecaca",
    borderRadius: "8px",
    color: "#dc2626",
    fontSize: "14px",
  },
};
