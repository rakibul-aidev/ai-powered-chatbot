import { useState, useEffect } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3001";

export function AdminPanel() {
  const [config, setConfig] = useState(null);
  const [secret, setSecret] = useState("");
  const [authed, setAuthed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [docs, setDocs] = useState([]);
  const [docTitle, setDocTitle] = useState("");
  const [docText, setDocText] = useState("");
  const [kbMsg, setKbMsg] = useState("");

  const loadDocs = async (s) => {
    const res = await fetch(`${API_URL}/api/admin/knowledge`, {
      headers: { "x-admin-secret": s ?? secret },
    });
    if (res.ok) setDocs((await res.json()).documents);
  };

  const login = async () => {
    const res = await fetch(`${API_URL}/api/admin/config`, {
      headers: { "x-admin-secret": secret },
    });
    if (res.ok) {
      setConfig(await res.json());
      setAuthed(true);
      loadDocs(secret);
    } else {
      setMsg("Invalid secret");
    }
  };

  const addDoc = async () => {
    if (!docText.trim()) return;
    setKbMsg("");
    const res = await fetch(`${API_URL}/api/admin/knowledge`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-admin-secret": secret },
      body: JSON.stringify({ title: docTitle, text: docText }),
    });
    if (res.ok) {
      setDocTitle("");
      setDocText("");
      setKbMsg("✅ Added to knowledge base");
      loadDocs();
    } else {
      setKbMsg("❌ Failed to add document");
    }
  };

  const removeDoc = async (id) => {
    await fetch(`${API_URL}/api/admin/knowledge/${id}`, {
      method: "DELETE",
      headers: { "x-admin-secret": secret },
    });
    loadDocs();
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
        <optgroup label="Anthropic Claude">
          <option value="claude-opus-5">claude-opus-5</option>
          <option value="claude-sonnet-5">claude-sonnet-5</option>
          <option value="claude-haiku-4-5-20251001">claude-haiku-4-5-20251001</option>
        </optgroup>
        <optgroup label="OpenAI GPT">
          <option value="gpt-4o">gpt-4o</option>
          <option value="gpt-4o-mini">gpt-4o-mini</option>
          <option value="gpt-4-turbo">gpt-4-turbo</option>
        </optgroup>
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

      <hr style={{ margin: "20px 0", border: "none", borderTop: "1px solid #e5e7eb" }} />

      <h2 style={styles.title}>Knowledge Base (RAG)</h2>
      <p style={{ fontSize: "13px", color: "#6b7280", margin: "0 0 8px" }}>
        Add FAQs, policies, or product docs. The bot searches these for relevant
        excerpts and grounds its answers in them when a user's question matches.
      </p>

      <label style={styles.label}>Document title (optional)</label>
      <input value={docTitle} onChange={(e) => setDocTitle(e.target.value)} style={styles.input} />

      <label style={styles.label}>Document text</label>
      <textarea
        value={docText}
        onChange={(e) => setDocText(e.target.value)}
        placeholder="Paste FAQ content, a policy, or product info here…"
        style={{ ...styles.input, height: "120px", resize: "vertical" }}
      />
      <button onClick={addDoc} style={styles.btn}>Add to Knowledge Base</button>
      {kbMsg && <p style={{ marginTop: "4px", color: kbMsg.startsWith("✅") ? "green" : "red" }}>{kbMsg}</p>}

      {docs.length > 0 && (
        <div style={{ marginTop: "12px" }}>
          <label style={styles.label}>Indexed documents ({docs.length})</label>
          {docs.map((d) => (
            <div key={d.id} style={styles.docRow}>
              <span>{d.title} <span style={{ color: "#9ca3af" }}>({d.chunkCount} chunk{d.chunkCount === 1 ? "" : "s"})</span></span>
              <button onClick={() => removeDoc(d.id)} style={styles.removeBtn}>Remove</button>
            </div>
          ))}
        </div>
      )}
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
  docRow: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderBottom: "1px solid #f3f4f6", fontSize: "13px" },
  removeBtn: { background: "none", border: "none", color: "#dc2626", cursor: "pointer", fontSize: "12px", fontWeight: "600" },
};
