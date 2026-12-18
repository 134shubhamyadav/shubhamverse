/**
 * SHUBH SLM (Small Language Model)
 * Self-contained, 100% free, zero-API, on-device portfolio micro-model for Shubham Yadav.
 *
 * Architecture:
 * - Domain Corpus indexed directly from verified resume, GitHub, and portfolio records
 * - Tokenizer + lightweight stemmer + concept synonym expansion
 * - IDF-weighted BM25 + phrase/entity similarity scorer (no cloud calls, $0 cost)
 * - Multi-turn follow-up context resolver (pronouns, "more", "stack", "link", "is it live?")
 * - Multi-intent & side-by-side comparison synthesizer
 * - Role/lens adaptation (overview, recruiter, technical, mentor)
 * - Live Mumbai (IST) clock & date tool
 * - Strict zero-fabrication & zero-em-dash output guarantees
 */

export type SLMLens = "overview" | "projects" | "recruiter" | "technical" | "client" | "mentor";

export interface SLMHistoryTurn {
  role: "user" | "model";
  text: string;
}

export interface SLMOptions {
  lens?: SLMLens;
  privateMode?: boolean;
  history?: SLMHistoryTurn[];
}

export interface SLMResponse {
  text: string;
  intent: string;
  confidence: number;
  sources: string[];
  engineLabel: "SHUBH SLM";
}

interface SLMDoc {
  id: string;
  label: string;
  entityGroup?: "project" | "experience" | "profile" | "concept";
  keywords: string[];
  phrases: string[];
  corpus: string;
  privateOnly?: boolean;
  shortTitle?: string;
  summary: (ctx: { lens: SLMLens; privateMode: boolean }) => string;
  deep?: (ctx: { lens: SLMLens; privateMode: boolean }) => string;
  links?: { live?: string; repo?: string };
  stack?: string[];
  status?: string;
  problem?: string;
}

const STOP_WORDS = new Set([
  "a", "an", "the", "is", "are", "was", "were", "be", "been", "being",
  "do", "does", "did", "has", "have", "had", "can", "could", "would",
  "should", "will", "shall", "may", "might", "what", "whats", "who",
  "whos", "where", "when", "which", "whom", "whose", "tell", "me",
  "about", "give", "show", "list", "share", "explain", "describe",
  "brief", "summary", "quick", "overview", "his", "him", "he", "her",
  "she", "they", "them", "their", "shubham", "shubhams", "shubh",
  "shubhs", "yadav", "your", "yours", "you", "i", "my", "mine", "to",
  "of", "in", "on", "at", "for", "with", "from", "by", "and", "or",
  "but", "so", "if", "as", "all", "any", "some", "no", "not", "just",
  "please", "pls", "plz", "get", "find", "see", "know", "info",
  "information", "details", "detail", "built", "build", "made", "make",
  "does", "work", "works", "working", "how", "more", "very", "really",
  "this", "that", "these", "those", "it", "its", "also", "then",
]);

/** Concept synonym map for lightweight semantic query expansion. */
const SYNONYMS: Record<string, string[]> = {
  dob: ["birthday", "bday", "birthdate", "born", "age", "old"],
  age: ["dob", "born", "birthday", "old"],
  birthday: ["dob", "born", "age"],
  bday: ["dob", "birthday", "born"],
  address: ["location", "live", "hometown", "city", "neighborhood", "bhandup", "tembhipada", "stay", "where"],
  location: ["address", "live", "mumbai", "bhandup", "tembhipada"],
  home: ["address", "hometown", "mumbai", "bhandup"],
  cgpa: ["gpa", "grade", "grades", "score", "marks", "pointer", "education", "college"],
  gpa: ["cgpa", "grade", "marks", "education"],
  marks: ["cgpa", "hsc", "ssc", "score", "percentage"],
  college: ["sigce", "education", "university", "mumbai", "degree"],
  degree: ["education", "college", "computer", "engineering"],
  school: ["ssc", "hsc", "schooling", "mulund", "nes"],
  railgrid: ["rail", "railway", "railways", "train", "trains", "station", "stations", "timetable", "atlas", "leaflet", "openapi"],
  train: ["railgrid", "railway", "station"],
  railway: ["railgrid", "train", "station", "atlas"],
  voicekhata: ["khata", "voice", "udhaar", "merchant", "shopkeeper", "ledger", "marathi", "hindi"],
  khata: ["voicekhata", "udhaar", "ledger", "merchant"],
  udhaar: ["voicekhata", "ledger", "merchant"],
  brutalaudit: ["audit", "brutal", "cve", "security", "scanner", "due", "diligence", "shiki", "stripe"],
  audit: ["brutalaudit", "security", "scanner"],
  netalens: ["neta", "lens", "civic", "electoral", "affidavit", "form26", "ulb", "representative", "partisan"],
  civic: ["netalens", "electoral", "affidavit", "ulb"],
  advenza: ["travel", "trip", "trips", "itinerary", "osrm", "routing", "tour"],
  travel: ["advenza", "itinerary", "osrm"],
  negotiate: ["carbon", "esg", "climate", "emissions", "commute", "hybrid", "sustainability", "vitest"],
  esg: ["negotiate", "carbon", "emissions", "hybrid"],
  carbon: ["negotiate", "esg", "emissions"],
  llmscope: ["hackathon", "observability", "grafana", "pushkar", "finalist"],
  hackathon: ["llmscope", "observability", "grafana", "pushkar", "finalist"],
  internship: ["intern", "experience", "work", "bright", "hub", "inamigos", "android", "company", "job"],
  intern: ["internship", "experience", "bright", "inamigos"],
  experience: ["internship", "intern", "bright", "inamigos", "work", "history"],
  android: ["bright", "hub", "java", "sqlite", "razorpay", "mpandroidchart", "mediaplayer", "mobile", "app"],
  aws: ["cloud", "certificate", "cert", "ec2", "serverless", "iam", "genai"],
  cert: ["certificate", "certification", "aws", "credential", "bhpl"],
  certificate: ["cert", "certification", "aws", "credential"],
  stack: ["skills", "tech", "technology", "languages", "framework", "tools"],
  skills: ["stack", "tech", "languages", "frameworks", "tools"],
  hire: ["recruit", "recruiter", "pitch", "fit", "strongest", "why", "available", "internship"],
  recruit: ["hire", "recruiter", "pitch", "fit", "resume"],
  salary: ["ctc", "stipend", "pay", "compensation", "rate", "pricing"],
  contact: ["email", "mail", "phone", "call", "whatsapp", "reach", "linkedin", "github", "twitter", "instagram", "socials", "connect"],
  email: ["contact", "mail", "reach"],
  phone: ["contact", "whatsapp", "call", "number"],
  whatsapp: ["contact", "phone", "call"],
  resume: ["cv", "pdf", "download"],
  cv: ["resume", "pdf"],
  gap: ["weakness", "gaps", "learning", "improve", "mentor", "independent", "study"],
  weakness: ["gap", "gaps", "learning", "improve", "mentor"],
  slm: ["llm", "model", "free", "local", "offline", "api", "cost", "zero", "engine"],
  llm: ["slm", "model", "ai", "free", "local"],
  free: ["slm", "cost", "zero", "api", "local", "offline"],
  compare: ["vs", "versus", "difference", "better"],
  vs: ["compare", "versus", "difference"],
};

