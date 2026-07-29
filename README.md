# AI-Powered Chatbot

A full-stack AI chatbot sample project: a React chat UI, an Express backend, and multi-provider LLM integration (Anthropic Claude and OpenAI GPT-4, switchable per bot) with conversation memory, a lightweight document-grounded Q&A (RAG) knowledge base, and an admin panel to configure the bot without touching code.

This is a demonstration/sample project — the app runs end-to-end locally and via Docker, but it hasn't been used to process a live client's production traffic yet.

## Features

- **Streaming responses** — words appear as the model generates them
- **Multi-provider LLM** — switch between Claude models and GPT-4 models from the admin panel; the backend routes each request to the right provider automatically based on the selected model name
- **Conversation memory** — full message history per session
- **Knowledge base (RAG)** — add FAQs/policy/product docs from the admin panel; the bot retrieves relevant excerpts with TF-IDF keyword search and grounds its answers in them
- **System prompt configurator** — change the bot's persona from the admin panel
- **Rate limiting** — prevents API abuse out of the box
- **CORS-ready** — the API can be called from any domain
- **Docker Compose** — one command to run everything

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, CSS Modules |
| Backend | Node.js 20, Express 5 |
| AI | Anthropic Claude API + OpenAI GPT-4 API (both streaming) |
| Deployment | Docker Compose |

## Quick Start

```bash
# 1. Clone and configure
cp backend/.env.example backend/.env
# Edit backend/.env and set ANTHROPIC_API_KEY and/or OPENAI_API_KEY
# (only the key for the provider(s) you plan to use is required)

# 2. Run with Docker
docker-compose up

# 3. Open
# Chat UI:   http://localhost:5173
# Admin:     http://localhost:5173/admin
# API:       http://localhost:3001
```

## Manual Setup (no Docker)

```bash
# Backend
cd backend && npm install && npm run dev

# Frontend (new terminal)
cd frontend && npm install && npm run dev
```

## Admin Panel

Visit `/admin` to configure:
- **System prompt** — define the bot's persona, knowledge, and tone
- **Model** — switch between Claude models (Opus, Sonnet, Haiku) and GPT-4 models (gpt-4o, gpt-4o-mini, gpt-4-turbo); the backend picks the right SDK/provider automatically based on the model name
- **Max tokens** — control response length
- **Welcome message** — first message shown to users
- **Knowledge base** — add or remove documents the bot can pull from when answering (see below)

Changes apply instantly without restarting the server.

## Knowledge Base (RAG)

Paste a document (FAQ, return policy, product spec, whatever) into the admin panel's
Knowledge Base section. It gets split into chunks and indexed with TF-IDF — a
keyword-based retrieval method, not a vector/embedding search. When a user asks
something that matches indexed content closely enough, the top few chunks are
retrieved and injected into Claude's context before it answers, so the response is
grounded in your actual content instead of a generic guess. If nothing matches, the
bot just answers normally without fabricated context.

This is intentionally simple — no external embedding API or vector database — which
keeps it dependency-free and cheap to run. It works well for FAQ-sized knowledge bases
(dozens of documents); for a much larger corpus you'd want to swap `knowledgeStore.js`
for a real vector store.

## Embedding in a Website

This ships as a full app (chat UI + backend), not a drop-in widget script or npm
package. To put it on an existing site, the straightforward options are:

- **iframe** the deployed chat UI into a page or a corner widget you build yourself
- **Adapt the React components directly** — `frontend/src/components/ChatWindow.jsx`,
  `InputBar.jsx`, and `MessageBubble.jsx` plus the `useChat` hook are plain React and
  can be dropped into an existing React app that talks to this backend's `/api/chat`
  endpoint

## API Reference

| Endpoint | Method | Description |
|---|---|---|
| `POST /api/chat` | POST | Send a message, get a streaming response |
| `GET /api/chat/config` | GET | Get current public bot configuration |
| `DELETE /api/chat/history/:sessionId` | DELETE | Clear conversation history |
| `GET /api/admin/config` | GET | Get full bot config (requires `x-admin-secret`) |
| `PUT /api/admin/config` | PUT | Update bot configuration (requires `x-admin-secret`) |
| `GET /api/admin/stats` | GET | Server + knowledge base stats (requires `x-admin-secret`) |
| `GET /api/admin/knowledge` | GET | List indexed documents (requires `x-admin-secret`) |
| `POST /api/admin/knowledge` | POST | Add a document `{ title?, text }` (requires `x-admin-secret`) |
| `DELETE /api/admin/knowledge/:docId` | DELETE | Remove a document (requires `x-admin-secret`) |

---

Built by [Rakibul Hasan](https://contra.com/rakibul_aidev) · AI Automation Specialist
