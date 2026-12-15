/**
 * Shared zero-token instant bot & compact portfolio knowledge base for Shubh.
 * Runs identically in the browser, Express server, and Vercel serverless functions
 * so greetings, small talk, and common portfolio FAQs answer in <10ms using 0 LLM tokens.
 */

import {
  PUBLIC_PORTFOLIO_SYSTEM_PROMPT,
  SHUBH_AI_SYSTEM_PROMPT,
} from "./shubhKnowledgeBase";

export const COMPACT_PORTFOLIO_SYSTEM_PROMPT = PUBLIC_PORTFOLIO_SYSTEM_PROMPT;
export const PRIVATE_MENTOR_SYSTEM_PROMPT = SHUBH_AI_SYSTEM_PROMPT;
export { PUBLIC_PORTFOLIO_SYSTEM_PROMPT };

export const CHAT_MODE_HINTS: Record<string, string> = {
  overview: "Tone: direct, honest, practical, concise.",
  recruiter:
    "Lens: Recruiter brief. Emphasize verified impact, internships, Observability Hackathon Top 50 finalist (not winner), CGPA 7.26 (2028), AWS course certs & availability. Never exaggerate or call him an expert.",
  technical:
    "Lens: Deep engineering. Emphasize architecture, APIs, schemas, validation, and honest trade-offs.",
  client:
    "Lens: Client scoping. Emphasize full-stack/mobile/AI delivery, live links & direct contact.",
  mentor:
    "Lens: Personal Mentor for Shubh. Be direct, honest, and practical. Challenge weak assumptions, explain from fundamentals, test understanding, and push for independent implementation across his learning gaps.",
};

