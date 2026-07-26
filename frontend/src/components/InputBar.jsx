import { useState, useRef } from "react";

export function InputBar({ onSend, onStop, isStreaming, onClear }) {
  const [text, setText] = useState("");
  const textareaRef = useRef(null);

  const handleSend = () => {
    if (!text.trim() || isStreaming) return;
    onSend(text);
    setText("");
    textareaRef.current?.focus();
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div style={styles.container}>
      <button onClick={onClear} style={styles.clearBtn} title="Clear conversation">
        🗑️
      </button>
      <textarea
        ref={textareaRef}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Type a message… (Enter to send, Shift+Enter for newline)"
        style={styles.textarea}
        rows={1}
        disabled={false}
      />
      {isStreaming ? (
        <button onClick={onStop} style={styles.stopBtn}>⏹ Stop</button>
      ) : (
        <button
          onClick={handleSend}
          disabled={!text.trim()}
          style={{ ...styles.sendBtn, opacity: text.trim() ? 1 : 0.4 }}
        >
          Send ↑
        </button>
      )}
    </div>
  );
}

const styles = {
  container: {
    display: "flex",
    alignItems: "flex-end",
    gap: "8px",
    padding: "12px 16px",
    borderTop: "1px solid #e5e7eb",
    background: "#fff",
  },
  textarea: {
    flex: 1,
    resize: "none",
    border: "1px solid #d1d5db",
    borderRadius: "10px",
    padding: "10px 14px",
    fontSize: "15px",
    fontFamily: "inherit",
    outline: "none",
    lineHeight: "1.5",
    maxHeight: "120px",
    overflowY: "auto",
  },
  sendBtn: {
    background: "#1a1a2e",
    color: "#fff",
    border: "none",
    borderRadius: "10px",
    padding: "10px 18px",
    fontSize: "14px",
    fontWeight: "600",
    cursor: "pointer",
    whiteSpace: "nowrap",
  },
  stopBtn: {
    background: "#ef4444",
    color: "#fff",
    border: "none",
    borderRadius: "10px",
    padding: "10px 18px",
    fontSize: "14px",
    fontWeight: "600",
    cursor: "pointer",
  },
  clearBtn: {
    background: "none",
    border: "none",
    fontSize: "18px",
    cursor: "pointer",
    padding: "6px",
    borderRadius: "6px",
    opacity: 0.6,
  },
};
