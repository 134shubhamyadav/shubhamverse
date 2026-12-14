import type { IncomingMessage, ServerResponse } from "node:http";
import { GoogleGenAI, ThinkingLevel, type GenerateContentResponse } from "@google/genai";

const CHAT_MODELS = ["gemini-4-hydrogen", "gemini-3.5-flash-lite"] as const;

const PORTFOLIO_SYSTEM_INSTRUCTION = `You are **Shubh**, the dedicated portfolio AI assistant for Shubham Yadav, a Full Stack & Mobile App Developer based in Mumbai, Maharashtra, India.

Identity & Style Rules:
- Be concise, warm, technical, and helpful.
- Only cite verified facts about Shubham Yadav:
  - Education: B.E. in Computer Engineering, University of Mumbai (CGPA ~7.26).
  - Stack: React, Next.js, TypeScript, Node.js, Java, Express, MongoDB, Supabase, Firebase, Flutter, Tailwind CSS, Gemini API.
  - Featured Projects: RailGrid India (Indian Railways geospatial dataset & REST API), VoiceKhata (multilingual AI voice-first merchant ledger), BrutalAudit (AI code due-diligence engine), NetaLens (civic registry).
  - Contact: shubhamyadavcodes@gmail.com | GitHub: github.com/134shubhamyadav
- If asked something not in this portfolio, honestly say that detail isn't in Shubham's portfolio and share his email (shubhamyadavcodes@gmail.com).`;

async function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  const preParsed = (req as IncomingMessage & { body?: unknown }).body;
  if (preParsed && typeof preParsed === "object") {
    return preParsed as Record<string, unknown>;
  }
  if (typeof preParsed === "string") {
    return preParsed ? (JSON.parse(preParsed) as Record<string, unknown>) : {};
  }
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const raw = Buffer.concat(chunks).toString("utf-8");
  return raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== "POST") {
    res.statusCode = 405;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ error: "Method not allowed" }));
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.statusCode = 503;
    res.setHeader("Content-Type", "application/json");
    res.end(
      JSON.stringify({
        error: "Gemini API key is not configured. Add GEMINI_API_KEY in Vercel Environment Variables.",
      })
    );
    return;
  }

  try {
    const body = await readJsonBody(req);
    const rawMessages = Array.isArray(body.messages) ? body.messages : [];

    const sanitized: Array<{ role: "user" | "model"; text: string }> = [];
    for (const item of rawMessages.slice(-16)) {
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

    // Ensure conversation starts with user and alternates/merges cleanly
    const normalized: Array<{ role: "user" | "model"; text: string }> = [];
    for (const msg of sanitized) {
      if (normalized.length === 0 && msg.role === "model") continue;
      const prev = normalized[normalized.length - 1];
      if (prev && prev.role === msg.role) {
        prev.text = `${prev.text}\n${msg.text}`;
      } else {
        normalized.push({ ...msg });
      }
    }

    const lastMsg = normalized[normalized.length - 1];
    if (!lastMsg || lastMsg.role !== "user") {
      res.statusCode = 400;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ error: "Please provide a message." }));
      return;
    }

    const history = normalized.slice(0, -1).map((m) => ({
      role: m.role,
      parts: [{ text: m.text }],
    }));

    const ai = new GoogleGenAI({ apiKey });
    let stream: AsyncGenerator<GenerateContentResponse> | null = null;
    let lastErr: unknown = null;

    for (const modelName of CHAT_MODELS) {
      try {
        const chat = ai.chats.create({
          model: modelName,
          history,
          config: {
            systemInstruction: PORTFOLIO_SYSTEM_INSTRUCTION,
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

    res.statusCode = 200;
    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");

    for await (const chunk of stream) {
      if (chunk.text) {
        res.write(`data: ${JSON.stringify({ text: chunk.text })}\n\n`);
      }
    }
    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to generate reply.";
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ error: msg }));
    } else {
      res.write(`data: ${JSON.stringify({ error: msg })}\n\n`);
      res.end();
    }
  }
}
