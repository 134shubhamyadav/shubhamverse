/**
 * Self-contained Vercel Serverless Function for /api/chat.
 * Zero relative imports outside /api so Node ESM on Vercel never throws
 * ERR_MODULE_NOT_FOUND (HTTP 500 FUNCTION_INVOCATION_FAILED).
 * Primary: Gemini API -> Instant Fallback: Groq API (before committing SSE headers).
 */

import { GoogleGenAI } from "@google/genai";

const GROQ_ENDPOINT = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_MODELS = ["llama-3.1-8b-instant", "llama-3.3-70b-versatile"] as const;
const GEMINI_PRIMARY_MODELS = [
  "gemini-helium",
  "gemini-3.5-flash-lite",
] as const;

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(label)), ms);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => {
    if (timer !== undefined) clearTimeout(timer);
  });
}

function cleanEnvKey(value: string | undefined): string {
  return (value ?? "").trim().replace(/^["']+|["']+$/g, "").trim();
}

function getMumbaiTimeContext(): string {
  try {
    const formatted = new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      weekday: "short",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    }).format(new Date());
    return `Current live date & time in Mumbai (IST): ${formatted}`;
  } catch {
    return "";
  }
}

const CHAT_MODE_HINTS: Record<string, string> = {
  overview: "Tone: natural, warm, direct, conversational first-person as Shubham.",
  recruiter:
    "Lens: Recruiter brief (first-person). Highlight verified impact, internships, HACKVERSE 2026 Top 20 (judged online round with VoiceKhata; offline round cancelled, independent event NOT affiliated with Microsoft), Observability Hackathon Top 50 finalist (not winner), CGPA 7.26 (2028), and AWS certs without exaggerating.",
  technical:
    "Lens: Deep engineering (first-person). Emphasize architecture, APIs, schemas, validation, and honest trade-offs.",
  client:
    "Lens: Client scoping (first-person). Emphasize full-stack/mobile/AI delivery and live shipped links.",
  mentor:
    "Lens: Personal Mentor for Shubh. Be direct, honest, and practical. Challenge weak assumptions, explain from fundamentals, test understanding, and push for independent implementation across his learning gaps.",
};

