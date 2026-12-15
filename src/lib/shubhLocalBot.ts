/**
 * Shared zero-token instant bot & compact portfolio knowledge base for Shubh.
 * Runs identically in the browser, Express server, and Vercel serverless functions
 * so greetings, small talk, and common portfolio FAQs answer in <10ms using 0 LLM tokens.
 */

export const COMPACT_PORTFOLIO_SYSTEM_PROMPT = `You are **Shubh**, Shubham Yadav's concise portfolio assistant.
Rules:
- Reply directly in 2-4 crisp sentences or 3-5 short "- " bullets. Use **bold**, \`code\`, and [Label](URL). No raw HTML.
- Cite ONLY verified facts below. Never invent metrics, dates, or links. If unknown, direct visitors to shubhamyadavcodes@gmail.com or LinkedIn.

Profile: Shubham Yadav | Aspiring Full Stack & Mobile App Developer | Mumbai, India (IST).
Contact: shubhamyadavcodes@gmail.com | +91 8108748671 | GitHub: https://github.com/134shubhamyadav | LinkedIn: https://linkedin.com/in/shubham-yadav-dev | Instagram: https://instagram.com/shubham.yadav.28
Resume: Updated PDF resume is Coming Soon (can request via email).
Education: B.E. Computer Engineering, Smt. Indira Gandhi College of Engineering, University of Mumbai (CGPA ~7.26, Expected 2028); HSC Mulund Vidya Mandir Jr College (54.17%, 2024); SSC NES High School Bhandup (86.20%, 2022).
Experience:
- Android App Development Intern, Bright Hub Pvt. Ltd. (MSME, May 25 - Aug 24 2026, Remote): Built 4 native Android apps in Android Studio (Java, XML, Firebase, SQLite, Room, Material Design): Chat App, Food Delivery App, Expense Tracker, Offline Music Player. Cert ID: BHPL-2026-111337.
- Web Development Intern, InAmigos Foundation (Jul 1 - Jul 14 2026, Remote): Responsive web interfaces & modular front-end for community outreach.
Projects (all open to collaboration on github.com/134shubhamyadav):
1. RailGrid India [Live] (TypeScript, React, Express, Leaflet, Tailwind, OpenAPI 3.1): Indian Railways dataset, REST API v1, geospatial atlas & 2026 planner indexing 9,915 stations & 17,503 trains (19/19 checks passed). Live: https://railgridindia.vercel.app | Repo: https://github.com/134shubhamyadav/railgrid-india
2. VoiceKhata [Live] (Next.js, Node.js, Express, MongoDB, Gemini API, PWA): Multilingual AI voice merchant ledger in Hindi, Marathi, English for credit, payments, reminders & risk scoring. Live: https://voicekhata.vercel.app/ | Repo: https://github.com/134shubhamyadav/VoiceKhata
3. BrutalAudit [Developing] (Next.js, Supabase PostgreSQL, Firebase, Groq SDK, Stripe, Chart.js, Shiki): Technical due-diligence OS combining static analysis & multi-agent AI personas (Security, DevOps, Architecture) to detect CVEs, secrets, SQLi, bloat & N+1 queries. Repo: https://github.com/134shubhamyadav/BrutalAudit
4. NetaLens [Developing] (TypeScript, React): Non-partisan Indian civic & representative registry across 28 States & 8 UTs (Form 26 affidavits, ULB directories, Zero-Fabrication Standard). Repo: https://github.com/134shubhamyadav/NetaLens
5. Advenza [Open Source] (JS, React, Node.js, OSRM, Multi-Agent AI): Autonomous multi-agent travel planner with multi-modal transit, OSRM road routing & zero-drift budgeting. Repo: https://github.com/134shubhamyadav/Advenza
6. NegotiAte [Open Source] (React, Vite, Tailwind, Vitest): Commute carbon emissions & hybrid-work ESG dashboard + proposal generator. Repo: https://github.com/134shubhamyadav/NegotiAte
Stack: Frontend (HTML5, CSS3, JS, TS, React, Next.js, Tailwind, Bootstrap, Vite) | Backend (Node.js, Express, REST, OpenAPI 3.1, Stripe) | Mobile (Android Studio, Java, XML, Material Design, React Native, Flutter, FCM) | DB (MongoDB, Supabase, Firebase, SQLite, Room) | AI/Data (Gemini API, Groq SDK, Leaflet, OSRM, Chart.js, ECharts, Vitest) | Languages (TypeScript, JavaScript, Java, Python).
Certs: Bright Hub Android Internship, InAmigos Web Internship, AWS Compute Services Overview, AWS Cloud Practitioner Essentials, AWS Intro to Generative AI.
Availability: Open to SWE internships, freelance web/mobile builds, open-source collaboration & hackathons.`;

