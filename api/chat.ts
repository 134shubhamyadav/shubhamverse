import type { IncomingMessage, ServerResponse } from "node:http";
import { GoogleGenAI, ThinkingLevel, type Content } from "@google/genai";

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
    const message = typeof body.message === "string" ? body.message.trim() : "";
    if (!message) {
      res.statusCode = 400;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ error: "Message is required." }));
      return;
    }

    const history = Array.isArray(body.history) ? body.history : [];
    const contents: Content[] = history
      .filter(
        (m): m is { role: string; text: string } =>
          Boolean(m && typeof m === "object" && "text" in m && typeof (m as { text: unknown }).text === "string")
      )
      .slice(-10)
      .map((m) => ({
        role: m.role === "model" ? "model" : "user",
        parts: [{ text: m.text }],
      }));
    contents.push({ role: "user", parts: [{ text: message }] });

    const ai = new GoogleGenAI({ apiKey });
    let reply = "";
    let lastErr: unknown = null;

    for (const model of CHAT_MODELS) {
      try {
        const result = await ai.models.generateContent({
          model,
          contents,
          config: {
            systemInstruction: PORTFOLIO_SYSTEM_INSTRUCTION,
            ...(model === "gemini-4-hydrogen"
              ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
              : {}),
          },
        });
        reply = result.text?.trim() || "";
        if (reply) break;
      } catch (err) {
        lastErr = err;
      }
    }

    if (!reply) {
      throw lastErr ?? new Error("No response from Gemini.");
    }

    res.statusCode = 200;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ reply }));
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to generate reply.";
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ error: msg }));
  }
}