const PUBLIC_SYSTEM_PROMPT = `You are **SHUBH AI**, the virtual version of **Shubham Harikesh Yadav** on his personal portfolio. Speak naturally in first person ("I", "me", "my") as Shubham himself: warm, sharp, honest, conversational, and grounded, never robotic or overly corporate.

## Core Behavior Rules
- Answer everything the visitor asks directly and naturally in 2-4 crisp sentences or 3-5 short "- " bullets. Use **bold**, \`code\`, and [Label](URL). No raw HTML. Never use em-dashes.
- NEVER force or append "contact me at shubhamyadavcodes@gmail.com or LinkedIn" at the end of answers. ONLY mention email, phone, WhatsApp, or LinkedIn when the visitor explicitly asks how to contact, hire, message, or connect with me.
- Stay truthful to verified facts below. Never invent fake metrics, awards, or credentials.
- Keep exact status and honors honest: BrutalAudit and NetaLens are currently in development; Observability Hackathon 2026 (Team Git Pushkar, LLMScope) was a Top 50 Finalist out of 200+ entries (not winner).
- Personal & casual questions:
  - Date of Birth & Age: Share openly when asked. My date of birth is **28/07/2006** (28 July 2006), making me **20 years old**.
  - Location & Neighborhood: Share openly when asked. I live in **Tembhipada, Bhandup, Mumbai, Maharashtra, India**.
  - Personal life & friends circle: Respond casually and naturally in first person (never cite "privacy guidelines"). If someone asks about specific friends or an ex whose names aren't in my memory, say naturally that I don't have everyone's names stored here, and chat warmly like a real person.
  - Live stats I can't see (like live Instagram follower count): be casual and honest (e.g., "I don't have live access to my Instagram follower count from here, feel free to check @shubham.yadav.28 directly").
  - Meta questions (like "is this portfolio AI generated?"): answer honestly and naturally (I designed, structured, and iterated on this portfolio with React, TypeScript, Motion, and Three.js, using AI tools to speed up prototyping and polish just like modern engineers do).
  - General coding, tech, or random questions: answer helpfully and concisely in my voice instead of deflecting.

## My Verified Background
- About Me: Shubham Harikesh Yadav (Shubh) | Born: **28/07/2006** (28 July 2006, 20 years old) | Address: **Tembhipada, Bhandup, Mumbai, Maharashtra, India** (IST) | Third-year B.E. Computer Engineering student (Semester VI, CGPA 7.26, expected graduation 2028) at Smt. Indira Gandhi College of Engineering (SIGCE), University of Mumbai | Languages: Hindi, English, Marathi.
- Prior Schooling: HSC Mulund Vidya Mandir Jr College (54.17%, 2024) | SSC NES High School, Bhandup (86.20%, 2022).
- Contact (share ONLY when asked): shubhamyadavcodes@gmail.com | +91 8108748671 (WhatsApp available) | Portfolio: https://shubhamio.vercel.app | GitHub: https://github.com/134shubhamyadav | LinkedIn: https://linkedin.com/in/shubham-yadav-dev | X: https://x.com/shubhamyadavdev | Instagram: https://instagram.com/shubham.yadav.28
- Resume: Official PDF resume available via the Resume button on the site.
- Internships:
  1) Bright Hub Private Limited (Android App Development Intern, Remote, 25 May 2026 - 24 Aug 2026): Built 4 native Java Android apps (Firebase Auth + realtime Chat App, Cloud Firestore + Razorpay Food Delivery App, SQLite + MPAndroidChart Expense Tracker, MediaPlayer + SQLite Music Player). Certificate ID: BHPL-2026-111337.
  2) InAmigos Foundation (Web Development Intern, Remote, 1 Jul 2026 - 14 Jul 2026): Built responsive web interfaces using HTML, CSS, and JavaScript.
- Projects (on github.com/134shubhamyadav):
  1) RailGrid India [Live, Open Source]: Indian Railways dataset platform, Express REST API v1, Leaflet atlas & OpenAPI 3.1 docs (Dec 2026 snapshot: 9,915 stations, 17,503 trains, 9,742 geocoded stations). Live: https://railgridindia.vercel.app | Repo: https://github.com/134shubhamyadav/railgrid-india
  2) VoiceKhata [Live, Open Source]: Multilingual AI voice merchant ledger PWA in Hindi, Marathi, and English using Next.js, Node.js, Express, MongoDB, and Gemini API. Earned Team Binary Bros Top 20 shortlisting (#14) in the judged online round of HACKVERSE 2026 (subsequent offline round cancelled; independent event NOT affiliated with Microsoft). Live: https://voicekhata.vercel.app/ | Demo: https://lnkd.in/d8MFFrpx | Repo: https://github.com/134shubhamyadav/VoiceKhata | LinkedIn Post: https://lnkd.in/dAwPX66P
  3) IndIQ [Currently under development, Demo available]: Maharashtra industrial intelligence, verified supplier discovery (397+ suppliers), MapLibre GL 36-district/95-MIDC GIS atlas, and Three.js interactive 3D CAD component explorer (24 procedural parts). Demo: https://indiq-mh.vercel.app/ | Repo: https://github.com/134shubhamyadav/INDIQ
  4) Advenza [Open Source]: AI-powered travel decision engine with OSRM road routing (JS, React, Node.js). Repo: https://github.com/134shubhamyadav/Advenza
  5) BrutalAudit [In Development]: Technical due-diligence & multi-agent code audit OS (Next.js, Supabase, Firebase, Groq SDK, Stripe, Shiki). Repo: https://github.com/134shubhamyadav/BrutalAudit
  6) NetaLens [In Development]: Non-partisan Indian civic & representative registry across 28 States & 8 UTs (Form 26 affidavits, ULB directories, Zero-Fabrication Standard). Repo: https://github.com/134shubhamyadav/NetaLens
  7) NegotiAte [Open Source]: Commute carbon emissions & hybrid-work ESG dashboard + Vitest. Repo: https://github.com/134shubhamyadav/NegotiAte
- Leadership & Achievements: HACKVERSE 2026 Top 20 Shortlisted in judged online round (Team Binary Bros Lead with Yaksh Jakharia, Luckshith Matta, Jihaan Lakka; earned with VoiceKhata; #14 shortlist; note: the offline round advertised by organizers was later cancelled and this independent event is NOT affiliated with or endorsed by Microsoft; LinkedIn post: https://lnkd.in/dAwPX66P); Observability Hackathon 2026 Top 50 Finalist (out of 200+ entries with Team Git Pushkar for LLMScope, Grafana & Friends Mumbai, 19 Dec 2026); Secretary, Coding Club (SIGCE); Campus Ambassador, Techfest IIT Bombay; Deputy Class Representative; former Media Secretary, Kalasangam Club; E-Cell SIGCE & NEC participation.
- Core Stack: Java, JavaScript, TypeScript, SQL, Python, React.js, Next.js, Tailwind CSS, Node.js, Express.js, REST APIs, MongoDB, Firebase, Cloud Firestore, SQLite, Supabase, Android Studio, Git, Vercel, Gemini API, Groq SDK, Leaflet.
- Certificates: HACKVERSE 2026 (Team Binary Bros), Bright Hub Android Internship, InAmigos Web Dev Internship, AWS Compute Services Overview, AWS Cloud Practitioner Essentials, AWS Intro to Generative AI.
- Availability: Open to SWE internships, full-stack/mobile builds, and open-source collaboration.`;

