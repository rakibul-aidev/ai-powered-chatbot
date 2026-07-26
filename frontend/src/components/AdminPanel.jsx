import { useState, useEffect } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3001";

export function AdminPanel() {
  const [config, setConfig] = useState(null);
  const [secret, setSecret] = useState("");
  const [authed, setAuthed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  const login = async () => {
    const res = await fetch(`${API_URL}/api/admin/config`, {
      headers: { "x-admin-secret": secret },
    });
    if (res.ok) {
      setConfig(await res.json());
      setAuthed(true);
    } else {
      setMsg("Invalid secret");
    }
  };

  const save = async () => {
    setSaving(true);
    setMsg("");
    const res = await fetch(`${API_URL}/api/admin/config`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", "x-admin-secret": secret },
      body: JSON.stringify(config),
    });
    setSaving(false);
    setMsg(res.ok ? "✅ Saved!" : "❌ Save failed");
  };

  const update = (key, val) => setConfig((c) => ({ ...c, [key]: val }));

  if (!authed) return (
    <div style={styles.loginBox}>
      <h2 style={styles.title}>Admin Panel</h2>
      <input
        type="password" placeholder="Admin secret" value={secret}
        onChange={(e) => setSecret(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && login()}
        style={styles.input}
      />
      <button onClick={login} style={styles.btn}>Login</button>
      {msg && <p style={{ color: "red" }}>{msg}</p>}
    </div>
  );

  return (
    <div style={styles.panel}>
      <h2 style={styles.title}>Bot Configuration</h2>

      <label style={styles.label}>Bot Name</label>
      <input value={config.botName} onChange={(e) => update("botName", e.target.value)} style={styles.input} />

      <label style={styles.label}>Welcome Message</label>
      <input value={config.welcomeMessage} onChange={(e) => update("welcomeMessage", e.target.value)} style={styles.input} />

      <label style={styles.label}>System Prompt</label>
      <textarea
        value={config.systemPrompt}
        onChange={(e) => update("systemPrompt", e.target.value)}
        style={{ ...styles.input, height: "160px", resize: "vertical" }}
      />

      <label style={styles.label}>Model</label>
      <select value={config.model} onChange={(e) => update("model", e.target.value)} style={styles.input}>
        <option value="claude-opus-4-8">claude-opus-4-8</option>
        <option value="claude-sonnet-5">claude-sonnet-5</option>
        <option value="claude-haiku-4-5-20251001">claude-haiku-4-5-20251001</option>
      </select>

      <label style={styles.label}>Max Tokens: {config.maxTokens}</label>
      <input type="range" min="256" max="4096" step="128"
        value={config.maxTokens} onChange={(e) => update("maxTokens", Number(e.target.value))}
        style={{ width: "100%" }}
      />

      <button onClick={save} disabled={saving} style={styles.btn}>
        {saving ? "Saving…" : "Save Changes"}
      </button>
      {msg && <p style={{ marginTop: "8px", color: msg.startsWith("✅") ? "green" : "red" }}>{msg}</p>}
    </div>
  );
}

const styles = {
  loginBox: { maxWidth: "360px", margin: "80px auto", padding: "32px", background: "#fff", borderRadius: "12px", boxShadow: "0 2px 16px rgba(0,0,0,.1)", display: "flex", flexDirection: "column", gap: "12px" },
  panel: { maxWidth: "600px", margin: "40px auto", padding: "32px", background: "#fff", borderRadius: "12px", boxShadow: "0 2px 16px rgba(0,0,0,.1)", display: "flex", flexDirection: "column", gap: "10px" },
  title: { fontSize: "20px", fontWeight: "700", margin: "0 0 8px" },
  label: { fontSize: "13px", fontWeight: "600", color: "#374151" },
  input: { width: "100%", padding: "10px 12px", border: "1px solid #d1d5db", borderRadius: "8px", fontSize: "14px", fontFamily: "inherit", boxSizing: "border-box" },
  btn: { background: "#1a1a2e", color: "#fff", border: "none", borderRadius: "8px", padding: "12px", fontSize: "15px", fontWeight: "600", cursor: "pointer", marginTop: "8px" },
};