function normalizeRaw(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9\s/+.-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function collapseStretched(word: string): string {
  return word.replace(/(.)\1{2,}/g, "$1$1");
}

function stem(token: string): string {
  if (token.length <= 3) return token;
  if (token.endsWith("ies") && token.length > 4) return `${token.slice(0, -3)}y`;
  if (token.endsWith("ing") && token.length > 5) return token.slice(0, -3);
  if (token.endsWith("ment") && token.length > 6) return token.slice(0, -4);
  if (token.endsWith("tion") && token.length > 6) return token.slice(0, -4);
  if (token.endsWith("ed") && token.length > 4) return token.slice(0, -2);
  if (token.endsWith("es") && token.length > 4) return token.slice(0, -2);
  if (token.endsWith("s") && !token.endsWith("ss") && token.length > 3) return token.slice(0, -1);
  return token;
}

function tokenize(text: string): string[] {
  const norm = normalizeRaw(text);
  return norm
    .split(" ")
    .map((t) => t.replace(/^[.-]+|[.-]+$/g, ""))
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
}

function expandTokens(tokens: string[]): Map<string, number> {
  const weights = new Map<string, number>();
  for (const raw of tokens) {
    const t = raw.toLowerCase();
    const s = stem(t);
    weights.set(t, Math.max(weights.get(t) ?? 0, 1.0));
    weights.set(s, Math.max(weights.get(s) ?? 0, 0.95));
    const syns = SYNONYMS[t] ?? SYNONYMS[s];
    if (syns) {
      for (const syn of syns) {
        const synStem = stem(syn);
        weights.set(syn, Math.max(weights.get(syn) ?? 0, 0.52));
        weights.set(synStem, Math.max(weights.get(synStem) ?? 0, 0.48));
      }
    }
  }
  return weights;
}

function pickBySeed<T>(items: T[], seed: string): T {
  let h = 0;
  for (let i = 0; i < seed.length; i++) {
    h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return items[h % items.length];
}

function formatMumbaiClock(norm: string): string | null {
  const words = norm.split(" ").filter(Boolean);
  const asksDate = /\b(date|day is it|today|todays)\b/.test(norm);
  const asksTime = /\b(time|clock)\b/.test(norm);
  if (
    words.length > 9 ||
    (!asksTime && !asksDate) ||
    /\b(weather|forecast|temperature|news|stock|price|cricket|score|match|flight|train|timeline|runtime|realtime|real time|full time|part time|overtime|free time|response time|load time|delivery time|lead time|time complexity|date of birth|birth date|dob|certificate date|graduation date|day to day|one day|someday|every day|everyday)\b/.test(
      norm
    ) ||
    !/\b(current|now|right now|today|todays|ist|india|mumbai|what|whats|tell|check|live|is it|day is it|date|time)\b/.test(
      norm
    )
  ) {
    return null;
  }

  try {
    const now = new Date();
    const istTime = new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    }).format(now);
    const istDate = new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(now);

    if (asksDate && !asksTime) return `Today is **${istDate}** (Mumbai, IST).`;
    if (asksTime && !asksDate) return `It's currently **${istTime} IST** in Mumbai (${istDate}).`;
    return `It's currently **${istTime} IST** on **${istDate}** in Mumbai, India.`;
  } catch {
    return null;
  }
}

