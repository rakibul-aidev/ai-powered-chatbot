export function MessageBubble({ message }) {
  const isUser = message.role === "user";

  return (
    <div style={{ ...styles.row, justifyContent: isUser ? "flex-end" : "flex-start" }}>
      {!isUser && <div style={styles.avatar}>🤖</div>}
      <div style={{
        ...styles.bubble,
        ...(isUser ? styles.userBubble : styles.aiBubble),
      }}>
        <span style={styles.text}>{message.content}</span>
        {message.streaming && <span style={styles.cursor}>▊</span>}
      </div>
      {isUser && <div style={styles.userAvatar}>👤</div>}
    </div>
  );
}

const styles = {
  row: {
    display: "flex",
    alignItems: "flex-end",
    gap: "8px",
    maxWidth: "100%",
  },
  avatar: { fontSize: "24px", flexShrink: 0 },
  userAvatar: { fontSize: "24px", flexShrink: 0 },
  bubble: {
    maxWidth: "72%",
    padding: "10px 14px",
    borderRadius: "16px",
    lineHeight: "1.55",
    fontSize: "15px",
    wordBreak: "break-word",
    whiteSpace: "pre-wrap",
  },
  userBubble: {
    background: "#1a1a2e",
    color: "#fff",
    borderBottomRightRadius: "4px",
  },
  aiBubble: {
    background: "#fff",
    color: "#111827",
    border: "1px solid #e5e7eb",
    borderBottomLeftRadius: "4px",
  },
  text: {},
  cursor: {
    display: "inline-block",
    animation: "blink 1s step-end infinite",
    marginLeft: "2px",
    color: "#9ca3af",
  },
};
