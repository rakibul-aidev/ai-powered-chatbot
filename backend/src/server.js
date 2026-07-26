import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { chatRouter } from "./routes/chat.js";
import { adminRouter } from "./routes/admin.js";
import { rateLimiter } from "./middleware/rateLimit.js";

const app = express();
const PORT = process.env.PORT || 3001;

// Security
app.use(helmet({ contentSecurityPolicy: false }));

// CORS
const allowed = (process.env.ALLOWED_ORIGINS || "http://localhost:5173").split(",");
app.use(cors({
  origin: (origin, cb) => {
    if (!origin || allowed.includes(origin)) return cb(null, true);
    cb(new Error("Not allowed by CORS"));
  },
  credentials: true,
}));

app.use(express.json());
app.use(rateLimiter);

// Routes
app.use("/api/chat", chatRouter);
app.use("/api/admin", adminRouter);

// Health check
app.get("/health", (_req, res) => res.json({ status: "ok", uptime: process.uptime() }));

// Error handler
app.use((err, _req, res, _next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({ error: err.message || "Internal server error" });
});

app.listen(PORT, () => {
  console.log(`AI Chatbot backend running on http://localhost:${PORT}`);
});
