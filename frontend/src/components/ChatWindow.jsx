import { useEffect, useRef } from "react";
import { MessageBubble } from "./MessageBubble.jsx";

export function ChatWindow({ messages, isStreaming, welcomeMessage, botName }) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <div style={styles.window}>
      {messages.length === 0 ? (
        <div style={styles.empty}>
          <div style={styles.emptyIcon}>🤖</div>
          <div style={styles.emptyTitle}>{botName || "AI Assistant"}</div>
          <div style={styles.emptyMsg}>{welcomeMessage || "How can I help you today?"}</div>
        </div>
      ) : (
        messages.map((msg) => (
          <MessageBubble key={msg.id} message={msg} />
        ))
      )}
      {isStreaming && messages[messages.length - 1]?.streaming && (
        <div style={styles.typing}>
          <span style={styles.dot} />
          <span style={{ ...styles.dot, animationDelay: "0.15s" }} />
          <span style={{ ...styles.dot, animationDelay: "0.3s" }} />
        </div>
      )}
      <div ref={bottomRef} />
    </div>
  );
}

const styles = {
  window: {
    flex: 1,
    overflowY: "auto",
    padding: "16px",
    display: "flex",
    flexDirection: "column",
    gap: "12px",
    background: "#f8f9fa",
  },
  empty: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    height: "100%",
    gap: "12px",
    color: "#6b7280",
  },
  emptyIcon: { fontSize: "48px" },
  emptyTitle: { fontSize: "20px", fontWeight: "700", color: "#111827" },
  emptyMsg: { fontSize: "15px" },
  typing: { display: "flex", gap: "4px", padding: "4px 8px", alignSelf: "flex-start" },
  dot: {
    width: "8px", height: "8px", borderRadius: "50%",
    background: "#9ca3af", display: "inline-block",
    animation: "bounce 0.6s infinite alternate",
  },
};