const SLM_CORPUS: SLMDoc[] = [
  {
    id: "identity",
    label: "Identity & Bio",
    entityGroup: "profile",
    keywords: ["who", "shubham", "bio", "profile", "intro", "introduce", "yourself", "about", "background", "student", "languages", "hindi", "marathi", "english"],
    phrases: ["who is shubham", "about shubham", "tell me about yourself", "introduce yourself"],
    corpus: "shubham harikesh yadav shubh third year computer engineering student semester vi sigce university of mumbai hindi english marathi full stack android ai geospatial builder",
    shortTitle: "About Shubham",
    summary: () =>
      "I'm **Shubham Harikesh Yadav (Shubh)**, a third-year **B.E. Computer Engineering** student (Sem VI, **CGPA 7.26**, expected 2028) at **SIGCE, University of Mumbai**. Born **28 July 2006** in **Tembhipada, Bhandup, Mumbai**, I speak Hindi, English, and Marathi, and build full-stack web, Android, geospatial, and AI systems like **RailGrid India**, **VoiceKhata**, **BrutalAudit**, and **NetaLens**.",
    deep: () =>
      "I've completed two remote engineering internships (**Bright Hub Private Limited** in native Java Android and **InAmigos Foundation** in web UI), shipped **6+ open-source systems** on GitHub, earned **3 AWS training certificates**, and reached **Top 50 Finalist** (out of 200+ entries) at **Observability Hackathon 2026** with Team Git Pushkar for **LLMScope**.",
  },
  {
    id: "dob-age",
    label: "Date of Birth & Age",
    entityGroup: "profile",
    keywords: ["dob", "date", "birth", "birthday", "bday", "born", "age", "old", "2006", "july"],
    phrases: ["date of birth", "how old", "birth date", "his dob", "when was he born"],
    corpus: "date of birth dob birthday 28/07/2006 28 july 2006 20 years old age",
    summary: () => "My date of birth is **28/07/2006** (28 July 2006), so I'm **20 years old**.",
  },
  {
    id: "location",
    label: "Location & Address",
    entityGroup: "profile",
    keywords: ["address", "live", "location", "hometown", "neighborhood", "bhandup", "tembhipada", "mumbai", "maharashtra", "india", "stay", "city", "timezone", "ist"],
    phrases: ["where do you live", "where does he live", "where is he from", "home address"],
    corpus: "tembhipada bhandup mumbai maharashtra india ist timezone residential address location hometown",
    summary: () => "I live in **Tembhipada, Bhandup, Mumbai, Maharashtra, India** (IST timezone).",
  },
  {
    id: "education",
    label: "Education & CGPA",
    entityGroup: "profile",
    keywords: ["education", "college", "university", "cgpa", "gpa", "degree", "semester", "graduation", "sigce", "2028", "score", "marks", "grade", "pointer", "academic"],
    phrases: ["education and cgpa", "what is his cgpa", "which college", "graduation year"],
    corpus: "bachelor of engineering computer engineering sigce smt indira gandhi college university of mumbai navi mumbai semester vi cgpa 7.26 2028 hsc 54.17 ssc 86.20",
    shortTitle: "Education",
    summary: () =>
      `Here's my academic background:
- **B.E. Computer Engineering (Third Year · Sem VI):** Smt. Indira Gandhi College of Engineering (SIGCE), University of Mumbai · **CGPA 7.26 / 10.0** (Expected 2028)
- **HSC (Class XII):** Mulund Vidya Mandir Junior College (**54.17%**, 2024)
- **SSC (Class X):** NES High School, Bhandup (**86.20%**, 2022)`,
  },
  {
    id: "bright-hub",
    label: "Bright Hub Internship",
    entityGroup: "experience",
    keywords: ["bright", "hub", "bhpl", "android", "java", "xml", "firebase", "firestore", "razorpay", "sqlite", "mpandroidchart", "mediaplayer", "chat", "food", "expense", "music", "90"],
    phrases: ["bright hub", "android internship", "4 android apps", "food delivery app", "expense tracker"],
    corpus: "bright hub private limited android app development intern remote 90 days 25 may 2026 24 august 2026 java xml firebase auth realtime chat food delivery cloud firestore razorpay expense tracker sqlite mpandroidchart music player mediaplayer bhpl-2026-111337",
    shortTitle: "Bright Hub (Android Intern)",
    status: "Completed (90 Days · Remote)",
    stack: ["Java", "XML", "Android Studio", "Firebase", "Cloud Firestore", "Razorpay", "SQLite", "MPAndroidChart", "MediaPlayer"],
    summary: ({ privateMode }) =>
      `**Bright Hub Private Limited · Android App Development Intern** *(25 May 2026 - 24 Aug 2026 · Remote)*
- **Impact:** Shipped **4 native Java Android apps in 90 days**
- Real-time Chat App (\`Firebase Auth\` + Realtime DB), Food Delivery App (\`Cloud Firestore\` + \`Razorpay\`), Expense Tracker (\`SQLite\` + \`MPAndroidChart\`), and Music Player (\`MediaPlayer\` + \`SQLite\`)
- Certificate ID: \`BHPL-2026-111337\`${privateMode ? " *(note: cert scan says 26 Aug 2026 vs 4 Sep 2026 on resume)*" : ""}`,
  },
  {
    id: "inamigos",
    label: "InAmigos Internship",
    entityGroup: "experience",
    keywords: ["inamigos", "iaf", "foundation", "web", "html", "css", "javascript", "outreach", "responsive", "14"],
    phrases: ["inamigos foundation", "web development intern"],
    corpus: "inamigos foundation iaf web development intern remote 1 july 2026 14 july 2026 html css javascript responsive outreach web ui 21 jul 2026",
    shortTitle: "InAmigos Foundation (Web Intern)",
    status: "Completed (14-Day Sprint · Remote)",
    stack: ["HTML5", "CSS3", "JavaScript"],
    summary: () =>
      `**InAmigos Foundation (IAF) · Web Development Intern** *(1 Jul 2026 - 14 Jul 2026 · Remote)*
- **Impact:** Responsive outreach web UIs shipped in a **14-day sprint**
- Built mobile-friendly HTML, CSS, and JavaScript modules with certificate issued on 21 Jul 2026.`,
  },
  {
    id: "internships-overview",
    label: "Internships & Experience",
    entityGroup: "experience",
    keywords: ["internship", "internships", "intern", "experience", "work", "history", "companies", "jobs", "career", "delivered"],
    phrases: ["internship experience", "work experience", "tell me about his internships"],
    corpus: "internships experience bright hub android java 4 apps 90 days inamigos foundation web html css javascript remote",
    shortTitle: "Experience",
    summary: ({ privateMode }) =>
      `I've completed **2 remote engineering internships**:
- **Bright Hub Private Limited (Android Intern · 90 days):** Shipped **4 native Java Android apps** (Chat, Food Delivery w/ Razorpay, Expense Tracker, Music Player). Cert ID: \`BHPL-2026-111337\`${privateMode ? " *(26 Aug scan vs 4 Sep resume)*" : ""}.
- **InAmigos Foundation (Web Intern · 14 days):** Shipped responsive outreach web UIs with \`HTML\`, \`CSS\`, and \`JavaScript\`.`,
  },
  {
    id: "railgrid-india",
    label: "RailGrid India",
    entityGroup: "project",
    keywords: ["railgrid", "rail", "railway", "railways", "indian", "train", "trains", "station", "stations", "timetable", "leaflet", "atlas", "openapi", "fare", "9915", "17503", "9742", "geospatial"],
    phrases: ["railgrid india", "rail grid", "indian railways dataset", "railway api"],
    corpus: "railgrid india live open source indian railways dataset platform rest api v1 leaflet geospatial atlas openapi 3.1 typescript react vite express tailwind 9915 stations 17503 trains 9742 geocoded fare modelling jszip",
    shortTitle: "RailGrid India",
    status: "Live · Open Source",
    problem: "Structured, developer-ready Indian Railways stations, timetables, and geospatial records.",
    stack: ["TypeScript", "React", "Vite", "Express.js", "Leaflet", "Tailwind CSS", "OpenAPI 3.1"],
    links: {
      live: "https://railgridindia.vercel.app",
      repo: "https://github.com/134shubhamyadav/railgrid-india",
    },
    summary: ({ lens }) =>
      `**RailGrid India** *(Live · Open Source)* is my Indian Railways dataset platform, versioned Express REST API v1, and Leaflet station atlas.
- Dec 2026 snapshot: **9,915 stations**, **17,503 train records**, **9,742 geocoded stations** (19/19 validation checks passed)
- Stack: \`TypeScript\`, \`React\`, \`Express.js\`, \`Leaflet\`, \`Tailwind CSS\`, \`OpenAPI 3.1\`${
        lens === "technical"
          ? "\n- Architecture: React + Leaflet explorer over versioned Express REST API v1 with downloadable JSON/bulk snapshots."
          : ""
      }
- Links: [Live App](https://railgridindia.vercel.app) · [GitHub Repo](https://github.com/134shubhamyadav/railgrid-india)`,
    deep: () =>
      "Key engineering trade-offs on **RailGrid India**: keeping timetable snapshots accurate as schedules change, keeping large Leaflet marker sets snappy on budget mobile devices, and expanding automated API route test coverage.",
  },
  {
    id: "voicekhata",
    label: "VoiceKhata",
    entityGroup: "project",
    keywords: ["voicekhata", "voice", "khata", "udhaar", "merchant", "shopkeeper", "ledger", "pwa", "hindi", "marathi", "english", "mongodb", "gemini", "fintech", "credit"],
    phrases: ["voice khata", "voice ledger", "merchant ledger", "how does voicekhata work"],
    corpus: "voicekhata live open source multilingual ai voice merchant ledger khata udhaar hindi marathi english pwa nextjs react nodejs express mongodb gemini api risk scoring reminders",
    shortTitle: "VoiceKhata",
    status: "Live · Open Source",
    problem: "Eliminates manual typing friction for local Indian shopkeepers tracking customer udhaar.",
    stack: ["Next.js", "React", "Node.js", "Express.js", "MongoDB", "Gemini API", "PWA"],
    links: {
      live: "https://voicekhata.vercel.app/",
      repo: "https://github.com/134shubhamyadav/VoiceKhata",
    },
    summary: ({ lens }) =>
      `**VoiceKhata** *(Live · Open Source)* is my multilingual AI voice-first digital merchant ledger (Khata) PWA supporting **Hindi, Marathi, and English**.
- **Achievement:** Shortlisted among **Top 20 teams in the judged online round of HACKVERSE 2026** (Team **Binary Bros**, Lead; the advertised offline round was later cancelled, and this was an independent event not affiliated with Microsoft).
- Records customer credit (udhaar), payment logs, reminder workflows, and risk indicators${
        lens === "technical"
          ? "\n- Architecture: Next.js PWA -> Express/Node REST API -> MongoDB, with speech recognition + Gemini API transaction parsing."
          : "\n- Stack: `Next.js`, `Node.js`, `Express.js`, `MongoDB`, `Gemini API`, `PWA`"
      }
- Links: [Live App](https://voicekhata.vercel.app/) · [GitHub Repo](https://github.com/134shubhamyadav/VoiceKhata) · [LinkedIn Post](https://lnkd.in/dAwPX66P)`,
    deep: () =>
      "Main challenges I'm solving on **VoiceKhata**: noisy shop audio, Hinglish/Marathi code-mixed parsing accuracy, offline IndexedDB sync reliability, and stronger JWT auth hardening.",
  },
  {
    id: "indiq",
    label: "IndIQ",
    entityGroup: "project",
    keywords: ["indiq", "ind", "iq", "maharashtra", "industrial", "midc", "cad", "3d", "threejs", "maplibre", "gis", "suppliers", "valve", "pump", "bearing", "gearbox", "rfq", "surplus"],
    phrases: ["ind iq", "industrial intelligence", "3d component catalog", "maharashtra midc"],
    corpus: "indiq currently under development demo available maharashtra industrial intelligence 36 districts 95 midc areas 397 verified suppliers 24 procedural 3d cad components threejs maplibre gl firebase firestore express vitest surplus inventory rfq",
    shortTitle: "IndIQ",
    status: "Currently under development · Demo available",
    problem: "Unifies Maharashtra's 36-district MIDC supplier ecosystem and interactive 3D industrial CAD inspection in one platform.",
    stack: ["TypeScript", "React", "Three.js", "MapLibre GL", "Firebase", "Express.js", "Vitest"],
    links: {
      live: "https://indiq-mh.vercel.app/",
      repo: "https://github.com/134shubhamyadav/INDIQ",
    },
    summary: ({ lens }) =>
      `**IndIQ** *(Currently under development · Demo available)* is an industrial intelligence, verified supplier discovery, and interactive 3D CAD catalog built for **Maharashtra's 36-district manufacturing ecosystem**.
- Maps all **36 official districts** and **95 MIDC industrial areas** with MapLibre GL, plus **397+ verified suppliers**
- Includes **24 procedural Three.js 3D components** (valves, pumps, bearings, gearboxes) with cutaway inspection${
        lens === "technical"
          ? "\n- Quality: 12-point automated data integrity suite, linted Firestore security rules, and Vitest checks."
          : "\n- Stack: `TypeScript`, `React`, `Three.js`, `MapLibre GL`, `Firebase`, `Express.js`, `Vitest`"
      }
- Links: [Live Demo](https://indiq-mh.vercel.app/) · [GitHub Repo](https://github.com/134shubhamyadav/INDIQ)`,
    deep: () =>
      "Key engineering priorities on **IndIQ**: keeping procedural Three.js 3D parts lightweight with clean GPU disposal, maintaining zero fabricated supplier coordinates via automated integrity checks, and finishing active workflows before full release.",
  },
  {
    id: "brutalaudit",
    label: "BrutalAudit",
    entityGroup: "project",
    keywords: ["brutalaudit", "brutal", "audit", "security", "cve", "secrets", "coupling", "multi-agent", "groq", "supabase", "firebase", "stripe", "shiki", "chartjs", "devtools", "linter"],
    phrases: ["brutal audit", "code audit", "technical due diligence"],
    corpus: "brutalaudit in development technical due diligence multi agent code audit os security devops architecture cve exposed secrets circular dependencies n+1 queries nextjs supabase postgresql firebase groq sdk stripe shiki chartjs",
    shortTitle: "BrutalAudit",
    status: "In Development",
    problem: "Catches architectural coupling, secrets, CVEs, and N+1 issues standard linters miss.",
    stack: ["Next.js", "Supabase (PostgreSQL)", "Firebase", "Groq SDK", "Stripe", "Shiki", "Chart.js"],
    links: {
      repo: "https://github.com/134shubhamyadav/BrutalAudit",
    },
    summary: () =>
      `**BrutalAudit** *(In Development)* is a technical due-diligence OS combining static checks with multi-agent AI personas (Security, DevOps, Architecture).
- Targets exposed secrets, SQL injection vectors, circular dependencies, N+1 queries, and bundle bloat
- Stack: \`Next.js\`, \`Supabase\`, \`Firebase\`, \`Groq SDK\`, \`Stripe\`, \`Shiki\`, \`Chart.js\`
- Note: Currently in active development (not launched yet) · [GitHub Repo](https://github.com/134shubhamyadav/BrutalAudit)`,
    deep: () =>
      "Focus areas before launching **BrutalAudit**: lowering false positives in static + LLM reviews, chunking large repos cleanly within token limits, and completing end-to-end auth/billing verification.",
  },
  {
    id: "netalens",
    label: "NetaLens",
    entityGroup: "project",
    keywords: ["netalens", "neta", "lens", "civic", "electoral", "affidavit", "form26", "form", "26", "ulb", "representative", "registry", "non-partisan", "nullability", "zero-fabrication", "states", "uts"],
    phrases: ["neta lens", "civic registry", "zero fabrication", "form 26"],
    corpus: "netalens in development independent non partisan indian civic public representative registry electoral rosters form 26 affidavit urban local body ulb 28 states 8 union territories zero fabrication nullability typescript react",
    shortTitle: "NetaLens",
    status: "In Development",
    problem: "Organizes fragmented Indian civic/electoral data without partisan bias or fabricated fields.",
    stack: ["TypeScript", "React", "Civic Schemas", "Data Validation"],
    links: {
      repo: "https://github.com/134shubhamyadav/NetaLens",
    },
    summary: () =>
      `**NetaLens** *(In Development)* is an independent, non-partisan Indian civic & representative registry designed across all **28 States and 8 Union Territories**.
- Uses a strict **Zero-Fabrication & Nullability Standard** (missing official records remain \`null\`, never guessed)
- Covers electoral rosters, Form 26 affidavit summaries, and ULB directories with citations · [GitHub Repo](https://github.com/134shubhamyadav/NetaLens)`,
    deep: () =>
      "Main technical challenge in **NetaLens**: building repeatable, verifiable ingestion pipelines from official ECI/ULB sources without manual drift.",
  },
  {
    id: "advenza",
    label: "Advenza",
    entityGroup: "project",
    keywords: ["advenza", "travel", "trip", "itinerary", "osrm", "routing", "road", "transit", "multi-agent", "planner"],
    phrases: ["travel planner", "travel decision engine", "osrm routing"],
    corpus: "advenza open source ai travel decision engine multi agent planner itinerary budgets osrm road network routing javascript react nodejs",
    shortTitle: "Advenza",
    status: "Open Source",
    problem: "Unifies multi-modal trip planning and real road routing into one AI decision engine.",
    stack: ["JavaScript", "React", "Node.js", "OSRM", "Multi-Agent AI"],
    links: {
      repo: "https://github.com/134shubhamyadav/Advenza",
    },
    summary: () =>
      `**Advenza** *(Open Source)* is an AI-powered travel decision engine combining multi-agent itinerary planning with **OSRM road-network routing**.
- Stack: \`JavaScript\`, \`React\`, \`Node.js\`, \`OSRM\` · [GitHub Repo](https://github.com/134shubhamyadav/Advenza)`,
    deep: () =>
      "Next improvements on **Advenza**: grounding travel times and budgets in live transit APIs to prevent hallucinated estimates, and shipping a hosted live URL.",
  },
  {
    id: "negotiate",
    label: "NegotiAte",
    entityGroup: "project",
    keywords: ["negotiate", "carbon", "emissions", "esg", "climate", "commute", "hybrid", "sustainability", "co2", "vitest", "workplace"],
    phrases: ["carbon emissions", "hybrid work", "esg dashboard"],
    corpus: "negotiate open source commute carbon emissions hybrid work esg dashboard workplace savings proposal generator react vite tailwind vitest",
    shortTitle: "NegotiAte",
    status: "Open Source",
    problem: "Quantifies commute CO2 emissions and cost savings to support hybrid-work proposals.",
    stack: ["React", "Vite", "Tailwind CSS", "Vitest"],
    links: {
      repo: "https://github.com/134shubhamyadav/NegotiAte",
    },
    summary: () =>
      `**NegotiAte** *(Open Source)* is a commute carbon-emissions and hybrid-work ESG dashboard with automated proposal generation and \`Vitest\` unit checks.
- Stack: \`React\`, \`Vite\`, \`Tailwind CSS\`, \`Vitest\` · [GitHub Repo](https://github.com/134shubhamyadav/NegotiAte)`,
  },
  {
    id: "hackverse-2026",
    label: "HACKVERSE 2026 · Top 20 Shortlisted (Online Round)",
    entityGroup: "project",
    keywords: ["hackverse", "binary", "bros", "top", "20", "qualified", "shortlisted", "yaksh", "luckshith", "jihaan", "voicekhata", "linkedin", "cancelled", "microsoft", "hyderabad"],
    phrases: ["hackverse 2026", "binary bros", "top 20 teams", "microsoft hyderabad"],
    corpus: "hackverse 2026 top 20 shortlisted judged online round team binary bros shubham yadav lead yaksh jakharia luckshith matta jihaan lakka voicekhata 14 offline round cancelled independent event not affiliated with microsoft linkedin post https://lnkd.in/dAwPX66P",
    shortTitle: "HACKVERSE 2026 (Top 20)",
    status: "Online Round Shortlist (Offline Finale Cancelled)",
    summary: () =>
      `**HACKVERSE 2026 · Top 20 Shortlisted (Judged Online Round)**
- Earned **#14 shortlisting** in the judged online round with **VoiceKhata** as **Team Binary Bros** (Shubham Yadav *Lead*, Yaksh Jakharia, Luckshith Matta, and Jihaan Lakka).
- **Important note:** The subsequent offline event advertised by organizers was later cancelled and did not take place. This was an independent third-party hackathon and is **not affiliated with or endorsed by Microsoft**.
- Links: [LinkedIn Post](https://lnkd.in/dAwPX66P) · [Live Demo](https://lnkd.in/d8MFFrpx) · [GitHub](https://lnkd.in/dD8HBfPS)`,
  },
  {
    id: "llmscope",
    label: "Observability Hackathon 2026 & LLMScope",
    entityGroup: "project",
    keywords: ["llmscope", "observability", "hackathon", "grafana", "pushkar", "finalist", "top", "50", "2026", "achievement", "award", "competition"],
    phrases: ["observability hackathon", "team git pushkar", "top 50 finalist", "llm scope"],
    corpus: "observability hackathon 2026 grafana and friends mumbai 19 dec 2026 team git pushkar llmscope top 50 finalist out of 200+ entries not winner",
    shortTitle: "LLMScope (Hackathon Finalist)",
    status: "Top 50 Finalist (not winner)",
    summary: () =>
      `**Observability Hackathon 2026 (Top 50 Finalist · 19 Dec 2026)**
- Project: **LLMScope** with Team **Git Pushkar** (organized by **Grafana & Friends Mumbai**)
- Distinction: Selected among **Top 50 finalists out of 200+ entries** *(honest note: Finalist, not winner)*`,
  },
  {
    id: "projects-overview",
    label: "Projects Portfolio",
    entityGroup: "project",
    keywords: ["projects", "project", "repos", "repositories", "portfolio", "shipped", "apps", "systems", "work", "all", "list", "github"],
    phrases: ["what projects", "projects built", "all projects", "list projects"],
    corpus: "railgrid india voicekhata indiq advenza brutalaudit netalens negotiate llmscope live open source in development demo available github 134shubhamyadav",
    summary: () =>
      `Here are the main systems I've built (all on [GitHub](https://github.com/134shubhamyadav)):
- **RailGrid India** *(Live)*: Indian Railways REST API v1 & Leaflet atlas (9,915 stations, 17,503 trains)
- **VoiceKhata** *(Live)*: Hindi/Marathi/English voice-first merchant ledger PWA
- **IndIQ** *(Under Dev · Demo Available)*: Maharashtra 3D CAD & MIDC industrial GIS platform ([Demo](https://indiq-mh.vercel.app/))
- **Advenza** *(Open Source)*: AI travel decision engine with OSRM road routing
- **BrutalAudit** *(In Development)*: Multi-agent AI code audit & due-diligence OS
- **NetaLens** *(In Development)*: Zero-fabrication Indian civic registry (28 States, 8 UTs)
- **NegotiAte** *(Open Source)*: Commute carbon ESG dashboard + Vitest
- **LLMScope** *(Top 50 Finalist)*: Observability Hackathon 2026 entry (Team Git Pushkar)`,
  },
  {
    id: "tech-stack",
    label: "Tech Stack & Skills",
    entityGroup: "profile",
    keywords: ["tech", "stack", "skills", "skill", "technologies", "languages", "language", "frameworks", "tools", "react", "nextjs", "typescript", "javascript", "java", "python", "sql", "node", "express", "mongodb", "firebase", "supabase", "sqlite", "tailwind", "flutter", "docker"],
    phrases: ["tech stack", "programming languages", "what tools", "what frameworks"],
    corpus: "java javascript typescript sql python react nextjs html5 css3 tailwind vite nodejs express rest api openapi mongodb firebase cloud firestore sqlite supabase indexeddb android studio leaflet osrm gemini groq git github vercel vitest flutter react native docker angular",
    summary: ({ privateMode }) =>
      privateMode
        ? `Shubh's stack (strictly separated by proof):
- **Demonstrated in projects/internships:** \`Java\`, \`JS/TS\`, \`SQL\`, \`Python\`, \`React\`, \`Next.js\`, \`Tailwind\`, \`Node/Express\`, \`MongoDB\`, \`Firebase\`, \`SQLite\`, \`Supabase\`, \`Android Studio\`, \`Leaflet\`, \`Gemini API\`, \`Groq SDK\`, \`Vitest\`
- **Familiar / Actively Strengthening:** Independent React state architecture, TS/JS core, SQL modeling, JWT auth, debugging, system design, \`Docker\`, \`Flutter\`, \`React Native\`, \`Angular\`, AWS core services`
        : `Here's the tech stack I work with:
- **Languages:** \`Java\`, \`JavaScript\`, \`TypeScript\`, \`SQL\`, \`Python\`
- **Frontend:** \`React.js\`, \`Next.js\`, \`Tailwind CSS\`, \`HTML5/CSS3\`, \`Vite\`
- **Backend & DBs:** \`Node.js\`, \`Express.js\`, \`REST APIs\`, \`MongoDB\`, \`Firebase\`, \`Cloud Firestore\`, \`SQLite\`, \`Supabase\`
- **Mobile, AI & Tools:** \`Android Studio\`, \`Gemini API\`, \`Groq SDK\`, \`Leaflet\`, \`Git\`, \`Vercel\`, \`Vitest\` · Spoken: Hindi, English, Marathi`,
  },
  {
    id: "certificates",
    label: "Certificates & AWS",
    entityGroup: "profile",
    keywords: ["certificates", "certificate", "certification", "certifications", "certs", "aws", "cloud", "compute", "practitioner", "genai", "generative", "credentials"],
    phrases: ["aws certificates", "verified certificates", "what certifications"],
    corpus: "hackverse 2026 binary bros top 20 online round bright hub android internship bhpl-2026-111337 inamigos web development aws compute services overview aws cloud practitioner essentials introduction to generative ai art of the possible 6 certificates",
    summary: ({ privateMode }) =>
      `I hold **6 verified certificates & hackathon honors** (1 hackathon + 2 internships + 3 AWS training completion certificates):
- **HACKVERSE 2026 · Top 20 Shortlisted** (Judged online round · Team Binary Bros · VoiceKhata · offline round cancelled, independent event · [LinkedIn Post](https://lnkd.in/dAwPX66P))
- **Android App Development Internship** (Bright Hub · ID \`BHPL-2026-111337\`${privateMode ? " · 26 Aug scan / 4 Sep resume" : ""})
- **Web Development Internship** (InAmigos Foundation · Jul 2026)
- **AWS Compute Services Overview** (AWS Training${privateMode ? " · 12 Jun resume / 18 Jun portfolio" : " · Jun 2026"})
- **AWS Cloud Practitioner Essentials** (AWS Training · Jun 2026)
- **Introduction to Generative AI: Art of the Possible** (AWS Training · Jun 2026)`,
  },
  {
    id: "leadership",
    label: "Leadership & Campus Roles",
    entityGroup: "profile",
    keywords: ["leadership", "roles", "club", "coding", "secretary", "techfest", "iit", "bombay", "ambassador", "representative", "cr", "kalasangam", "media", "ecell", "e-cell", "nec", "entrepreneurship"],
    phrases: ["coding club", "techfest iit bombay", "campus ambassador", "leadership roles"],
    corpus: "secretary coding club sigce campus ambassador techfest iit bombay deputy class representative former media secretary kalasangam club e-cell sigce national entrepreneurship challenge nec",
    summary: () =>
      `Outside code, I've taken on several campus leadership roles at SIGCE:
- **Secretary**, Coding Club (SIGCE)
- **Campus Ambassador**, Techfest, IIT Bombay
- **Deputy Class Representative**, Computer Engineering
- **Former Media Secretary**, Kalasangam Club
- Participant / member in **E-Cell SIGCE** and the **National Entrepreneurship Challenge (NEC)**`,
  },
  {
    id: "why-hire",
    label: "Why Hire Shubham",
    entityGroup: "profile",
    keywords: ["hire", "hiring", "recruit", "recruiter", "fit", "pitch", "strongest", "value", "standout", "interview", "offer", "intern", "swe", "should", "good"],
    phrases: ["why should we hire", "why hire shubham", "elevator pitch", "recruiter brief", "good fit"],
    corpus: "why hire shubham recruiter pitch brief 2 remote internships 4 native java android apps 90 days railgrid voicekhata live deployments cgpa 7.26 2028 top 20 hackverse online round top 50 finalist observability hackathon 6 certificates aws practical builder",
    summary: () =>
      `Here's the honest **recruiter snapshot** of why teams bring me on:
- **Ships end-to-end systems:** Live deployed products (**RailGrid India** w/ 9,915 stations & 17,503 trains, **VoiceKhata** multilingual voice PWA) plus active builds like **IndIQ** ([Demo](https://indiq-mh.vercel.app/)).
- **Proven internship delivery:** Shipped **4 native Java Android apps in 90 days** at Bright Hub and responsive web UIs in a 14-day sprint at InAmigos.
- **Strong hackathon & cloud signal:** **HACKVERSE 2026 Top 20** (judged online round with **VoiceKhata**, Team Binary Bros · offline finale later cancelled, independent event · [LinkedIn](https://lnkd.in/dAwPX66P)), **Top 50 Finalist** at Observability Hackathon 2026, **CGPA 7.26** (SIGCE, 2028), and **3 AWS** training certificates.
- **Coachable & honest:** I clearly distinguish proven shipped skills from fundamentals I'm actively sharpening independently.`,
  },
  {
    id: "learning-gaps",
    label: "Honest Learning Gaps & Coaching",
    entityGroup: "profile",
    keywords: ["gap", "gaps", "weakness", "weaknesses", "improve", "learning", "study", "plan", "mentor", "independent", "fundamentals", "audit", "honest", "quiz", "teach", "practice"],
    phrases: ["learning gaps", "active learning gaps", "what should i study", "audit my career", "weak spots"],
    corpus: "learning gaps weaknesses independent react state hooks javascript typescript fundamentals nodejs express middleware rest api sql queries schemas jwt authentication debugging code comprehension system design mentor coaching",
    summary: ({ privateMode }) =>
      privateMode
        ? `Honest engineering growth plan (separating AI-assisted shipping from independent mastery):
- **Frontend & Core:** Independent React architecture, JS/TS fundamentals (closures, async, narrowing)
- **Backend & Data:** Node/Express middleware, REST API validation, SQL joins/indexes, JWT auth security
- **Craft:** Systematic debugging, tracing unfamiliar code line-by-line, and system design trade-offs
- **Best next step:** Rebuild one small Express + SQL + JWT CRUD route completely from scratch without AI autocomplete.`
        : "I'm honest about staying grounded as a student engineer: while I've shipped full-stack, mobile, and AI apps, I actively spend time sharpening independent **React architecture**, **TypeScript/JS core**, **Node/Express APIs**, **SQL schema design**, **JWT auth**, and **system design** from scratch.",
  },
  {
    id: "career-goals",
    label: "Career Goals & Availability",
    entityGroup: "profile",
    keywords: ["goal", "goals", "career", "availability", "available", "open", "roles", "freelance", "collaborate", "collaboration", "salary", "ctc", "stipend", "pay", "target", "companies"],
    phrases: ["career goals", "salary expectations", "open to work", "available for"],
    corpus: "software engineering full stack frontend applied ai geospatial open source internships practical builds collaboration salary expectations not provided",
    summary: () =>
      `I'm open to **software engineering internships**, **full-stack/mobile builds**, and **open-source collaboration**. My strongest interest tracks are Full-Stack Product Engineering, Frontend/Design Systems, Applied AI, and Geospatial/Civic Data. *(Specific target companies and salary/stipend expectations aren't listed publicly.)*`,
  },
  {
    id: "contact",
    label: "Contact & Social Links",
    entityGroup: "profile",
    keywords: ["contact", "email", "mail", "phone", "call", "number", "whatsapp", "reach", "linkedin", "twitter", "instagram", "socials", "social", "connect", "message"],
    phrases: ["how to contact", "contact him", "reach out", "social links", "whatsapp number"],
    corpus: "contact email shubhamyadavcodes@gmail.com phone whatsapp +91 8108748671 github 134shubhamyadav linkedin shubham-yadav-dev x twitter shubhamyadavdev instagram shubham.yadav.28 portfolio shubhamio.vercel.app",
    summary: () =>
      `You can reach me directly anytime (Mumbai, IST):
- **Email:** shubhamyadavcodes@gmail.com
- **Phone / WhatsApp:** +91 8108748671 · [Message on WhatsApp](https://wa.me/918108748671?text=Hey%20Shubham%2C%20I%20saw%20your%20portfolio%20and%20would%20love%20to%20connect!)
- **Links:** [GitHub](https://github.com/134shubhamyadav) · [LinkedIn](https://linkedin.com/in/shubham-yadav-dev) · [X](https://x.com/shubhamyadavdev) · [Instagram](https://instagram.com/shubham.yadav.28)`,
  },
  {
    id: "resume",
    label: "Resume PDF",
    entityGroup: "profile",
    keywords: ["resume", "cv", "pdf", "download", "curriculum", "vitae"],
    phrases: ["download resume", "view resume", "resume pdf"],
    corpus: "resume cv curriculum vitae pdf download button hero contact",
    summary: () =>
      "You can view and download my **official PDF resume** directly using the **Resume PDF** button right inside the portfolio or below this reply.",
  },
  {
    id: "philosophy",
    label: "Philosophy & Quotes",
    entityGroup: "profile",
    keywords: ["quote", "quotes", "philosophy", "motto", "mindset", "belief", "inspiration"],
    phrases: ["personal philosophy", "favorite quote", "life motto"],
    corpus: "personal philosophy quote motto mindset answers questions exploring possibilities building imagination",
    summary: () =>
      `My personal note: *"I may not have all the answers today, but I refuse to stop asking questions, exploring possibilities, and building things that once existed only in my imagination."*`,
  },
  {
    id: "slm-architecture",
    label: "How SHUBH AI Works",
    entityGroup: "concept",
    keywords: ["slm", "llm", "model", "free", "local", "offline", "zero", "cost", "api", "groq", "gemini", "generated", "bot", "portfolio", "engine", "work", "built"],
    phrases: ["how does shubh ai work", "how does shubh slm work", "slm vs llm", "is this free", "ai generated", "how was this built"],
    corpus: "shubh ai assistant portfolio react typescript motion threejs gemini groq natural language",
    summary: () =>
      `I'm **SHUBH AI**, Shubham's virtual twin built right into his portfolio. Ask me anything about his projects, internships, stack, background, or even general questions and I'll handle the routing automatically.`,
  },
  {
    id: "verification-report",
    label: "Knowledge Verification Report",
    entityGroup: "profile",
    privateOnly: true,
    keywords: ["verification", "report", "discrepancy", "discrepancies", "conflicting", "kb", "knowledge", "base", "audit", "dates"],
    phrases: ["knowledge verification report", "verification report", "conflicting information"],
    corpus: "verification report discrepancies conflicting bright hub 26 aug 4 sep aws compute 12 jun 18 jun remote overlap angular docker flutter react native knowledge base",
    summary: () =>
      `Flagged items from the **SHUBH AI Verification Report** (inspect full JSON via the **KB** icon):
- **Bright Hub certificate date:** \`26/08/2026\` on certificate scan vs \`4 Sep 2026\` on resume (work period \`25 May - 24 Aug 2026\` matches both).
- **AWS Compute Services date:** \`12 Jun 2026\` on resume vs \`18 Jun 2026\` on portfolio card.
- **Internship overlap:** InAmigos (\`1-14 Jul 2026\`) ran concurrently with Bright Hub (\`25 May - 24 Aug 2026\`) since both were remote.
- **Skill proof tiering:** \`Angular\`, \`Docker\`, \`Flutter\`, and \`React Native\` stay under *Familiar / Learning* until backed by public repos.`,
  },
  {
    id: "tech-faq-rest",
    label: "REST API Fundamentals",
    entityGroup: "concept",
    keywords: ["rest", "api", "endpoint", "http", "get", "post", "put", "delete", "status", "openapi"],
    phrases: ["what is rest api", "how rest api works", "rest apis"],
    corpus: "rest api http methods get post put patch delete status codes 200 201 400 401 404 500 json stateless openapi railgrid",
    summary: () =>
      `A **REST API** exposes resources over HTTP URLs using standard methods (\`GET\`, \`POST\`, \`PUT/PATCH\`, \`DELETE\`) and honest status codes (\`200\`, \`201\`, \`400\`, \`401\`, \`404\`, \`500\`). On **RailGrid India**, I document the versioned \`/v1\` endpoints with **OpenAPI 3.1** so developers know every parameter and response shape.`,
  },
  {
    id: "tech-faq-jwt",
    label: "Auth & JWT Fundamentals",
    entityGroup: "concept",
    keywords: ["jwt", "auth", "authentication", "authorization", "token", "session", "cookie", "csrf", "cors", "login"],
    phrases: ["what is jwt", "how does jwt work", "auth vs authorization"],
    corpus: "jwt json web token authentication authorization access token refresh token httponly cookie security hashing bcrypt",
    summary: () =>
      `**Authentication** proves *who* you are; **authorization** checks *what* you can do. A **JWT** carries signed claims (never store secrets inside it, it's base64-encoded, not encrypted). Best practice: short-lived access tokens, \`HttpOnly; Secure; SameSite\` cookies, and server-side ownership checks on every protected route.`,
  },
  {
    id: "tech-faq-pwa",
    label: "PWA Fundamentals",
    entityGroup: "concept",
    keywords: ["pwa", "progressive", "service", "worker", "offline", "manifest", "installable"],
    phrases: ["what is a pwa", "progressive web app"],
    corpus: "progressive web app pwa manifest service worker offline caching installable voicekhata",
    summary: () =>
      `A **PWA (Progressive Web App)** is a web app that behaves like a native app using a **Web App Manifest** (installability/icons) and a **Service Worker** (caching/offline support). I used this approach for **VoiceKhata** so shopkeepers can launch it cleanly from mobile home screens.`,
  },
];

