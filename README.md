# AI-Powered Chatbot

A production-ready, full-stack AI chatbot you can embed in any website. React frontend with streaming responses, Express.js backend, Claude API integration, conversation memory, and a built-in admin panel to configure the bot without touching code.

## Features

- **Streaming responses** — words appear as Claude generates them
- **Conversation memory** — full message history per session
- **System prompt configurator** — change the bot's persona from the admin panel
- **Rate limiting** — prevents API abuse out of the box
- **CORS-ready** — embed on any domain
- **Docker Compose** — one command to run everything

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, CSS Modules |
| Backend | Node.js 20, Express 5 |
| AI | Anthropic Claude API (streaming) |
| Deployment | Docker Compose |

## Quick Start

```bash
# 1. Clone and configure
cp backend/.env.example backend/.env
# Edit backend/.env and set ANTHROPIC_API_KEY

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
- **Model** — switch between Claude models
- **Max tokens** — control response length
- **Welcome message** — first message shown to users

Changes apply instantly without restarting the server.

## Embedding in a Website

```html
<!-- Add to any HTML page -->
<script src="https://your-backend/embed.js" data-chatbot-id="default"></script>
```

Or use the React component directly:

```jsx
import { ChatWidget } from 'ai-powered-chatbot';
<ChatWidget apiUrl="https://your-backend" />
```

## API Reference

| Endpoint | Method | Description |
|---|---|---|
| `POST /api/chat` | POST | Send a message, get streaming response |
| `GET /api/config` | GET | Get current bot configuration |
| `PUT /api/admin/config` | PUT | Update bot configuration |
| `DELETE /api/chat/history/:sessionId` | DELETE | Clear conversation history |

---

Built by [Rakibul Hasan](https://contra.com/rakibul_hasan_7gp46knu) · AI Automation Specialist
