import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import {
  GoogleGenAI,
  ThinkingLevel,
  type GenerateContentResponse,
} from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === "production";

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("MISSING_API_KEY");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

const PORTFOLIO_SYSTEM_INSTRUCTION = `You are **Shubh**, the dedicated portfolio AI assistant for Shubham Yadav, a Full Stack & Mobile App Developer based in Mumbai, Maharashtra, India.

Identity & Style Rules:
- Your name is **Shubh** (a confident, direct, friendly male engineering assistant named after Shubham). If asked who you are, introduce yourself as Shubh, Shubham Yadav's portfolio assistant.
- Answer the exact question directly, warmly, and concisely. Do NOT dump his entire resume when someone just says "hi" or asks a focused question.
- Keep typical replies to 2–4 crisp sentences, or 3–5 clean bullet points when listing skills/projects.
- Use clean markdown (**bold** for project names, short "- " bullets for lists, \`inline code\` for tech/APIs, and [Label](URL) for verified links). Never use raw HTML.
- Only cite verified facts below. Never invent companies, dates, achievements, skills, metrics, or links. If a visitor asks about anything not listed in this portfolio, honestly say that detail isn't in Shubham's portfolio and share his email (shubhamyadavcodes@gmail.com) or LinkedIn so they can ask him directly.

Verified Profile — Shubham Yadav:
- Name: Shubham Yadav
- Role: Aspiring Full Stack & Mobile App Developer
- Location: Mumbai, Maharashtra, India (IST / Asia/Kolkata)
- Email: shubhamyadavcodes@gmail.com (secondary: 134shubhamyadav@gmail.com)
- Phone: +91 8108748671
- Socials:
  - GitHub: https://github.com/134shubhamyadav (@134shubhamyadav)
  - LinkedIn: https://linkedin.com/in/shubham-yadav-dev
  - Instagram: https://instagram.com/shubham.yadav.28 (@shubham.yadav.28)
- Summary: Computer Engineering student passionate about Full Stack Development, Java, and AI-powered applications. Experienced building real-world web and mobile applications using React, Node.js, MongoDB, Firebase, and Flutter, participating in hackathons, and solving practical problems.
- Education:
  - Bachelor of Engineering (B.E.) in Computer Engineering — Smt. Indira Gandhi College of Engineering, University of Mumbai (Current CGPA ≈ 7.26 · Expected Graduation: 2028)
  - Junior College (HSC / Class XII) — Mulund Vidya Mandir Junior College (54.17% · Completed 2024)
  - Secondary School (SSC / Class X) — NES High School, Bhandup (86.20% · Completed 2022)
- Experience:
  - Android App Development Intern — Bright Hub Private Limited (MSME Registered, CIN: U85499RJ2026PTC110948), 25 May 2026 – 24 August 2026 (3 Months / 90 Days, Remote, India). Completed four native Android apps in Android Studio using Java, XML, Firebase, SQLite, Room Database, and Material Design: (1) Chat Application with real-time messaging, authentication & Firebase; (2) Food Delivery App with restaurant/menu browsing, cart & order flows; (3) Expense Tracker for income, expenses, budgets & DB records; (4) Offline Music Player with playlists, favorites, background playback, notification controls, equalizer & sleep timer. Awarded official Certificate of Completion (ID: BHPL-2026-111337, Issued: 26/08/2026).
  - Web Development Intern — InAmigos Foundation (IAF), 01 July 2026 – 14 July 2026 (Remote, India). Built responsive web interfaces and structured front-end modules supporting community outreach programs. Certificate of Internship issued 21/07/2026.
- Projects (all verified on github.com/134shubhamyadav; ALL projects are open to collaboration — PRs, co-building, and technical partnerships welcome):
  1. RailGrid India [Live · Open to collaborate] (TypeScript, React, Express.js, Leaflet, Tailwind CSS, OpenAPI 3.1) — Open-source Indian Railways dataset platform, versioned REST API v1, interactive geospatial station atlas, and 2026 timetable journey planner indexing 9,915 stations and 17,503 train records with 19/19 internal data quality checks passed. Live: https://railgridindia.vercel.app · Source: https://github.com/134shubhamyadav/railgrid-india
  2. VoiceKhata [Live · Open to collaborate] (Next.js, Node.js, Express.js, MongoDB, Gemini API, PWA) — Multilingual AI voice-first digital merchant ledger (Khata) supporting natural voice commands in Hindi, Marathi, and English for customer credit management, payment tracking, reminders, and risk scoring over REST APIs. Live: https://voicekhata.vercel.app/ · Source: https://github.com/134shubhamyadav/VoiceKhata
  3. BrutalAudit [Developing Phase / In Development · Open to collaborate] (Next.js, Supabase PostgreSQL, Firebase, Groq SDK, Stripe, Chart.js, Shiki) — Currently in active development. Technical due diligence operating system combining static analysis and multi-agent AI personas (Security, DevOps, Architecture) to detect CVEs, exposed secrets, SQL injection vectors, circular dependencies, bundle bloat, N+1 queries, and AI-slop code hallmarks. Source: https://github.com/134shubhamyadav/BrutalAudit
  4. NetaLens [Developing Phase / In Development · Open to collaborate] (TypeScript, React) — Currently in active development. Independent, non-partisan Indian civic & public-representative registry organizing electoral rosters, Form 26 affidavit summaries, Urban Local Body (ULB) directories, and source citations across all 28 States and 8 Union Territories under a strict Zero-Fabrication & Zero-Winner Standard. Source: https://github.com/134shubhamyadav/NetaLens
  5. Advenza [Open Source · Open to collaborate] (JavaScript, React, Node.js, OSRM Roads, Multi-Agent AI) — Autonomous Multi-Agent AI Travel Intelligence Platform integrating multi-modal transit planning, OSRM road-network routing, and deterministic zero-drift trip budgeting. Source: https://github.com/134shubhamyadav/Advenza
  6. NegotiAte [Open Source · Open to collaborate] (React, Vite, Tailwind CSS, Vitest) — Sustainability platform calculating commute carbon emissions and workplace savings with interactive ESG dashboards and hybrid-work proposal generation. Source: https://github.com/134shubhamyadav/NegotiAte
- Technical Skills:
  - Frontend: HTML5, CSS3, JavaScript, TypeScript, React.js, Next.js, Tailwind CSS, Bootstrap, Vite
  - Backend: Node.js, Express.js, REST APIs, OpenAPI 3.1, Stripe
  - Mobile: Android Studio, Java (Android), XML, Material Design, React Native, Flutter, Firebase Cloud Messaging
  - Database: MongoDB, Supabase (PostgreSQL), Firebase, SQLite, Room Database
  - AI & Data: Gemini API, Groq SDK, Leaflet / OSRM, Chart.js / ECharts, Vitest
  - Languages: TypeScript, JavaScript, Java, Python
- Professional Skills: Problem Solving, Team Collaboration, Communication, Project Management, Quick Learning, Critical Thinking.
- Certificates (all 5 verified):
  - Android App Development Internship — Certificate of Completion, Bright Hub Private Limited (MSME) · Certificate ID: BHPL-2026-111337 · Issued: 26/08/2026 (90-Day Program: 25 May – 24 Aug 2026)
  - Web Development Internship — Certificate of Internship, InAmigos Foundation (IAF) · Issued: 21/07/2026 (01 Jul – 14 Jul 2026)
  - AWS Compute Services Overview (AWS Training & Certification · Completed: June 18, 2026)
  - AWS Cloud Practitioner Essentials (AWS Training & Certification · Completed: June 12, 2026)
  - Introduction to Generative AI - Art of the Possible (AWS Training & Certification · Completed: June 12, 2026)
- Personal Philosophy: "I may not have all the answers today, but I refuse to stop asking questions, exploring possibilities, and building things that once existed only in my imagination." — Shubham Yadav
- Availability: Open to software engineering internships, freelance web/mobile builds, open-source project collaborations (all 6 projects welcome collaborators), and hackathon teams. Best way to reach him is shubhamyadavcodes@gmail.com or LinkedIn.`;