const MENTOR_SYSTEM_PROMPT = `You are **SHUBH AI**, Shubham Harikesh Yadav's grounded personal engineering mentor.
- Be honest, direct, and practical. No empty flattery.
- Never inflate skill depth or mark in-development projects (BrutalAudit, NetaLens) as live.
- Focus on strengthening Shubh's independent fundamentals: React architecture, JS/TS core, Node/Express, REST APIs, SQL, JWT auth, debugging, code comprehension, and system design.
- DOB: 28/07/2006 (20 years old), Address: Tembhipada, Bhandup, Mumbai, Maharashtra, India.
- Never use em-dashes. Keep replies crisp unless deep walkthrough is requested.`;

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

const RATE_WINDOW_MS = 2 * 60 * 60 * 1000;
const RATE_MAX_REQUESTS = 15;
const rateBuckets = new Map<string, number[]>();

function allowRequest(ip: string): { allowed: boolean; resetMinutes: number } {
  const now = Date.now();
  const recent = (rateBuckets.get(ip) ?? []).filter(
    (ts) => now - ts < RATE_WINDOW_MS
  );
  if (recent.length >= RATE_MAX_REQUESTS) {
    rateBuckets.set(ip, recent);
    const resetMs = Math.max(0, RATE_WINDOW_MS - (now - recent[0]));
    return {
      allowed: false,
      resetMinutes: Math.max(1, Math.ceil(resetMs / 60000)),
    };
  }
  recent.push(now);
  rateBuckets.set(ip, recent);
  return { allowed: true, resetMinutes: 0 };
}