const GREETING_REPLIES = [
  "Hey! I'm **Shubh**, Shubham Yadav's portfolio assistant. Ask me about his projects, tech stack, internships, or how to get in touch.",
  "Hello! I'm **Shubh**. Want a quick tour of Shubham's projects like **RailGrid India** and **VoiceKhata**, his skills, or hiring availability?",
  "Hey there! I'm **Shubh**, here to help you explore Shubham's work. What would you like to know: projects, internships, or contact details?",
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
export function matchLocalShubhReply(
  rawInput: string,
  options?: { privateMode?: boolean }
): string | null {
  const privateMode = Boolean(options?.privateMode);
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
    return "Doing great, thanks for asking! I'm **Shubh**, ready to walk you through Shubham's projects, engineering stack, internships, or contact details. What are you curious about?";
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
    return "I'm **Shubh**, Shubham Yadav's portfolio assistant. You can ask me about his **projects**, **tech stack**, **Android & web internships**, **hackathon achievements**, **AWS certifications**, **education**, or how to **contact** him.";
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
        return `**RailGrid India** is Shubham's live open-source Indian Railways dataset platform, versioned REST API v1, geospatial station atlas, and journey planner.
- December 2026 snapshot: **9,915 stations**, **17,503 train records**, and **9,742 geocoded stations**
- Built with \`TypeScript\`, \`React\`, \`Express.js\`, \`Leaflet\`, \`Tailwind CSS\`, and \`OpenAPI 3.1\`
- Links: [Live App](https://railgridindia.vercel.app) · [GitHub Repo](https://github.com/134shubhamyadav/railgrid-india)`;

      case "voicekhata":
        return `**VoiceKhata** is a live multilingual AI voice-first digital merchant ledger (Khata) supporting Hindi, Marathi, and English voice entry.
- Handles customer credit and payment tracking with Gemini integration over REST APIs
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
        return `**Advenza** is an AI-powered travel decision engine for travel discovery and decision-making, unifying multi-modal transit planning with road-network routing.
- Combines \`OSRM Roads\` pathing with multi-agent planning workflows
- Built with \`JavaScript\`, \`React\`, \`Node.js\`, and \`OSRM\` · [GitHub Repo](https://github.com/134shubhamyadav/Advenza)`;

      case "negotiate":
        return `**NegotiAte** is an open-source sustainability & ESG frontend platform that calculates commute carbon emissions and hybrid-work workplace savings.
- Features interactive ESG dashboards, hybrid-work proposal generation, and \`Vitest\` unit coverage
- Built with \`React\`, \`Vite\`, \`Tailwind CSS\`, and \`Vitest\` · [GitHub Repo](https://github.com/134shubhamyadav/NegotiAte)`;
    }
  }

  // 7. Resume / CV
  if (/\b(resume|cv|curriculum vitae|download pdf)\b/.test(norm)) {
    return "You can view and **download Shubham's official PDF resume** right from the **Resume** button in the hero or contact section. Need anything specific for a role? Reach him directly at shubhamyadavcodes@gmail.com or on [LinkedIn](https://linkedin.com/in/shubham-yadav-dev).";
  }

  // 8. Who is Shubham / About
  if (
    /^(who is shubham|about shubham|tell me about shubham|introduce shubham|shubham yadav|about him|who is he)$/.test(
      norm
    ) ||
    (/\b(who is|about|intro)\b/.test(norm) && /\b(shubham|shubh|him|owner|developer)\b/.test(norm))
  ) {
    return "**Shubham Harikesh Yadav (Shubh)** is a third-year B.E. Computer Engineering student (Semester VI, CGPA 7.26, expected 2028) at Smt. Indira Gandhi College of Engineering (SIGCE), University of Mumbai, based in Mumbai, Maharashtra. He speaks Hindi, English, and Marathi, has completed remote Android and web internships, and builds full-stack, geospatial, and AI applications including **RailGrid India**, **VoiceKhata**, and **Advenza**.";
  }

  // 8b. Learning gaps / Mentor / Weaknesses / Fundamentals
  if (/\b(learning gap|gaps?|weakness|improve|study plan|fundamentals|independent|mentor)\b/.test(norm)) {
    if (!privateMode) {
      return "Shubham is actively deepening his engineering depth across full-stack TypeScript, React architecture, Node.js/Express backend design, SQL data modeling, and system design alongside building practical systems like **RailGrid India** and **VoiceKhata**.";
    }
    return `Shubh's honest active learning focus (separating AI-assisted project building from independent mastery):
- **Core Frontend & Language:** Independent React architecture, JavaScript & TypeScript fundamentals
- **Backend & Data:** Node.js/Express middleware, REST API design, SQL queries & schema modeling, Authentication & JWT
- **Engineering Craft:** Systematic debugging, line-by-line code comprehension, and software architecture/system design
- **Next action:** Pick one topic above and ask me to quiz you or assign a scratch-built exercise without boilerplate.`;
  }

  // 8c. Knowledge Base / Verification Report / Discrepancies / Memory Strategy
  if (/\b(knowledge base|verification report|discrepanc|conflicting|memory strategy|kb)\b/.test(norm)) {
    if (!privateMode) {
      return "I'm grounded in Shubham's verified resume, GitHub repositories, live projects, internships, and certificates. Ask me about any project, internship, tech stack, or download his official resume PDF.";
    }
    return `You can inspect or download the full **SHUBH AI Knowledge Base** (Profile, 12-section JSON DB, System Prompt, Verification Report, and Memory Strategy) via the **KB** icon in this chat header.
- **Flagged discrepancies:** Bright Hub certificate date (\`26/08/2026\` on certificate vs \`4 Sep 2026\` on resume) and AWS Compute date (\`12 Jun 2026\` on resume vs \`18 Jun 2026\` on portfolio).
- **Privacy boundary:** General location is Mumbai, Maharashtra; DOB and residential street address are never exposed in ordinary replies.`;
  }

  // 8d. Career direction / Goals
  if (/\b(career|goals?|direction|ambition|path|job role)\b/.test(norm)) {
    if (!privateMode) {
      return "Shubham is focused on **Software Engineering, Full-Stack, Frontend, and Applied AI** roles where he can ship practical web, mobile, and data-driven products. He is currently open to engineering internships and collaborative product builds.";
    }
    return `Shubh's stated interests span **software engineering, full-stack & frontend development, AI-powered products, open-source tooling, and geospatial/data applications** *(preferred companies & salary expectations: NOT PROVIDED)*.
- **Inferred best-fit tracks:** Full-Stack Product Engineer, Frontend/Design Systems Engineer, or Applied AI Product Engineer.
- **Priority gap to close:** Build non-trivial React + Express + SQL + JWT modules independently from scratch to match project ambition with interview-ready fundamentals.`;
  }

  // 9. Projects overview
  if (
    /\b(projects?|built|portfolio|works?|repos?|repositories)\b/.test(norm) &&
    !/\b(experience|internship|skill|stack|contact|education)\b/.test(norm)
  ) {
    return `Here are Shubh's verified projects (clearly separated by status, all on [GitHub](https://github.com/134shubhamyadav)):
- **RailGrid India** *(Live / Open Source)*: Indian Railways dataset, REST API v1 & Leaflet atlas (9,915 stations, 17,503 trains, 9,742 geocoded)
- **VoiceKhata** *(Live / Open Source)*: Multilingual AI voice merchant ledger in Hindi, Marathi & English
- **Advenza** *(Open Source)*: AI-powered travel decision engine with OSRM road routing
- **BrutalAudit** *(In Development)*: Multi-agent AI code auditing & technical due-diligence OS
- **NetaLens** *(In Development)*: Zero-fabrication Indian civic & representative registry (28 States, 8 UTs)
- **NegotiAte** *(Open Source)*: Commute carbon emissions & hybrid-work ESG dashboard + Vitest
- **LLMScope** *(Hackathon Finalist)*: Observability Hackathon 2026 Top 50 finalist entry with Team Git Pushkar`;
  }

  // 10. Android / Experience / Internships
  if (
    /\b(experience|internships?|intern|work history|bright hub|inamigos|android)\b/.test(
      norm
    )
  ) {
    return privateMode
      ? `Shubh has completed two remote internships:
- **Bright Hub Private Limited, Android App Development Intern** *(25 May 2026 - 24 Aug 2026 · Remote)*: Built 4 native Java Android apps (Firebase Auth chat app, Cloud Firestore + Razorpay food delivery app, SQLite + MPAndroidChart expense tracker, MediaPlayer + SQLite music player). Cert ID: \`BHPL-2026-111337\` *(note: cert date shows 26 Aug 2026 on scan vs 4 Sep 2026 on resume)*.
- **InAmigos Foundation, Web Development Intern** *(1 Jul 2026 - 14 Jul 2026 · Remote)*: Built responsive HTML, CSS, and JavaScript web interfaces *(cert issued 21 Jul 2026)*.`
      : `Shubham has completed two remote engineering internships:
- **Bright Hub Private Limited, Android App Development Intern** *(25 May 2026 - 24 Aug 2026 · Remote)*: Built 4 native Java Android apps (Firebase Auth real-time chat app, Cloud Firestore + Razorpay food delivery app, SQLite + MPAndroidChart expense tracker, and MediaPlayer + SQLite music player). Cert ID: \`BHPL-2026-111337\`.
- **InAmigos Foundation, Web Development Intern** *(1 Jul 2026 - 14 Jul 2026 · Remote)*: Built responsive HTML, CSS, and JavaScript web interfaces.`;
  }

  // 11. Leadership & Hackathon Achievements
  if (/\b(hackathon|leadership|achievement|award|club|techfest|grafana|llmscope|finalist|ecell|e-cell|nec|kalasangam)\b/.test(norm)) {
    return `Shubham's verified leadership and hackathon record:
- **Observability Hackathon 2026 (Top 50 Finalist · 19 Dec 2026):** Selected among Top 50 finalists out of 200+ entries with Team **Git Pushkar** for **LLMScope**, organized by Grafana & Friends Mumbai.
- **Leadership & Campus Roles:** Secretary, Coding Club (SIGCE); Campus Ambassador, Techfest IIT Bombay; Deputy Class Representative; former Media Secretary, Kalasangam Club; E-Cell SIGCE & National Entrepreneurship Challenge (NEC) involvement.`;
  }

  // 12. Tech stack / Skills
  if (/\b(tech stack|stack|skills?|technologies|languages?|frameworks?|tools?)\b/.test(norm)) {
    if (!privateMode) {
      return `Shubham's technical stack across shipped projects and internships:
- **Programming:** \`Java\`, \`JavaScript\`, \`TypeScript\`, \`SQL\`, \`Python\`
- **Frontend:** \`React.js\`, \`Next.js\`, \`HTML5\`, \`CSS3\`, \`Tailwind CSS\`, \`Vite\`
- **Backend & DBs:** \`Node.js\`, \`Express.js\`, \`REST APIs\`, \`MongoDB\`, \`Firebase\`, \`Cloud Firestore\`, \`SQLite\`, \`Supabase\`
- **Mobile, AI & Tools:** \`Android Studio\`, \`Gemini API\`, \`Groq SDK\`, \`Leaflet\`, \`Git\`, \`GitHub\`, \`Vercel\` · Spoken: Hindi, English, Marathi`;
    }
    return `Shubh's technical profile (separated by verified depth, never inflated):
- **Demonstrated in projects/internships:** \`Java\`, \`JavaScript\`, \`TypeScript\`, \`SQL\`, \`Python\`, \`React.js\`, \`Next.js\`, \`Tailwind CSS\`, \`Node.js\`, \`Express.js\`, \`REST APIs\`, \`MongoDB\`, \`Firebase\`, \`Cloud Firestore\`, \`SQLite\`, \`Supabase\`, \`Leaflet\`, \`Gemini API\`, \`Groq SDK\`, \`Android Studio\`, \`Git\`, \`Vercel\`
- **Familiar / Actively Strengthening Independently:** Independent React architecture, TS/JS fundamentals, SQL query design, JWT auth, debugging, system design, \`Angular\`, \`Docker\`, \`Flutter\`, \`React Native\`, AWS core services
- **Spoken Languages:** Hindi, English, Marathi`;
  }

  // 13. Education / College / CGPA
  if (/\b(education|college|university|cgpa|gpa|degree|study|studying|graduation|school|semester|sigce)\b/.test(norm)) {
    return `Shubham's verified academic background:
- **B.E. in Computer Engineering (Third Year · Semester VI):** Smt. Indira Gandhi College of Engineering (SIGCE), University of Mumbai *(CGPA 7.26 · Expected Graduation 2028)*
- **HSC (Class XII):** Mulund Vidya Mandir Junior College *(54.17% · 2024)*
- **SSC (Class X):** NES High School, Bhandup *(86.20% · 2022)*`;
  }

  // 14. Certificates / AWS
  if (/\b(certificat|certs|aws|credentials)\b/.test(norm)) {
    return privateMode
      ? `Shubh holds 5 verified certificates (2 internships + 3 AWS training courses):
- **Android App Development Internship** (Bright Hub Private Limited · ID \`BHPL-2026-111337\` · 4 Sep 2026 resume / 26 Aug 2026 cert)
- **Web Development Internship** (InAmigos Foundation · 21 Jul 2026)
- **AWS Compute Services Overview** (AWS Training & Certification · 12 Jun 2026 resume / 18 Jun 2026 portfolio)
- **AWS Cloud Practitioner Essentials** (AWS Training & Certification · 12 Jun 2026)
- **Introduction to Generative AI: Art of the Possible** (AWS Training & Certification · 12 Jun 2026)`
      : `Shubham holds 5 verified certificates:
- **Android App Development Internship** (Bright Hub Private Limited · ID \`BHPL-2026-111337\`)
- **Web Development Internship** (InAmigos Foundation · Jul 2026)
- **AWS Compute Services Overview** (AWS Training & Certification · Jun 2026)
- **AWS Cloud Practitioner Essentials** (AWS Training & Certification · Jun 2026)
- **Introduction to Generative AI: Art of the Possible** (AWS Training & Certification · Jun 2026)`;
  }

  // 15. Contact / Socials / Hiring / Location
  if (
    /\b(contact|email|mail|phone|number|call|reach|hire|hiring|freelance|collaborat|available|availability|github|linkedin|twitter|instagram|social|location|where)\b/.test(
      norm
    )
  ) {
    return `Shubh is based in **Mumbai, Maharashtra, India (IST)** and is open to software engineering internships, practical web/mobile builds, and open-source collaboration.
- **Email:** shubhamyadavcodes@gmail.com
- **Phone:** +91 8108748671
- **Links:** [Portfolio](https://shubhamio.vercel.app) · [GitHub](https://github.com/134shubhamyadav) · [LinkedIn](https://linkedin.com/in/shubham-yadav-dev) · [X](https://x.com/shubhamyadavdev)`;
  }

  // 16. Quote / Philosophy
  if (/\b(quote|philosophy|motto|mindset)\b/.test(norm)) {
    return `Shubh's personal note: *"I may not have all the answers today, but I refuse to stop asking questions, exploring possibilities, and building things that once existed only in my imagination."*`;
  }

  return null;
}

/**
 * Friendly fallback used only if no cloud AI backend is reachable.
 */
export function getOfflineFallbackReply(rawInput: string): string {
  const local = matchLocalShubhReply(rawInput);
  if (local) return local;
  return "I can instantly answer questions about Shubham's **projects** (RailGrid India, VoiceKhata, BrutalAudit, NetaLens, Advenza, NegotiAte), **tech stack**, **internships**, **hackathon achievements**, **education**, **AWS certificates**, and **contact details**. For deeper custom questions, feel free to email Shubham directly at shubhamyadavcodes@gmail.com.";
}