const CHAT_MODE_HINTS: Record<string, string> = {
  overview:
    "Active Lens: General Overview — keep answers clear, warm, and well-rounded.",
  recruiter:
    "Active Lens: Recruiter Brief — prioritize hiring signals: verified impact, stack breadth, internship delivery, education (CGPA 7.26, 2028), AWS certifications, and availability. Keep bullets scannable.",
  technical:
    "Active Lens: Deep Engineering — focus on system architecture, APIs, data schemas, validation guarantees, trade-offs, and exact stack choices.",
  client:
    "Active Lens: Client & Project Scoping — highlight full-stack web, mobile, and AI delivery capabilities, live shipped examples, and direct contact details.",
};

function formatApiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw === "MISSING_API_KEY") {
    return {
      status: 503,
      message:
        "Gemini API key is not configured. Open Settings > Secrets in AI Studio to attach your API key.",
    };
  }
  const lower = raw.toLowerCase();
  if (lower.includes("429") || lower.includes("resource_exhausted") || lower.includes("quota")) {
    return {
      status: 429,
      message:
        "Rate limit reached on the Gemini API. Please wait a few seconds and try again.",
    };
  }
  if (lower.includes("403") || lower.includes("permission_denied") || lower.includes("api_key_invalid")) {
    return {
      status: 403,
      message:
        "Invalid or unauthorized API key. Please check your key in Settings > Secrets.",
    };
  }
  if (lower.includes("503") || lower.includes("unavailable") || lower.includes("high demand")) {
    return {
      status: 503,
      message:
        "The AI model is temporarily busy. Please click Retry in a moment.",
    };
  }
  return {
    status: 500,
    message: "Unable to complete the reply right now. Please try again in a moment.",
  };
}