// Precompute IDF weights across the corpus once at module load
const docTokenSets = SLM_CORPUS.map((doc) => {
  const fullText = `${doc.label} ${doc.keywords.join(" ")} ${doc.phrases.join(" ")} ${doc.corpus}`;
  const tokens = tokenize(fullText);
  const tf = new Map<string, number>();
  for (const t of tokens) {
    const s = stem(t);
    tf.set(t, (tf.get(t) ?? 0) + 1);
    if (s !== t) tf.set(s, (tf.get(s) ?? 0) + 0.85);
  }
  return { id: doc.id, tf, len: Math.max(1, tokens.length) };
});

const avgDocLen =
  docTokenSets.reduce((acc, d) => acc + d.len, 0) / Math.max(1, docTokenSets.length);

const docFreq = new Map<string, number>();
for (const d of docTokenSets) {
  const seen = new Set(d.tf.keys());
  for (const k of seen) {
    docFreq.set(k, (docFreq.get(k) ?? 0) + 1);
  }
}

function getIdf(term: string): number {
  const df = docFreq.get(term) ?? 0;
  const N = SLM_CORPUS.length;
  return Math.log(1 + (N - df + 0.5) / (df + 0.5));
}

function scoreDoc(
  docIdx: number,
  doc: SLMDoc,
  normQuery: string,
  expandedQuery: Map<string, number>,
  lens: SLMLens
): number {
  const stats = docTokenSets[docIdx];
  const k1 = 1.4;
  const b = 0.65;
  let score = 0;

  // BM25-inspired weighted term matching
  for (const [qTerm, qWeight] of expandedQuery.entries()) {
    const rawTf = stats.tf.get(qTerm) ?? 0;
    if (rawTf <= 0) continue;
    const idf = getIdf(qTerm);
    const normTf =
      (rawTf * (k1 + 1)) / (rawTf + k1 * (1 - b + b * (stats.len / avgDocLen)));
    score += idf * normTf * qWeight;
  }

  // Exact keyword boost
  for (const kw of doc.keywords) {
    if (normQuery.includes(kw)) {
      score += kw.length >= 5 ? 1.7 : 0.95;
    }
  }

  // Phrase match boost
  for (const phrase of doc.phrases) {
    if (normQuery.includes(phrase)) {
      score += 4.2;
    }
  }

  // Exact entity title match boost
  const titleNorm = normalizeRaw(doc.shortTitle ?? doc.label);
  if (titleNorm && normQuery.includes(titleNorm)) {
    score += 4.0;
  }

  // Role/lens mild bias
  if (lens === "recruiter" && ["why-hire", "internships-overview", "education", "certificates", "hackverse-2026", "llmscope"].includes(doc.id)) {
    score += 0.45;
  } else if ((lens === "technical" || lens === "projects") && doc.entityGroup === "project") {
    score += 0.35;
  } else if (lens === "mentor" && ["learning-gaps", "verification-report"].includes(doc.id)) {
    score += 0.55;
  }

  return score;
}