export const CHAT_MODE_HINTS: Record<string, string> = {
  overview: "Tone: direct, warm, concise.",
  recruiter:
    "Lens: Recruiter brief — emphasize impact, internships, CGPA 7.26 (2028), AWS certs & availability.",
  technical:
    "Lens: Deep engineering — emphasize architecture, APIs, schemas, validation & trade-offs.",
  client:
    "Lens: Client scoping — emphasize full-stack/mobile/AI delivery, live links & direct contact.",
};

const GREETING_REPLIES = [
  "Hey! I'm **Shubh**, Shubham Yadav's portfolio assistant. Ask me about his projects, tech stack, internships, or how to get in touch.",
  "Hello! I'm **Shubh**. Want a quick tour of Shubham's projects like **RailGrid India** and **VoiceKhata**, his skills, or hiring availability?",
  "Hey there! I'm **Shubh**, here to help you explore Shubham's work. What would you like to know—projects, internships, or contact details?",
];

function pickDeterministicGreeting(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return GREETING_REPLIES[hash % GREETING_REPLIES.length];
}

function normalizePrompt(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9\s+@.-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function collapseStretchedLetters(word: string): string {
  return word.replace(/(.)\1{2,}/g, "$1$1");
}

function isComplexReasoningPrompt(norm: string): boolean {
  if (norm.length > 115) return true;
  return /\b(compare|versus|vs|difference|architect|design|write|draft|cover letter|pitch|evaluate|fit for|why should|how would|recommend|suggest|build me|code|implement|debug|explain how|strategy|roadmap)\b/.test(
    norm
  );
}

/**
 * Returns an instant, zero-token response for greetings, small talk, and direct
 * portfolio FAQs. Returns `null` for nuanced/open-ended questions so the LLM handles them.
 */
export function matchLocalShubhReply(rawInput: string): string | null {
  const norm = normalizePrompt(rawInput);
  if (!norm) return null;

  const words = norm.split(" ").filter(Boolean);
  const wordCount = words.length;
  const collapsed = words.map(collapseStretchedLetters).join(" ");

  // 1. Pure greetings (instant, 0 tokens)
  if (
    wordCount <= 5 &&
    /^(h+i+|h+e+y+|h+e+l+o+|h+u+l+o+|y+o+|s+u+p+|w+a+s+s+u+p+|h+o+l+a+|n+a+m+a+s+t+e+|g+m+|g+o+o+d morning|g+o+o+d afternoon|g+o+o+d evening|greetings|heya|hiya)(\s+(there|shubh|shubham|bro|man|mate|buddy|ai|bot|assistant))?$/.test(
      collapsed
    )
  ) {
    return pickDeterministicGreeting(`${norm}-${Date.now() % 3}`);
  }

  // 2. Casual check-ins ("how are you", "what's up")
  if (
    wordCount <= 6 &&
    /^(how are you|how r u|how are u|hows it going|how is it going|whats up|what is up|how do you do|all good|you good)(\s+(shubh|bro|man|today|doing))?$/.test(
      collapsed
    )
  ) {
    return "Doing great, thanks for asking! I'm **Shubh**—ready to walk you through Shubham's projects, engineering stack, internships, or contact details. What are you curious about?";
  }

  // 3. Thanks & acknowledgements
  if (
    wordCount <= 5 &&
    /^(thanks|thank you|thank u|thx|ty|tysm|appreciate it|much appreciated|cheers)(\s+(shubh|shubham|bro|man|so much|a lot))?$/.test(
      collapsed
    )
  ) {
    return "You're welcome! Let me know if you'd like to dive into any project or reach out to Shubham directly.";
  }

  if (
    wordCount <= 3 &&
    /^(ok|okay|kk|k|cool|nice|great|awesome|got it|alright|sure|sounds good|fine|perfect|wow|lol|haha|hehe|hmm+|test|testing)$/.test(
      collapsed
    )
  ) {
    return "Got it! Ask me anything about Shubham's projects (like **RailGrid India** or **VoiceKhata**), skills, internships, or contact info whenever you're ready.";
  }

  // 4. Goodbyes
  if (
    wordCount <= 4 &&
    /^(bye|byee|goodbye|see ya|see you|cya|take care|gn|good night|later)(\s+(shubh|shubham|bro))?$/.test(
      collapsed
    )
  ) {
    return "Catch you later! If you ever want to collaborate or chat with Shubham directly, reach him at shubhamyadavcodes@gmail.com or on [LinkedIn](https://linkedin.com/in/shubham-yadav-dev).";
  }

  // 5. Bot identity & help
  if (
    wordCount <= 7 &&
    /^(who are you|who r u|what are you|whats your name|what is your name|introduce yourself|help|what can you do|commands)$/.test(
      collapsed
    )
  ) {
    return "I'm **Shubh**, Shubham Yadav's portfolio assistant. You can ask me about his **projects**, **tech stack**, **Android & web internships**, **AWS certifications**, **education**, or how to **contact/collaborate** with him.";
  }

  // Defer nuanced / open-ended / analytical questions to Groq / Gemini LLM
  if (isComplexReasoningPrompt(norm)) {
    return null;
  }

  // 6. Specific project lookups (only when a single project is named cleanly)
  const mentionedProjects = [
    { key: "railgrid", re: /\brail\s*grid\b/ },
    { key: "voicekhata", re: /\bvoice\s*khata\b/ },
    { key: "brutalaudit", re: /\bbrutal\s*audit\b/ },
    { key: "netalens", re: /\bneta\s*lens\b/ },
    { key: "advenza", re: /\badvenza\b/ },
    { key: "negotiate", re: /\bnegotiate\b/ },
  ].filter((p) => p.re.test(norm));

  if (mentionedProjects.length === 1) {
    switch (mentionedProjects[0].key) {
      case "railgrid":
        return `**RailGrid India** is Shubham's live open-source Indian Railways dataset platform, versioned REST API v1, geospatial station atlas, and 2026 timetable journey planner.
- Indexes **9,915 stations** and **17,503 train records** with 19/19 internal data quality checks passed
- Built with \`TypeScript\`, \`React\`, \`Express.js\`, \`Leaflet\`, \`Tailwind CSS\`, and \`OpenAPI 3.1\`
- Links: [Live App](https://railgridindia.vercel.app) · [GitHub Repo](https://github.com/134shubhamyadav/railgrid-india)`;

      case "voicekhata":
        return `**VoiceKhata** is a live multilingual AI voice-first digital merchant ledger (Khata) supporting natural commands in Hindi, Marathi, and English.
- Automates customer credit entries, payment tracking, reminders, and risk scoring over REST APIs
- Built with \`Next.js\`, \`Node.js\`, \`Express.js\`, \`MongoDB\`, \`Gemini API\`, and \`PWA\`
- Links: [Live App](https://voicekhata.vercel.app/) · [GitHub Repo](https://github.com/134shubhamyadav/VoiceKhata)`;

      case "brutalaudit":
        return `**BrutalAudit** *(In Development)* is a technical due-diligence OS combining static analysis with multi-agent AI personas (Security, DevOps, Architecture).
- Flags CVEs, exposed secrets, SQL injection vectors, circular dependencies, bundle bloat, and N+1 queries
- Built with \`Next.js\`, \`Supabase PostgreSQL\`, \`Firebase\`, \`Groq SDK\`, \`Stripe\`, \`Chart.js\`, and \`Shiki\`
- Open to collaborators: [GitHub Repo](https://github.com/134shubhamyadav/BrutalAudit)`;

      case "netalens":
        return `**NetaLens** *(In Development)* is an independent, non-partisan Indian civic & public-representative registry covering all 28 States and 8 Union Territories.
- Organizes electoral rosters, Form 26 affidavit summaries, Urban Local Body (ULB) directories, and source citations under a strict Zero-Fabrication Standard
- Built with \`TypeScript\` and \`React\` · [GitHub Repo](https://github.com/134shubhamyadav/NetaLens)`;

      case "advenza":
        return `**Advenza** is an autonomous multi-agent AI travel intelligence platform unifying multi-modal transit planning with real road-network routing.
- Combines \`OSRM Roads\` pathing with deterministic zero-drift trip budgeting
- Built with \`JavaScript\`, \`React\`, \`Node.js\`, \`OSRM\`, and multi-agent workflows · [GitHub Repo](https://github.com/134shubhamyadav/Advenza)`;

      case "negotiate":
        return `**NegotiAte** is an open-source sustainability & ESG frontend platform that calculates commute carbon emissions and hybrid-work workplace savings.
- Features interactive ESG dashboards, hybrid-work proposal generation, and \`Vitest\` unit coverage
- Built with \`React\`, \`Vite\`, \`Tailwind CSS\`, and \`Vitest\` · [GitHub Repo](https://github.com/134shubhamyadav/NegotiAte)`;
    }
  }

  // 7. Resume / CV (Coming Soon)
  if (/\b(resume|cv|curriculum vitae|download pdf)\b/.test(norm)) {
    return "Shubham's updated PDF **Resume is Coming Soon**—he's polishing the latest edition right now. In the meantime, you can request a copy directly at shubhamyadavcodes@gmail.com or check his [LinkedIn](https://linkedin.com/in/shubham-yadav-dev).";
  }

  // 8. Who is Shubham / About
  if (
    /^(who is shubham|about shubham|tell me about shubham|introduce shubham|shubham yadav|about him|who is he)$/.test(
      norm
    ) ||
    (/\b(who is|about|intro)\b/.test(norm) && /\b(shubham|him|owner|developer)\b/.test(norm))
  ) {
    return "**Shubham Yadav** is a Computer Engineering student (University of Mumbai, 2028) and aspiring **Full Stack & Mobile App Developer** based in Mumbai, India. He builds production web, native Android, and AI-powered applications—including **RailGrid India**, **VoiceKhata**, and **BrutalAudit**—and has completed internships in both Android and Web Development.";
  }

  // 9. Projects overview
  if (
    /\b(projects?|built|portfolio|works?|repos?|repositories)\b/.test(norm) &&
    !/\b(experience|internship|skill|stack|contact|education)\b/.test(norm)
  ) {
    return `Here are Shubham's 6 featured projects (all open to collaboration on [GitHub](https://github.com/134shubhamyadav)):
- **RailGrid India** *(Live)* — Indian Railways dataset, REST API v1 & geospatial atlas (9,915 stations, 17,503 trains)
- **VoiceKhata** *(Live)* — Multilingual AI voice merchant ledger in Hindi, Marathi & English
- **BrutalAudit** *(Developing)* — Multi-agent AI code auditing & technical due-diligence OS
- **NetaLens** *(Developing)* — Non-partisan Indian civic & representative registry (28 States, 8 UTs)
- **Advenza** *(Open Source)* — Multi-agent AI travel planner with OSRM road routing
- **NegotiAte** *(Open Source)* — Commute carbon emissions & hybrid-work ESG platform`;
  }

  // 10. Android / Experience / Internships
  if (
    /\b(experience|internships?|intern|work history|bright hub|inamigos|android)\b/.test(
      norm
    )
  ) {
    return `Shubham has completed two verified engineering internships:
- **Android App Development Intern — Bright Hub Pvt. Ltd.** *(May 25 – Aug 24, 2026 · Remote)*: Built 4 native Android apps in \`Android Studio\` (\`Java\`, \`XML\`, \`Firebase\`, \`SQLite\`, \`Room\`, \`Material Design\`)—a Chat App, Food Delivery App, Expense Tracker, and Offline Music Player (Cert ID: \`BHPL-2026-111337\`).
- **Web Development Intern — InAmigos Foundation** *(Jul 1 – Jul 14, 2026 · Remote)*: Built responsive web interfaces and modular front-end components for community outreach.`;
  }

  // 11. Tech stack / Skills
  if (/\b(tech stack|stack|skills?|technologies|languages?|frameworks?|tools?)\b/.test(norm)) {
    return `Shubham's core technical stack spans full-stack web, mobile, and AI:
- **Frontend:** \`TypeScript\`, \`JavaScript\`, \`React.js\`, \`Next.js\`, \`Tailwind CSS\`, \`Vite\`, \`HTML5/CSS3\`
- **Backend & APIs:** \`Node.js\`, \`Express.js\`, \`REST APIs\`, \`OpenAPI 3.1\`, \`Stripe\`
- **Mobile:** \`Android Studio\`, \`Java\`, \`XML\`, \`Material Design\`, \`React Native\`, \`Flutter\`
- **Databases & AI:** \`MongoDB\`, \`Supabase (PostgreSQL)\`, \`Firebase\`, \`SQLite/Room\`, \`Gemini API\`, \`Groq SDK\`, \`Python\``;
  }

  // 12. Education / College / CGPA
  if (/\b(education|college|university|cgpa|gpa|degree|study|studying|graduation|school)\b/.test(norm)) {
    return `Shubham's academic background:
- **B.E. in Computer Engineering** — Smt. Indira Gandhi College of Engineering, University of Mumbai *(CGPA ≈ 7.26 · Expected 2028)*
- **HSC (Class XII)** — Mulund Vidya Mandir Junior College *(54.17% · 2024)*
- **SSC (Class X)** — NES High School, Bhandup *(86.20% · 2022)*`;
  }

  // 13. Certificates / AWS
  if (/\b(certificat|certs|aws|credentials)\b/.test(norm)) {
    return `Shubham holds 5 verified certificates:
- **Android App Development Internship** — Bright Hub Pvt. Ltd. *(ID: \`BHPL-2026-111337\`)*
- **Web Development Internship** — InAmigos Foundation *(Jul 2026)*
- **AWS Compute Services Overview** — AWS Training & Certification *(Jun 2026)*
- **AWS Cloud Practitioner Essentials** — AWS Training & Certification *(Jun 2026)*
- **Introduction to Generative AI - Art of the Possible** — AWS Training & Certification *(Jun 2026)*`;
  }

  // 14. Contact / Socials / Hiring / Location
  if (
    /\b(contact|email|mail|phone|number|call|reach|hire|hiring|freelance|collaborat|available|availability|github|linkedin|instagram|social|location|where)\b/.test(
      norm
    )
  ) {
    return `Shubham is based in **Mumbai, India (IST)** and is open to SWE internships, freelance web/mobile builds, open-source collaborations, and hackathons.
- **Email:** shubhamyadavcodes@gmail.com
- **Phone:** +91 8108748671
- **Socials:** [LinkedIn](https://linkedin.com/in/shubham-yadav-dev) · [GitHub](https://github.com/134shubhamyadav) · [Instagram](https://instagram.com/shubham.yadav.28)`;
  }

  // 15. Quote / Philosophy
  if (/\b(quote|philosophy|motto|mindset)\b/.test(norm)) {
    return `Shubham's personal note: *"I may not have all the answers today, but I refuse to stop asking questions, exploring possibilities, and building things that once existed only in my imagination."*`;
  }

  return null;
}

/**
 * Friendly fallback used only if no cloud AI backend is reachable.
 */
export function getOfflineFallbackReply(rawInput: string): string {
  const local = matchLocalShubhReply(rawInput);
  if (local) return local;
  return "I can instantly answer questions about Shubham's **projects** (RailGrid India, VoiceKhata, BrutalAudit, NetaLens, Advenza, NegotiAte), **tech stack**, **internships**, **education**, **AWS certificates**, and **contact details**. For deeper custom questions, feel free to email Shubham directly at shubhamyadavcodes@gmail.com.";
}