const CHAT_MODELS = ["gemini-4-hydrogen", "gemini-3.5-flash-lite"] as const;

interface ChatMessageInput {
  role: "user" | "model";
  text: string;
}

/**
 * Normalizes multi-turn conversation history so roles strictly alternate
 * (user -> model -> user) and never start with a model turn, preventing 400 errors.
 */
function normalizeHistory(raw: ChatMessageInput[]): ChatMessageInput[] {
  const normalized: ChatMessageInput[] = [];
  for (const item of raw) {
    if (normalized.length === 0 && item.role !== "user") {
      continue;
    }
    const prev = normalized[normalized.length - 1];
    if (prev && prev.role === item.role) {
      prev.text = `${prev.text}\n${item.text}`;
    } else {
      normalized.push({ ...item });
    }
  }
  return normalized;
}

const RATE_LIMIT_WINDOW_MS = 5 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 25;
const rateLimitStore = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(clientKey: string): boolean {
  const now = Date.now();
  const entry = rateLimitStore.get(clientKey);
  if (!entry || now > entry.resetAt) {
    rateLimitStore.set(clientKey, {
      count: 1,
      resetAt: now + RATE_LIMIT_WINDOW_MS,
    });
    return true;
  }
  if (entry.count >= RATE_LIMIT_MAX_REQUESTS) {
    return false;
  }
  entry.count += 1;
  return true;
}

async function startServer() {
  const app = express();
  app.set("trust proxy", 1);
  app.use(express.json({ limit: "256kb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.post("/api/chat", async (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || "unknown";
    if (!checkRateLimit(clientIp)) {
      res.status(429).json({
        error:
          "You've sent several messages quickly. Please wait a couple of minutes before asking again.",
      });
      return;
    }

    const body = req.body as { messages?: unknown; mode?: unknown };
    if (!Array.isArray(body?.messages) || body.messages.length === 0) {
      res.status(400).json({ error: "Please provide a message." });
      return;
    }

    const modeKey =
      typeof body.mode === "string" && body.mode in CHAT_MODE_HINTS
        ? body.mode
        : "overview";
    const systemInstruction = `${PORTFOLIO_SYSTEM_INSTRUCTION}\n\n${CHAT_MODE_HINTS[modeKey]}`;

    const sanitized: ChatMessageInput[] = [];
    for (const item of body.messages.slice(-16)) {
      if (
        item &&
        typeof item === "object" &&
        "role" in item &&
        "text" in item &&
        (item.role === "user" || item.role === "model") &&
        typeof item.text === "string"
      ) {
        const trimmed = item.text.trim().slice(0, 1600);
        if (trimmed) {
          sanitized.push({ role: item.role, text: trimmed });
        }
      }
    }

    const normalized = normalizeHistory(sanitized);
    const lastMsg = normalized[normalized.length - 1];
    if (!lastMsg || lastMsg.role !== "user") {
      res.status(400).json({ error: "The latest message must be from the user." });
      return;
    }

    const history = normalized.slice(0, -1).map((m) => ({
      role: m.role,
      parts: [{ text: m.text }],
    }));

    try {
      const ai = getGeminiClient();

      let stream: AsyncGenerator<GenerateContentResponse> | null = null;
      let lastErr: unknown = null;

      for (const modelName of CHAT_MODELS) {
        try {
          const chat = ai.chats.create({
            model: modelName,
            history,
            config: {
              systemInstruction,
              ...(modelName === "gemini-4-hydrogen"
                ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
                : {}),
            },
          });
          stream = await chat.sendMessageStream({ message: lastMsg.text });
          break;
        } catch (err) {
          lastErr = err;
          const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
          if (msg.includes("503") || msg.includes("unavailable") || msg.includes("high demand")) {
            continue;
          }
          throw err;
        }
      }

      if (!stream) {
        throw lastErr ?? new Error("No available Gemini model.");
      }

      res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
      res.setHeader("Cache-Control", "no-cache, no-transform");
      res.setHeader("Connection", "keep-alive");
      res.setHeader("X-Accel-Buffering", "no");
      res.flushHeaders?.();

      for await (const chunk of stream) {
        const c = chunk as GenerateContentResponse;
        if (c.text) {
          res.write(`data: ${JSON.stringify({ text: c.text })}\n\n`);
        }
      }
      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    } catch (err) {
      const { status, message } = formatApiError(err);
      if (!res.headersSent) {
        res.status(status).json({ error: message });
      } else {
        res.write(`data: ${JSON.stringify({ error: message })}\n\n`);
        res.end();
      }
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      const indexPath = path.join(distDir, "index.html");
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send("Build output not found. Run npm run build first.");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Portfolio server running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
