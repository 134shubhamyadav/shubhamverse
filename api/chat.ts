import {
  CHAT_MODE_HINTS,
  COMPACT_PORTFOLIO_SYSTEM_PROMPT,
  PRIVATE_MENTOR_SYSTEM_PROMPT,
  matchLocalShubhReply,
} from "../src/lib/shubhLocalBot";

const GROQ_ENDPOINT = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_MODELS = ["llama-3.1-8b-instant", "llama-3.3-70b-versatile"] as const;
const GEMINI_PRIMARY_MODELS = ["gemini-3.5-flash-lite", "gemini-4-hydrogen"] as const;

interface ChatMessageInput {
  role: "user" | "model";
  text: string;
}

function normalizeHistory(raw: ChatMessageInput[]): ChatMessageInput[] {
  const normalized: ChatMessageInput[] = [];
  for (const item of raw) {
    if (normalized.length === 0 && item.role !== "user") continue;
    const prev = normalized[normalized.length - 1];
    if (prev && prev.role === item.role) {
      prev.text = `${prev.text}\n${item.text}`;
    } else {
      normalized.push({ ...item });
    }
  }
  return normalized.slice(-6);
}

function sseResponseFromText(text: string): Response {
  const encoder = new TextEncoder();
  const body = new ReadableStream({
    start(controller) {
      controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text })}\n\n`));
      controller.enqueue(encoder.encode(`data: ${JSON.stringify({ done: true })}\n\n`));
      controller.close();
    },
  });
  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
    },
  });
}

const RATE_WINDOW_MS = 2 * 60 * 60 * 1000; // 2 hours
const RATE_MAX_REQUESTS = 15; // 15 AI calls per 2 hours per client IP
const rateBuckets = new Map<string, number[]>();

function allowRequest(ip: string): { allowed: boolean; resetMinutes: number } {
  const now = Date.now();
  const recent = (rateBuckets.get(ip) ?? []).filter(
    (ts) => now - ts < RATE_WINDOW_MS
  );
  if (recent.length >= RATE_MAX_REQUESTS) {
    rateBuckets.set(ip, recent);
    const resetMs = Math.max(0, RATE_WINDOW_MS - (now - recent[0]));
    return { allowed: false, resetMinutes: Math.max(1, Math.ceil(resetMs / 60000)) };
  }
  recent.push(now);
  rateBuckets.set(ip, recent);
  return { allowed: true, resetMinutes: 0 };
}

async function tryGeminiStream(
  geminiKey: string,
  systemPrompt: string,
  normalized: ChatMessageInput[]
): Promise<Response | null> {
  const contents = normalized.map((m) => ({
    role: m.role === "model" ? "model" : "user",
    parts: [{ text: m.text.slice(0, 600) }],
  }));

  for (const model of GEMINI_PRIMARY_MODELS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:streamGenerateContent?alt=sse&key=${encodeURIComponent(geminiKey)}`;

      const upstream = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents,
          generationConfig: {
            maxOutputTokens: 360,
            temperature: 0.55,
          },
        }),
        signal: controller.signal,
      }).finally(() => clearTimeout(timer));

      if (!upstream.ok || !upstream.body) {
        continue;
      }

      const upstreamBody = upstream.body;
      const encoder = new TextEncoder();
      const decoder = new TextDecoder();

      const stream = new ReadableStream({
        async start(ctrl) {
          const reader = upstreamBody.getReader();
          let buffer = "";
          try {
            while (true) {
              const { done, value } = await reader.read();
              if (done) break;
              buffer += decoder.decode(value, { stream: true });
              const lines = buffer.split("\n");
              buffer = lines.pop() ?? "";
              for (const line of lines) {
                const trimmed = line.trim();
                if (!trimmed.startsWith("data:")) continue;
                const dataStr = trimmed.slice(5).trim();
                if (!dataStr) continue;
                try {
                  const parsed = JSON.parse(dataStr) as {
                    candidates?: Array<{
                      content?: { parts?: Array<{ text?: string }> };
                    }>;
                  };
                  const parts = parsed.candidates?.[0]?.content?.parts ?? [];
                  for (const part of parts) {
                    if (part.text) {
                      ctrl.enqueue(
                        encoder.encode(
                          `data: ${JSON.stringify({ text: part.text })}\n\n`
                        )
                      );
                    }
                  }
                } catch {
                  // skip partial chunk
                }
              }
            }
            ctrl.enqueue(
              encoder.encode(`data: ${JSON.stringify({ done: true })}\n\n`)
            );
          } finally {
            reader.releaseLock();
            ctrl.close();
          }
        },
      });

      return new Response(stream, {
        status: 200,
        headers: {
          "Content-Type": "text/event-stream; charset=utf-8",
          "Cache-Control": "no-cache, no-transform",
        },
      });
    } catch {
      continue;
    }
  }

  return null;
}