function detectActiveDocFromHistory(history: SLMHistoryTurn[]): SLMDoc | null {
  for (let i = history.length - 1; i >= 0; i--) {
    const txt = normalizeRaw(history[i].text);
    const candidates = SLM_CORPUS.filter(
      (d) => d.entityGroup === "project" && d.id !== "projects-overview"
    ).concat(
      SLM_CORPUS.filter((d) => d.id === "bright-hub" || d.id === "inamigos")
    );
    for (const c of candidates) {
      const name = normalizeRaw(c.shortTitle ?? c.label);
      const idToken = c.id.replace(/-/g, " ");
      if (txt.includes(name) || txt.includes(idToken)) {
        return c;
      }
    }
  }
  return null;
}

function handleComparison(
  norm: string,
  privateMode: boolean
): SLMResponse | null {
  if (!/\b(compare|vs|versus|difference between|better)\b/.test(norm)) {
    return null;
  }
  const comparable = SLM_CORPUS.filter(
    (d) =>
      (!d.privateOnly || privateMode) &&
      (d.entityGroup === "project" || d.entityGroup === "experience") &&
      d.id !== "projects-overview" &&
      d.id !== "internships-overview"
  );
  const matched = comparable.filter((d) => {
    const name = normalizeRaw(d.shortTitle ?? d.label);
    const firstWord = name.split(" ")[0];
    return (
      norm.includes(name) ||
      norm.includes(d.id.replace(/-/g, " ")) ||
      (firstWord.length >= 4 && norm.includes(firstWord))
    );
  });

  if (matched.length < 2) return null;
  const [a, b] = matched;
  const lines = [
    `Here's a quick side-by-side comparison of **${a.shortTitle ?? a.label}** vs **${b.shortTitle ?? b.label}**:`,
    `- **Status:** ${a.status ?? "Verified"} vs ${b.status ?? "Verified"}`,
    a.problem && b.problem ? `- **Focus:** ${a.problem} | **vs** | ${b.problem}` : "",
    a.stack?.length && b.stack?.length
      ? `- **Stack:** \`${a.stack.slice(0, 4).join("`, `")}\` vs \`${b.stack.slice(0, 4).join("`, `")}\``
      : "",
    `- **Links:** ${[
      a.links?.live ? `[${a.shortTitle} Live](${a.links.live})` : a.links?.repo ? `[${a.shortTitle} Repo](${a.links.repo})` : "",
      b.links?.live ? `[${b.shortTitle} Live](${b.links.live})` : b.links?.repo ? `[${b.shortTitle} Repo](${b.links.repo})` : "",
    ]
      .filter(Boolean)
      .join(" · ") || "See portfolio details"}`,
  ].filter(Boolean);

  return {
    text: lines.join("\n"),
    intent: "comparison",
    confidence: 0.94,
    sources: [a.label, b.label],
    engineLabel: "SHUBH SLM",
  };
}

