import {
  CHAT_MODE_HINTS,
  COMPACT_PORTFOLIO_SYSTEM_PROMPT,
  PRIVATE_MENTOR_SYSTEM_PROMPT,
  matchLocalShubhReply,
} from "../src/lib/shubhLocalBot";

const GROQ_ENDPOINT = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_MODELS = ["llama-3.1-8b-instant", "llama-3.3-70b-versatile"] as const;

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

const RATE_WINDOW_MS = 5 * 60 * 1000;
const RATE_MAX_REQUESTS = 25;
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function allowRequest(ip: string): boolean {
  const now = Date.now();
  const entry = rateBuckets.get(ip);
  if (!entry || now > entry.resetAt) {
    rateBuckets.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_MAX_REQUESTS) return false;
  entry.count += 1;
  return true;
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

  // Zero-token fast path for greetings, small talk & verified portfolio FAQs
  const instantReply = matchLocalShubhReply(lastMsg.text, { privateMode });
  if (instantReply) {
    return sseResponseFromText(instantReply);
  }

  const forwarded = request.headers.get("x-forwarded-for") || "unknown";
  const clientIp = forwarded.split(",")[0]?.trim() || "unknown";
  if (!allowRequest(clientIp)) {
    return Response.json(
      {
        error:
          "You've sent several messages quickly. Please wait a couple of minutes before asking again.",
      },
      { status: 429 }
    );
  }

  const groqKey = process.env.GROQ_API_KEY?.trim();
  if (!groqKey) {
    return Response.json(
      { error: "AI backend key is not configured on the server." },
      { status: 503 }
    );
  }

  const basePrompt = privateMode
    ? PRIVATE_MENTOR_SYSTEM_PROMPT
    : COMPACT_PORTFOLIO_SYSTEM_PROMPT;
  const systemPrompt = `${basePrompt}\n${CHAT_MODE_HINTS[modeKey]}`;

  const groqMessages = [
    { role: "system", content: systemPrompt },
    ...normalized.map((m) => ({
      role: m.role === "model" ? "assistant" : "user",
      content: m.text.slice(0, 600),
    })),
  ];

  let upstreamRes: Response | null = null;
  for (const model of GROQ_MODELS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 14000);
    try {
      const res = await fetch(GROQ_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${groqKey}`,
        },
        body: JSON.stringify({
          model,
          messages: groqMessages,
          stream: true,
          temperature: 0.45,
          max_tokens: 480,
        }),
        signal: controller.signal,
      }).finally(() => clearTimeout(timer));

      if (res.ok && res.body) {
        upstreamRes = res;
        break;
      }
      if (res.status === 429 || res.status === 503) {
        continue;
      }
      return Response.json(
        { error: "Unable to complete the reply right now. Please try again." },
        { status: res.status === 401 ? 503 : 502 }
      );
    } catch {
      continue;
    }
  }

  if (!upstreamRes || !upstreamRes.body) {
    return Response.json(
      { error: "The AI service is busy right now. Please try again in a moment." },
      { status: 503 }
    );
  }

  const upstreamBody = upstreamRes.body;
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();

  const stream = new ReadableStream({
    async start(controller) {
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
                controller.enqueue(
                  encoder.encode(`data: ${JSON.stringify({ text: delta })}\n\n`)
                );
              }
            } catch {
              // skip partial JSON chunk
            }
          }
        }
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ done: true })}\n\n`)
        );
      } finally {
        reader.releaseLock();
        controller.close();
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
}
