import { useState, useCallback, useRef } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3001";

export function useChat() {
  const [messages, setMessages] = useState([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState(null);
  const sessionIdRef = useRef(null);
  const abortRef = useRef(null);

  const sendMessage = useCallback(async (userText) => {
    if (!userText.trim() || isStreaming) return;
    setError(null);

    const userMsg = { role: "user", content: userText.trim(), id: Date.now() };
    const assistantMsg = { role: "assistant", content: "", id: Date.now() + 1, streaming: true };

    setMessages((prev) => [...prev, userMsg, assistantMsg]);
    setIsStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch(`${API_URL}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: userText.trim(), sessionId: sessionIdRef.current }),
        signal: controller.signal,
      });

      // Capture session ID from first response
      const sid = res.headers.get("X-Session-Id");
      if (sid) sessionIdRef.current = sid;

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Request failed");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop(); // keep incomplete line

        for (const line of lines) {
          if (line.startsWith("data:")) {
            try {
              const data = JSON.parse(line.slice(5));
              if (data.text) {
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantMsg.id
                      ? { ...m, content: m.content + data.text }
                      : m
                  )
                );
              }
            } catch {}
          }
        }
      }
    } catch (err) {
      if (err.name !== "AbortError") {
        setError(err.message);
        setMessages((prev) => prev.filter((m) => m.id !== assistantMsg.id));
      }
    } finally {
      setIsStreaming(false);
      setMessages((prev) =>
        prev.map((m) => (m.id === assistantMsg.id ? { ...m, streaming: false } : m))
      );
    }
  }, [isStreaming]);

  const clearHistory = useCallback(async () => {
    if (sessionIdRef.current) {
      await fetch(`${API_URL}/api/chat/history/${sessionIdRef.current}`, { method: "DELETE" });
      sessionIdRef.current = null;
    }
    setMessages([]);
  }, []);

  const stop = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  return { messages, isStreaming, error, sendMessage, clearHistory, stop };
}