async function tryGroqStream(
  groqKey: string,
  systemPrompt: string,
  normalized: ChatMessageInput[]
): Promise<Response | null> {
  const groqMessages = [
    { role: "system", content: systemPrompt },
    ...normalized.map((m) => ({
      role: m.role === "model" ? "assistant" : "user",
      content: m.text.slice(0, 600),
    })),
  ];

  for (const model of GROQ_MODELS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 14000);
    try {
      const upstream = await fetch(GROQ_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${groqKey}`,
        },
        body: JSON.stringify({
          model,
          messages: groqMessages,
          stream: true,
          temperature: 0.55,
          max_tokens: 480,
        }),
        signal: controller.signal,
      }).finally(() => clearTimeout(timer));

      if (!upstream.ok || !upstream.body) {
        if (upstream.status === 401 || upstream.status === 403) {
          return null;
        }
        continue;
      }

      const upstreamBody = upstream.body;
      const encoder = new TextEncoder();
      const decoder = new TextDecoder();

      const stream = new ReadableStream({
        async start(ctrl) {
          const reader = upstreamBody.getReader();
          let buffer = "";
          try {
            while (true) {
              const { done, value } = await reader.read();
              if (done) break;
              buffer += decoder.decode(value, { stream: true });
              const lines = buffer.split("\n");
              buffer = lines.pop() ?? "";
              for (const line of lines) {
                const trimmed = line.trim();
                if (!trimmed.startsWith("data:")) continue;
                const dataStr = trimmed.slice(5).trim();
                if (!dataStr || dataStr === "[DONE]") continue;
                try {
                  const parsed = JSON.parse(dataStr) as {
                    choices?: Array<{ delta?: { content?: string } }>;
                  };
                  const delta = parsed.choices?.[0]?.delta?.content;
                  if (delta) {
                    ctrl.enqueue(
                      encoder.encode(
                        `data: ${JSON.stringify({ text: delta })}\n\n`
                      )
                    );
                  }
                } catch {
                  // skip partial chunk
                }
              }
            }
            ctrl.enqueue(
              encoder.encode(`data: ${JSON.stringify({ done: true })}\n\n`)
            );
          } finally {
            reader.releaseLock();
            ctrl.close();
          }
        },
      });

      return new Response(stream, {
        status: 200,
        headers: {
          "Content-Type": "text/event-stream; charset=utf-8",
          "Cache-Control": "no-cache, no-transform",
        },
      });
    } catch {
      continue;
    }
  }

  return null;
}

export async function POST(request: Request): Promise<Response> {
  let body: { messages?: unknown; mode?: unknown; privateMode?: unknown };
  try {
    body = (await request.json()) as {
      messages?: unknown;
      mode?: unknown;
      privateMode?: unknown;
    };
  } catch {
    return Response.json({ error: "Invalid request payload." }, { status: 400 });
  }

  if (!Array.isArray(body?.messages) || body.messages.length === 0) {
    return Response.json({ error: "Please provide a message." }, { status: 400 });
  }

  const sanitized: ChatMessageInput[] = [];
  for (const item of body.messages.slice(-10)) {
    if (
      item &&
      typeof item === "object" &&
      "role" in item &&
      "text" in item &&
      (item.role === "user" || item.role === "model") &&
      typeof item.text === "string"
    ) {
      const trimmed = item.text.trim().slice(0, 800);
      if (trimmed) sanitized.push({ role: item.role, text: trimmed });
    }
  }

  const normalized = normalizeHistory(sanitized);
  const lastMsg = normalized[normalized.length - 1];
  if (!lastMsg || lastMsg.role !== "user") {
    return Response.json(
      { error: "The latest message must be from the user." },
      { status: 400 }
    );
  }

  const modeKey =
    typeof body.mode === "string" && body.mode in CHAT_MODE_HINTS
      ? body.mode
      : "overview";
  const privateMode = Boolean(body.privateMode) || modeKey === "mentor";

  // Verified internal-memory fast path (0 tokens)
  const instantReply = matchLocalShubhReply(lastMsg.text, {
    privateMode,
    hasHistory: normalized.length > 1,
  });
  if (instantReply) {
    return sseResponseFromText(instantReply);
  }

  // Sliding-window limit: 15 AI requests per 2 hours per client IP
  const forwarded = request.headers.get("x-forwarded-for") || "unknown";
  const clientIp = forwarded.split(",")[0]?.trim() || "unknown";
  if (!privateMode) {
    const limitCheck = allowRequest(clientIp);
    if (!limitCheck.allowed) {
      const resetLabel =
        limitCheck.resetMinutes >= 60
          ? `${Math.ceil(limitCheck.resetMinutes / 60)} hr`
          : `${limitCheck.resetMinutes} min`;
      return Response.json(
        {
          error: `You've reached the 15-message AI limit for this 2-hour window. Quota resets in about ${resetLabel}.`,
        },
        { status: 429 }
      );
    }
  }

  const basePrompt = privateMode
    ? PRIVATE_MENTOR_SYSTEM_PROMPT
    : COMPACT_PORTFOLIO_SYSTEM_PROMPT;
  const systemPrompt = `${basePrompt}\n${CHAT_MODE_HINTS[modeKey]}`;

  // 1. Primary: Gemini streaming (falls back instantly to Groq on ANY error)
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  if (geminiKey) {
    const geminiRes = await tryGeminiStream(geminiKey, systemPrompt, normalized);
    if (geminiRes) return geminiRes;
  }

  // 2. Instant Secondary Fallback: Groq streaming
  const groqKey = process.env.GROQ_API_KEY?.trim();
  if (groqKey) {
    const groqRes = await tryGroqStream(groqKey, systemPrompt, normalized);
    if (groqRes) return groqRes;
  }

  return Response.json(
    {
      error:
        "Both AI providers are temporarily busy. Tap Regenerate to try again.",
    },
    { status: 503 }
  );
}