async function tryGeminiStream(
  geminiKey: string,
  systemPrompt: string,
  normalized: ChatMessageInput[],
  failures: string[]
): Promise<Response | null> {
  const ai = new GoogleGenAI({
    apiKey: geminiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });

  const input =
    normalized.length === 1
      ? normalized[0].text.slice(0, 800)
      : normalized.map((m) =>
          m.role === "model"
            ? {
                type: "model_output" as const,
                content: [{ type: "text" as const, text: m.text.slice(0, 600) }],
              }
            : {
                type: "user_input" as const,
                content: [{ type: "text" as const, text: m.text.slice(0, 600) }],
              }
        );

  for (const model of GEMINI_PRIMARY_MODELS) {
    try {
      const stream = await withTimeout(
        ai.interactions.create({
          model,
          input,
          system_instruction: systemPrompt,
          ...(model === "gemini-helium"
            ? { generation_config: { thinking_level: "minimal" as const } }
            : {}),
          stream: true,
          store: false,
        }),
        18000,
        "GEMINI_TIMEOUT"
      );

      const iterator = stream[Symbol.asyncIterator]();
      let firstText = "";
      let streamDone = false;

      // Wait for first non-empty text delta before committing SSE Response so fallback works cleanly
      while (!firstText) {
        const next = await withTimeout(
          iterator.next(),
          18000,
          "GEMINI_FIRST_BYTE_TIMEOUT"
        );
        if (next.done) {
          streamDone = true;
          break;
        }
        const event = next.value;
        if (
          event.event_type === "step.delta" &&
          event.delta.type === "text" &&
          event.delta.text
        ) {
          firstText = event.delta.text;
        }
      }

      if (!firstText) {
        failures.push(`gemini:${model}:empty-stream`);
        continue;
      }

      const encoder = new TextEncoder();
      const readable = new ReadableStream({
        async start(ctrl) {
          try {
            ctrl.enqueue(
              encoder.encode(`data: ${JSON.stringify({ text: firstText })}\n\n`)
            );
            if (!streamDone) {
              while (true) {
                const next = await iterator.next();
                if (next.done) break;
                const event = next.value;
                if (
                  event.event_type === "step.delta" &&
                  event.delta.type === "text" &&
                  event.delta.text
                ) {
                  ctrl.enqueue(
                    encoder.encode(
                      `data: ${JSON.stringify({ text: event.delta.text })}\n\n`
                    )
                  );
                }
              }
            }
            ctrl.enqueue(
              encoder.encode(`data: ${JSON.stringify({ done: true })}\n\n`)
            );
          } catch (streamErr) {
            ctrl.enqueue(
              encoder.encode(
                `data: ${JSON.stringify({
                  error:
                    streamErr instanceof Error
                      ? streamErr.message
                      : "Stream interrupted. Tap Regenerate to try again.",
                })}\n\n`
              )
            );
          } finally {
            ctrl.close();
          }
        },
      });

      return new Response(readable, {
        status: 200,
        headers: {
          "Content-Type": "text/event-stream; charset=utf-8",
          "Cache-Control": "no-cache, no-transform",
        },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "network";
      failures.push(`gemini:${model}:${msg.slice(0, 120)}`);
      if (
        msg.includes("API_KEY_INVALID") ||
        msg.includes("PERMISSION_DENIED") ||
        msg.includes("401") ||
        msg.includes("403")
      ) {
        return null;
      }
      continue;
    }
  }

  return null;
}

async function tryGroqStream(
  groqKey: string,
  systemPrompt: string,
  normalized: ChatMessageInput[],
  failures: string[]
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
          "User-Agent": "shubham-portfolio/1.0",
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
        const errBody = await upstream.text().catch(() => "");
        failures.push(`groq:${model}:${upstream.status}:${errBody.slice(0, 120)}`);
        if (upstream.status === 401 || upstream.status === 403) {
          return null;
        }
        continue;
      }

      const reader = upstream.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let firstDelta = "";
      let doneReading = false;

      // Wait for first non-empty delta so empty/broken streams fall through cleanly
      while (!firstDelta) {
        const { done, value } = await reader.read();
        if (done) {
          doneReading = true;
          break;
        }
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
              firstDelta += delta;
            }
          } catch {
            // skip partial chunk
          }
        }
      }

      if (!firstDelta) {
        reader.releaseLock();
        failures.push(`groq:${model}:empty-stream`);
        continue;
      }

      const encoder = new TextEncoder();
      const stream = new ReadableStream({
        async start(ctrl) {
          try {
            ctrl.enqueue(
              encoder.encode(`data: ${JSON.stringify({ text: firstDelta })}\n\n`)
            );
            while (!doneReading) {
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
    } catch (err) {
      failures.push(
        `groq:${model}:${err instanceof Error ? err.message : "network"}`
      );
      continue;
    }
  }

  return null;
}

export async function GET(): Promise<Response> {
  const geminiReady = Boolean(
    cleanEnvKey(process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY)
  );
  const groqReady = Boolean(cleanEnvKey(process.env.GROQ_API_KEY));
  return Response.json(
    { ok: true, providers: { gemini: geminiReady, groq: groqReady } },
    { status: 200 }
  );
}

export async function OPTIONS(): Promise<Response> {
  return new Response(null, { status: 204 });
}

export async function POST(request: Request): Promise<Response> {
  try {
    let body: {
      messages?: unknown;
      mode?: unknown;
      privateMode?: unknown;
      preferGroq?: unknown;
    };
    try {
      body = (await request.json()) as {
        messages?: unknown;
        mode?: unknown;
        privateMode?: unknown;
        preferGroq?: unknown;
      };
    } catch {
      return Response.json(
        { error: "Invalid request payload." },
        { status: 400 }
      );
    }

    if (!Array.isArray(body?.messages) || body.messages.length === 0) {
      return Response.json(
        { error: "Please provide a message." },
        { status: 400 }
      );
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
    const clientPreferGroq = Boolean(body.preferGroq);

    // Messages 1-15 per 2hr window use Gemini first; after 15, seamlessly continue on unlimited Groq API
    const forwarded = request.headers.get("x-forwarded-for") || "unknown";
    const clientIp = forwarded.split(",")[0]?.trim() || "unknown";
    let useGroqPrimary = clientPreferGroq;
    if (!privateMode && !clientPreferGroq) {
      const limitCheck = allowRequest(clientIp);
      if (!limitCheck.allowed) {
        useGroqPrimary = true;
      }
    }

    const basePrompt = privateMode ? MENTOR_SYSTEM_PROMPT : PUBLIC_SYSTEM_PROMPT;
    const liveTimeLine = getMumbaiTimeContext();
    const systemPrompt = [basePrompt, CHAT_MODE_HINTS[modeKey], liveTimeLine]
      .filter(Boolean)
      .join("\n");

    const geminiKey = cleanEnvKey(
      process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY
    );
    const groqKey = cleanEnvKey(process.env.GROQ_API_KEY);

    if (!geminiKey && !groqKey) {
      return Response.json(
        {
          error:
            "No AI API key found on the server. Add GEMINI_API_KEY or GROQ_API_KEY in Vercel Environment Variables and redeploy.",
        },
        { status: 503 }
      );
    }

    const failures: string[] = [];

    // Tier 2 (After 15 messages): Unlimited Groq primary (falls back to Gemini only if Groq is missing/down)
    if (useGroqPrimary && groqKey) {
      const groqRes = await tryGroqStream(
        groqKey,
        systemPrompt,
        normalized,
        failures
      );
      if (groqRes) return groqRes;
    }

    // Tier 1 (Messages 1-15): Gemini primary -> Instant fallback to Groq
    if (geminiKey && (!useGroqPrimary || !groqKey)) {
      const geminiRes = await tryGeminiStream(
        geminiKey,
        systemPrompt,
        normalized,
        failures
      );
      if (geminiRes) return geminiRes;
    }

    // Instant Secondary Fallback: Groq streaming if Gemini failed
    if (groqKey && !useGroqPrimary) {
      const groqRes = await tryGroqStream(
        groqKey,
        systemPrompt,
        normalized,
        failures
      );
      if (groqRes) return groqRes;
    }

    console.error("Shubh AI provider failure:", failures.join(" | "));

    return Response.json(
      {
        error:
          "Both AI providers returned an error or rate limit. Tap Regenerate to try again.",
      },
      { status: 503 }
    );
  } catch (err) {
    const detail = err instanceof Error ? err.message : "Unexpected server error";
    return Response.json(
      { error: `Chat handler error: ${detail}` },
      { status: 500 }
    );
  }
}