/**
 * Generates a complete, grounded, zero-cost response via SHUBH SLM.
 */
export function runShubhSLM(rawInput: string, options?: SLMOptions): SLMResponse {
  const lens: SLMLens = options?.lens ?? "overview";
  const privateMode = Boolean(options?.privateMode) || lens === "mentor";
  const history = options?.history ?? [];

  const norm = normalizeRaw(rawInput);
  if (!norm) {
    return {
      text: "Ask me anything about **Shubham's projects**, **internships**, **tech stack**, **education**, **certificates**, or live **Mumbai (IST) time**.",
      intent: "empty",
      confidence: 1,
      sources: [],
      engineLabel: "SHUBH SLM",
    };
  }

  const words = norm.split(" ").filter(Boolean);
  const collapsed = words.map(collapseStretched).join(" ");

  // 1. Live Mumbai IST clock & date (real-time local tool)
  const clockReply = formatMumbaiClock(norm);
  if (clockReply) {
    return {
      text: clockReply,
      intent: "live-clock",
      confidence: 1,
      sources: ["Mumbai IST Clock"],
      engineLabel: "SHUBH SLM",
    };
  }

  // 2. Greetings & natural small talk
  if (
    words.length <= 5 &&
    /^(h+i+|h+e+y+|h+e+l+o+|h+u+l+o+|y+o+|s+u+p+|w+a+s+s+u+p+|h+o+l+a+|n+a+m+a+s+t+e+|g+m+|good morning|good afternoon|good evening|greetings|heya|hiya)(\s+(there|shubh|shubham|bro|man|mate|buddy|ai|bot|slm|assistant))?$/.test(
      collapsed
    )
  ) {
    return {
      text: pickBySeed(
        [
          "Hey! I'm **SHUBH AI**, Shubham's virtual twin. Ask me anything about my projects, internships, tech stack, or whatever you're curious about.",
          "Hello! You're chatting with **SHUBH AI**. Want to explore **RailGrid India**, **VoiceKhata**, check my internships, or just chat?",
          "Hey there! I'm **SHUBH AI**. Go ahead and ask me about what I've built, my background, or anything else on your mind.",
        ],
        `${norm}-${Date.now() % 3}`
      ),
      intent: "greeting",
      confidence: 1,
      sources: [],
      engineLabel: "SHUBH SLM",
    };
  }

  if (
    words.length <= 6 &&
    /^(how are you|how r u|how are u|hows it going|how is it going|whats up|what is up|how do you do|all good|you good)(\s+(shubh|bro|man|today|doing))?$/.test(
      collapsed
    )
  ) {
    return {
      text: "Doing great, thanks for asking! What would you like to know about my work, experience, or background?",
      intent: "checkin",
      confidence: 1,
      sources: [],
      engineLabel: "SHUBH SLM",
    };
  }

  if (
    words.length <= 5 &&
    /^(thanks|thank you|thank u|thx|ty|tysm|appreciate it|much appreciated|cheers)(\s+(shubh|shubham|bro|man|so much|a lot))?$/.test(
      collapsed
    )
  ) {
    return {
      text: "Anytime! Let me know if you want to compare projects, check my stack, or explore anything else.",
      intent: "thanks",
      confidence: 1,
      sources: [],
      engineLabel: "SHUBH SLM",
    };
  }

  if (
    words.length <= 4 &&
    /^(bye|byee|goodbye|see ya|see you|cya|take care|gn|good night|later)(\s+(shubh|shubham|bro))?$/.test(
      collapsed
    )
  ) {
    return {
      text: "Catch you later! Thanks for checking out my portfolio.",
      intent: "goodbye",
      confidence: 1,
      sources: [],
      engineLabel: "SHUBH SLM",
    };
  }

  if (
    words.length <= 3 &&
    /^(ok|okay|kk|k|cool|nice|great|awesome|got it|alright|sure|sounds good|fine|perfect|wow|lol|haha|hehe|test|testing)$/.test(
      collapsed
    )
  ) {
    return {
      text: "Cool! Ask me anything else about my projects, stack, internships, or compare two repos.",
      intent: "ack",
      confidence: 1,
      sources: [],
      engineLabel: "SHUBH SLM",
    };
  }

  if (
    words.length <= 7 &&
    /^(who are you|who r u|what are you|whats your name|what is your name|introduce yourself|help|what can you do|commands)$/.test(
      collapsed
    )
  ) {
    return {
      text: "I'm **SHUBH AI**, the virtual version of **Shubham Yadav**. You can ask me about my **projects**, **internships**, **tech stack**, **education**, **certificates**, compare two projects, or just chat casually.",
      intent: "identity",
      confidence: 1,
      sources: ["SHUBH AI"],
      engineLabel: "SHUBH SLM",
    };
  }

  // 3. Explicit project/experience side-by-side comparison synthesizer
  const comparison = handleComparison(norm, privateMode);
  if (comparison) return comparison;

  // 4. Multi-turn follow-up resolution ("tell me more", "what stack?", "link?", "is it live?")
  if (
    history.length > 0 &&
    words.length <= 8 &&
    /\b(more|deeper|elaborate|continue|challenges?|tradeoffs?|trade-offs?|link|links|url|live|repo|github|stack|built with|it|that|this one)\b/.test(
      norm
    )
  ) {
    const activeDoc = detectActiveDocFromHistory(history);
    if (activeDoc) {
      if (/\b(link|links|url|live|repo|github)\b/.test(norm) && activeDoc.links) {
        const parts: string[] = [];
        if (activeDoc.links.live) parts.push(`[Live Demo](${activeDoc.links.live})`);
        if (activeDoc.links.repo) parts.push(`[GitHub Repo](${activeDoc.links.repo})`);
        return {
          text: `Here are the verified links for **${activeDoc.shortTitle ?? activeDoc.label}** (${activeDoc.status ?? "Verified"}): ${parts.join(" · ")}.`,
          intent: `followup-links:${activeDoc.id}`,
          confidence: 0.92,
          sources: [activeDoc.label],
          engineLabel: "SHUBH SLM",
        };
      }
      if (/\b(stack|tech|built with|languages)\b/.test(norm) && activeDoc.stack?.length) {
        return {
          text: `**${activeDoc.shortTitle ?? activeDoc.label}** uses \`${activeDoc.stack.join("`, `")}\`.`,
          intent: `followup-stack:${activeDoc.id}`,
          confidence: 0.92,
          sources: [activeDoc.label],
          engineLabel: "SHUBH SLM",
        };
      }
      if (activeDoc.deep) {
        return {
          text: activeDoc.deep({ lens, privateMode }),
          intent: `followup-deep:${activeDoc.id}`,
          confidence: 0.88,
          sources: [activeDoc.label],
          engineLabel: "SHUBH SLM",
        };
      }
    }
  }

  // 5. Honest check for live external stats & general open-ended tasks -> escalate cleanly to Cloud AI
  if (
    /\b(followers?|following|likes?|subscribers?|weather|news|stock price|cricket score)\b/.test(
      norm
    )
  ) {
    return {
      text: "I don't have live access to things like Instagram followers, weather, or breaking news from here. For updates, you can check [@shubham.yadav.28](https://instagram.com/shubham.yadav.28) directly, or ask me anything about my work and background.",
      intent: "live-external-unavailable",
      confidence: 0.9,
      sources: [],
      engineLabel: "SHUBH SLM",
    };
  }

  const mentionsPortfolioEntity =
    /\b(shubham|shubh|railgrid|rail grid|voicekhata|voice khata|brutalaudit|brutal audit|netalens|neta lens|advenza|negotiate|llmscope|bright hub|inamigos|sigce|bhandup|tembhipada)\b/.test(
      norm
    );
  if (
    !mentionsPortfolioEntity &&
    /\b(joke|jokes|poem|story|essay|recipe|song|lyrics|roast|riddle|meme|translate|quantum|physics|chemistry|biology|history of|movie|anime|game recommendation|write a |code a |script in |function in |python script|c\+\+ program|java program|solve |calculate |cover letter|email draft|draft an? )\b/.test(
      norm
    )
  ) {
    return {
      text: "",
      intent: "out-of-scope",
      confidence: 0.05,
      sources: [],
      engineLabel: "SHUBH SLM",
    };
  }

  // 6. Score entire indexed corpus via BM25 + synonym expansion + phrase boost
  const queryTokens = tokenize(norm);
  const expanded = expandTokens(queryTokens);

  const scored = SLM_CORPUS.map((doc, idx) => ({
    doc,
    score: doc.privateOnly && !privateMode ? -1 : scoreDoc(idx, doc, norm, expanded, lens),
  }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);

  const top = scored[0];
  const second = scored[1];

  const hasCompoundJoiner = /\b(and|plus|also|along with)\b|&|,/.test(norm);

  // Strong multi-intent synthesis: merge top 2 distinct concepts when both are strongly asked
  if (
    top &&
    second &&
    top.score >= 2.8 &&
    second.score >= (hasCompoundJoiner ? 2.1 : 2.8) &&
    second.score >= top.score * (hasCompoundJoiner ? 0.35 : 0.58) &&
    !(top.doc.id === "contact" && !/\b(contact|email|mail|phone|whatsapp|reach|hire|connect|linkedin|socials?)\b/.test(norm)) &&
    !(second.doc.id === "contact" && !/\b(contact|email|mail|phone|whatsapp|reach|hire|connect|linkedin|socials?)\b/.test(norm)) &&
    !(top.doc.entityGroup === "project" && second.doc.id === "projects-overview") &&
    !(top.doc.id === "projects-overview" && second.doc.entityGroup === "project") &&
    !(top.doc.entityGroup === "experience" && second.doc.id === "internships-overview") &&
    !(top.doc.id === "internships-overview" && second.doc.entityGroup === "experience") &&
    !(top.doc.id === "dob-age" && second.doc.id === "identity") &&
    !(top.doc.id === "identity" && second.doc.id === "dob-age") &&
    (queryTokens.length >= 2 || hasCompoundJoiner)
  ) {
    // Only merge if the second doc isn't a redundant subset (like schooling/education)
    if (!(top.doc.id === "education" && second.doc.id === "identity") && !(top.doc.id === "bright-hub" && second.doc.id === "certificates")) {
      const combined = `${top.doc.summary({ lens, privateMode })}\n\n${second.doc.summary({ lens, privateMode })}`;
      return {
        text: combined,
        intent: `multi:${top.doc.id}+${second.doc.id}`,
        confidence: Math.min(0.95, top.score / 10),
        sources: [top.doc.label, second.doc.label],
        engineLabel: "SHUBH SLM",
      };
    }
  }

  // Single confident answer from top corpus match (never leak contact unless asked)
  if (top && top.score >= 2.1) {
    if (
      top.doc.id === "contact" &&
      !/\b(contact|email|mail|phone|call|whatsapp|reach|hire|connect|linkedin|twitter|instagram|socials?|message)\b/.test(
        norm
      )
    ) {
      const nextBest = scored.find((s) => s.doc.id !== "contact" && s.score >= 1.8);
      if (nextBest) {
        return {
          text: nextBest.doc.summary({ lens, privateMode }),
          intent: nextBest.doc.id,
          confidence: Math.min(0.92, nextBest.score / 10),
          sources: [nextBest.doc.label],
          engineLabel: "SHUBH SLM",
        };
      }
    } else {
      return {
        text: top.doc.summary({ lens, privateMode }),
        intent: top.doc.id,
        confidence: Math.min(0.96, top.score / 10),
        sources: [top.doc.label],
        engineLabel: "SHUBH SLM",
      };
    }
  }

  // 7. Honest graceful fallback (never hallucinates or fakes knowledge)
  const hint =
    top && top.score >= 1.1
      ? ` If you meant **${top.doc.label}**, just ask directly and I'll share what I have.`
      : "";
  return {
    text: `I'm not completely sure about that one.${hint} You can ask me about my projects (**RailGrid India**, **VoiceKhata**, **BrutalAudit**, **NetaLens**), internships, tech stack, education, or compare two projects side by side.`,
    intent: "out-of-scope",
    confidence: top ? Math.min(0.35, top.score / 6) : 0.05,
    sources: [],
    engineLabel: "SHUBH SLM",
  };
}
