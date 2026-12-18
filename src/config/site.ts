export type ProjectCategory =
  | "Full Stack"
  | "Mobile"
  | "AI/ML"
  | "Data & Civic"
  | "Frontend";

export type Project = {
  id: string;
  title: string;
  subtitle: string;
  domain: string;
  blurb: string;
  highlights: string[];
  story: string;
  stack: string[];
  year: string;
  stars?: number;
  links: { live?: string; source?: string };
  featured?: boolean;
  status: "Live" | "Open Source" | "In Development" | "In Progress";
  statusNote?: string;
  demoLabel?: string;
  openToCollaborate?: boolean;
  image?: string;
  imageOrientation?: "landscape" | "portrait";
  categories: ProjectCategory[];
};

export type ExperienceItem = {
  company: string;
  role: string;
  period: string;
  location: string;
  impactMetric?: string;
  blurb: string;
  deliverables: string[];
  url?: string;
  certificateId?: string;
  certificateDate?: string;
  certificateImage?: string;
  highlightsNote?: string;
};

export type EducationItem = {
  degree: string;
  institution: string;
  university: string;
  cgpa: string;
  graduation: string;
  location: string;
};

export type AcademicRecord = {
  level: string;
  institution: string;
  score: string;
  year: string;
  location: string;
};

export type CertificateItem = {
  id: string;
  title: string;
  issuer: string;
  focus: string;
  summary: string;
  credentialId?: string;
  issueDate?: string;
  image?: string;
  secondaryImage?: string;
  secondaryImageLabel?: string;
  referenceUrl?: string;
  referenceLabel?: string;
  extraNote?: string;
};

export type Quote = {
  text: string;
  author: string;
  role?: string;
  personal?: boolean;
};

export type PortfolioConfig = {
  name: string;
  firstName: string;
  initials: string;
  role: string;
  headlineTitles: string[];
  location: string;
  fullLocation: string;
  timezone: string;
  email: string;
  secondaryEmail: string;
  phone: string;
  availabilityText: string;
  tagline: string;
  profileImages: string[];
  summary: string[];
  professionalSkills: Array<{ title: string; detail: string }>;
  technicalSkills: Record<string, string[]>;
  socials: {
    github: string;
    githubHandle: string;
    linkedin: string;
    linkedinHandle: string;
    twitter: string;
    twitterHandle: string;
    instagram: string;
    instagramHandle: string;
  };
  highlights: Array<{ value: string; label: string; context: string }>;
  experience: ExperienceItem[];
  education: EducationItem;
  schooling: AcademicRecord[];
  certificates: CertificateItem[];
  projects: Project[];
  github: {
    username: string;
  };
  quotes: Quote[];
};

export const defaultSite: PortfolioConfig = {
  name: "Shubham Yadav",
  firstName: "Shubham",
  initials: "SY",
  role: "Aspiring Full Stack & Mobile App Developer",
  headlineTitles: [
    "Full Stack, Mobile & AI Systems Engineer",
    "Computer Engineering Student · University of Mumbai",
    "React, Next.js, Node.js, TypeScript & Flutter Builder",
    "Civic Data, Geospatial & Multi-Agent AI Platforms",
  ],
  location: "Mumbai, India",
  fullLocation: "Mumbai, Maharashtra",
  timezone: "Asia/Kolkata",
  email: "shubhamyadavcodes@gmail.com",
  secondaryEmail: "134shubhamyadav@gmail.com",
  phone: "+91 8108748671",
  availabilityText: "Open to internships & client builds",
  tagline:
    "Computer Engineering student in Mumbai building full-stack platforms, civic and railway data engines, mobile apps, and AI tools like RailGrid India, VoiceKhata, BrutalAudit, and NetaLens.",
  profileImages: [
    "/assets/media/image_2e0fc25d.png",
    "/assets/media/image_33d7fc51.png",
    "/assets/media/image_40f8625f.png",
  ],
  summary: [
    "Third-year Computer Engineering student with Android internship and full-stack development experience. Builds open-source and practical software using React, Next.js, TypeScript, Node.js, and databases, including products involving AI, geospatial railway data, and merchant workflows.",
    "Across 6+ shipped systems on GitHub (including an Indian Railways geospatial dataset and REST API, a multilingual voice merchant ledger, an AI code due-diligence engine, and a civic registry), I focus on turning practical problems into reliable software.",
  ],
  professionalSkills: [
    {
      title: "Problem Solving",
      detail: "Breaking down real-world civic, fintech, and transit workflows into verifiable software.",
    },
    {
      title: "Team Collaboration",
      detail: "Shipping cleanly across hackathon sprints, open-source repos, and cross-functional teams.",
    },
    {
      title: "Communication",
      detail: "Translating system architecture, OpenAPI specs, and trade-offs clearly for stakeholders.",
    },
    {
      title: "Project Management",
      detail: "Scoping milestones from data schema and validation pipelines through live Vercel release.",
    },
    {
      title: "Quick Learning",
      detail: "Adopting geospatial engines, multi-agent AI SDKs, and cloud services rapidly.",
    },
    {
      title: "Critical Thinking",
      detail: "Enforcing strict data integrity, zero-fabrication guarantees, and scalable API design.",
    },
  ],
  technicalSkills: {
    Frontend: [
      "HTML5",
      "CSS3",
      "JavaScript",
      "TypeScript",
      "React.js",
      "Next.js",
      "Tailwind CSS",
      "Bootstrap",
      "Vite",
    ],
    Backend: ["Node.js", "Express.js", "REST APIs", "OpenAPI 3.1", "Stripe"],
    Mobile: [
      "Android Studio",
      "Java (Android)",
      "XML",
      "Material Design",
      "React Native",
      "Flutter",
      "Firebase Cloud Messaging",
    ],
    Database: ["MongoDB", "Supabase (PostgreSQL)", "Firebase", "SQLite", "Room Database"],
    "AI & Data": ["Gemini API", "Groq SDK", "Leaflet / OSRM", "Chart.js / ECharts", "Vitest"],
    Languages: ["TypeScript", "JavaScript", "Java", "Python"],
  },
  socials: {
    github: "https://github.com/134shubhamyadav",
    githubHandle: "@134shubhamyadav",
    linkedin: "https://linkedin.com/in/shubham-yadav-dev",
    linkedinHandle: "shubham-yadav-dev",
    twitter: "https://x.com/shubhamyadavdev",
    twitterHandle: "@shubhamyadavdev",
    instagram: "https://instagram.com/shubham.yadav.28",
    instagramHandle: "@shubham.yadav.28",
  },
  highlights: [
    {
      value: "2",
      label: "Internships Completed",
      context: "4 Android Apps · Web UI",
    },
    {
      value: "7.26",
      label: "B.E. CGPA (Sem VI)",
      context: "Univ. of Mumbai · 2028",
    },
    {
      value: "7+",
      label: "Shipped Systems",
      context: "Full Stack, 3D & AI",
    },
    {
      value: "5",
      label: "Verified Certificates",
      context: "2 Internships · 3 AWS",
    },
  ],
  experience: [
    {
      company: "Bright Hub Private Limited",
      role: "Android App Development Intern",
      period: "25 May, 2026 – 24 August, 2026",
      location: "Remote · 3 Months (90 Days)",
      impactMetric: "4 native Java Android apps shipped in 90 days",
      blurb:
        "Completed a 90-day industry Android App Development internship building four end-to-end native Android applications in Android Studio using Java, XML, Firebase, SQLite, Room Database, and Material Design.",
      deliverables: [
        "Chat Application: Real-time messaging app with user authentication and Firebase integration",
        "Food Delivery App: Restaurant and menu browsing, cart management, Cloud Firestore, and Razorpay checkout",
        "Expense Tracker: Personal finance app managing income, expenses, budgets, SQLite, and MPAndroidChart",
        "Music Player: Local audio player with playlists, background playback, Android MediaPlayer, and SQLite",
      ],
      certificateId: "BHPL-2026-111337",
      certificateDate: "26/08/2026",
      certificateImage: "/assets/media/image_efa026f1.png",
      highlightsNote: "Certificate of Completion Awarded",
    },
    {
      company: "InAmigos Foundation (IAF)",
      role: "Web Development Intern",
      period: "01 July, 2026 – 14 July, 2026",
      location: "Remote · India",
      impactMetric: "Responsive outreach web UIs shipped in 14-day sprint",
      blurb:
        "Built responsive web interfaces and structured front-end modules supporting community outreach programs during an intensive web development internship.",
      deliverables: [
        "Developed responsive multi-section web pages with modern HTML, CSS, and JavaScript",
        "Improved mobile layout usability, visual hierarchy, and page loading clarity",
        "Structured clean, reusable front-end modules and internship project documentation",
      ],
      certificateDate: "21/07/2026",
      certificateImage: "/assets/media/image_295c17e6.png",
      highlightsNote: "Certificate of Internship Awarded",
    },
  ],
  education: {
    degree: "Bachelor of Engineering (B.E.) in Computer Engineering",
    institution: "Smt. Indira Gandhi College of Engineering",
    university: "University of Mumbai",
    cgpa: "7.26",
    graduation: "Expected 2028",
    location: "Mumbai, Maharashtra",
  },
  schooling: [
    {
      level: "Junior College (HSC · Class XII)",
      institution: "Mulund Vidya Mandir Junior College",
      score: "54.17%",
      year: "2024",
      location: "Mulund, Mumbai",
    },
    {
      level: "Secondary School (SSC · Class X)",
      institution: "NES High School, Bhandup",
      score: "86.20%",
      year: "2022",
      location: "Bhandup, Mumbai",
    },
  ],
  certificates: [
    {
      id: "hackverse-2026-top20",
      title: "HACKVERSE 2026 · Top 20 Shortlisted (Online Round)",
      issuer: "HACKVERSE · Team Binary Bros",
      focus: "Judged Online Round · VoiceKhata · Offline Finale Later Cancelled",
      summary:
        "Earned Top 20 shortlisting (#14) in the judged online round with project VoiceKhata. Team Binary Bros: Shubham Yadav (Team Lead), Yaksh Jakharia, Luckshith Matta, and Jihaan Lakka. Note: The subsequent offline finale advertised by the organizers was later cancelled. This was an independent third-party event and is not affiliated with or endorsed by Microsoft.",
      issueDate: "2026",
      image: "/assets/aistudio/image_0d8d28d4.png",
      referenceUrl: "https://lnkd.in/dAwPX66P",
      referenceLabel: "LinkedIn Post",
    },
    {
      id: "bright-hub-aad-2026",
      title: "Android App Development Internship (Certificate of Completion)",
      issuer: "Bright Hub Private Limited (MSME)",
      focus: "90-Day Android App Development · Java, XML, Firebase, SQLite & Room DB",
      summary:
        "Awarded upon completing the 90-day Android App Development internship (25 May - 24 August 2026) after delivering four native Android applications.",
      credentialId: "BHPL-2026-111337",
      issueDate: "26/08/2026",
      image: "/assets/media/image_efa026f1.png",
    },
    {
      id: "inamigos-web-dev-2026",
      title: "Web Development Internship (Certificate of Internship)",
      issuer: "InAmigos Foundation (IAF)",
      focus: "Responsive Front-End Web Development · 01 Jul – 14 Jul 2026",
      summary:
        "Acknowledges successful completion of the Web Development Internship building responsive web interfaces and structured front-end modules for community outreach programs.",
      issueDate: "21/07/2026",
      image: "/assets/media/image_295c17e6.png",
    },
    {
      id: "aws-compute-services",
      title: "AWS Compute Services Overview",
      issuer: "AWS Training & Certification",
      focus: "Cloud Compute Architecture · EC2, Serverless & Containers",
      summary:
        "Covered AWS compute options across virtual servers, container orchestration, and serverless execution models for scalable cloud workloads.",
      issueDate: "June 18, 2026",
      image: "/assets/media/image_d78eebc8.png",
    },
    {
      id: "aws-cloud-practitioner",
      title: "AWS Cloud Practitioner Essentials",
      issuer: "AWS Training & Certification",
      focus: "Cloud Architecture & Core Infrastructure",
      summary:
        "Foundational understanding of AWS global infrastructure, compute, storage, IAM security, networking, and cloud deployment models.",
      issueDate: "June 12, 2026",
      image: "/assets/media/image_f6a881c7.png",
    },
    {
      id: "aws-genai",
      title: "Introduction to Generative AI - Art of the Possible",
      issuer: "AWS Training & Certification",
      focus: "Generative AI & Applied Foundations",
      summary:
        "Explored foundation models, practical generative AI use cases, responsible deployment trade-offs, and integrating AI into software products.",
      issueDate: "June 12, 2026",
      image: "/assets/media/image_ebb3433d.png",
    },
  ],
  projects: [
    {
      id: "railgrid-india",
      title: "RailGrid India",
      subtitle: "Indian Railways Dataset Platform, REST API v1 & Geospatial Atlas",
      domain: "Geospatial & Data API",
      blurb:
        "Open-source Indian Railways dataset engine and 2026 timetable journey planner indexing 9,915 stations and 17,503 train records with fare modelling, Leaflet geospatial atlas, OpenAPI 3.1 specs, and downloadable API-ready snapshots.",
      highlights: [
        "Indexed 9,915 stations and 17,503 train schedules with 19/19 automated data-quality checks passed",
        "Built versioned Express REST API v1 with OpenAPI 3.1 documentation and JSZip bulk dataset exports",
        "Interactive Leaflet station atlas with route search, timetable inspection, and fare modelling",
      ],
      story:
        "Engineered in TypeScript, React, Vite, Express, and Leaflet to make Indian railway timetable and geospatial data structured, auditable, and developer-ready via a clean versioned API and live web explorer.",
      stack: ["TypeScript", "React", "Express.js", "Leaflet", "Tailwind CSS", "OpenAPI 3.1"],
      year: "2026",
      stars: 2,
      links: {
        live: "https://railgridindia.vercel.app",
        source: "https://github.com/134shubhamyadav/railgrid-india",
      },
      featured: true,
      status: "Live",
      openToCollaborate: true,
      image: "/assets/projects/railgrid-india.png",
      imageOrientation: "landscape",
      categories: ["Full Stack", "Data & Civic"],
    },
    {
      id: "voicekhata",
      title: "VoiceKhata",
      subtitle: "Multilingual AI Voice-First Digital Merchant Ledger",
      domain: "Fintech & Voice AI",
      blurb:
        "AI-powered voice ledger (Khata) PWA for Indian shopkeepers to record customer credit (udhaar) and payments using natural voice commands in Hindi, Marathi, and English, complete with reminders and risk scoring.",
      highlights: [
        "Shortlisted among Top 20 teams in the judged online round of HACKVERSE 2026 (Team Binary Bros, Lead; subsequent offline round cancelled, not affiliated with Microsoft)",
        "Natural voice ledger entry supporting Hindi, Marathi, and English via Gemini API & speech recognition",
        "Customer credit management, payment tracking, automated reminder workflows, and risk scoring",
        "REST APIs powered by Node.js, Express.js, and MongoDB (Mongoose) for reliable merchant operations",
      ],
      story:
        "Built to remove daily bookkeeping friction for local Indian merchants. Pairs a voice-first Next.js/React PWA frontend with Express + MongoDB REST endpoints for credit balances, transaction logs, and customer risk indicators. VoiceKhata earned Team Binary Bros a Top 20 shortlist in the judged online round of HACKVERSE 2026 (the subsequent offline event advertised by organizers was later cancelled; independent event, not affiliated with Microsoft).",
      stack: ["Next.js", "Node.js", "Express.js", "MongoDB", "Gemini API", "PWA"],
      year: "2026",
      stars: 2,
      links: {
        live: "https://voicekhata.vercel.app/",
        source: "https://github.com/134shubhamyadav/VoiceKhata",
      },
      featured: true,
      status: "Live",
      openToCollaborate: true,
      image: "/assets/projects/voicekhata.png",
      imageOrientation: "portrait",
      categories: ["Full Stack", "Mobile", "AI/ML"],
    },
    {
      id: "indiq",
      title: "IndIQ",
      subtitle: "Maharashtra Industrial Intelligence & 3D Component Platform",
      domain: "3D CAD & Industrial GIS",
      blurb:
        "Currently under development with a live demo available. Industrial intelligence, verified supplier discovery, and interactive 3D component catalog platform engineered for Maharashtra's 36-district manufacturing ecosystem.",
      highlights: [
        "Interactive 3D Part Explorer with 24 procedural CAD components (valves, pumps, bearings, gearboxes) built in Three.js",
        "36-district Maharashtra GIS vector atlas covering 95 MIDC industrial areas via MapLibre GL",
        "397+ verified industrial suppliers with provenance auditing, surplus inventory board, and 12-point integrity checks",
      ],
      story:
        "Engineered with TypeScript, React 19, Three.js, MapLibre GL, Express, and Firebase Firestore to unify Maharashtra's MIDC industrial clusters, verified supplier provenance, and cutaway 3D component inspection in one platform. Currently under active development, with a live preview demo available.",
      stack: ["TypeScript", "React", "Three.js", "MapLibre GL", "Firebase", "Express.js", "Vitest"],
      year: "2026",
      stars: 1,
      links: {
        live: "https://indiq-mh.vercel.app/",
        source: "https://github.com/134shubhamyadav/INDIQ",
      },
      featured: true,
      status: "In Development",
      statusNote: "Currently under development · Demo available",
      demoLabel: "Demo",
      openToCollaborate: true,
      image: "/assets/aistudio/image_8400cdd7.png",
      imageOrientation: "landscape",
      categories: ["Full Stack", "Data & Civic"],
    },
    {
      id: "brutalaudit",
      title: "BrutalAudit",
      subtitle: "Technical Due Diligence & Multi-Agent Code Audit OS",
      domain: "DevTools & Security AI",
      blurb:
        "Technical due diligence operating system combining static analysis with multi-agent AI personas (Security, DevOps, Architecture) to detect CVEs, exposed secrets, circular dependencies, N+1 queries, and AI-slop hallmarks.",
      highlights: [
        "Security & architecture scanning covering SQL injection vectors, secret leaks, and coupling metrics",
        "Multi-agent persona evaluation powered by Groq SDK with Shiki syntax-highlighted audit reports",
        "Full-stack SaaS architecture using Next.js App Router, Supabase PostgreSQL, Firebase, and Stripe",
      ],
      story:
        "Created to catch architectural debt, security flaws, and performance bottlenecks that standard linters miss. Combines interactive Chart.js scoring dashboards with persona-driven engineering reviews.",
      stack: ["Next.js", "Supabase", "Groq SDK", "Firebase", "Stripe", "Shiki"],
      year: "2026",
      stars: 0,
      links: {
        source: "https://github.com/134shubhamyadav/BrutalAudit",
      },
      featured: true,
      status: "In Development",
      openToCollaborate: true,
      image: "/assets/projects/brutalaudit.jpg",
      categories: ["Full Stack", "AI/ML"],
    },
    {
      id: "netalens",
      title: "NetaLens",
      subtitle: "Zero-Fabrication Indian Civic & Representative Registry",
      domain: "Civic Tech & Public Data",
      blurb:
        "Independent, non-partisan civic-information platform organizing electoral rosters, Form 26 affidavit summaries, Urban Local Body directories, and primary source citations across all 28 States and 8 Union Territories.",
      highlights: [
        "Strict Nullability & Zero-Fabrication standard: missing official records explicitly stay null",
        "Structured coverage spanning all 28 States and 8 Union Territories with verifiable source citations",
        "Type-safe TypeScript data architecture built for transparent public-representative lookup",
      ],
      story:
        "Designed around strict civic data integrity so citizens and researchers can inspect public electoral rosters and Form 26 affidavit metadata without partisan bias or hallucinated fields.",
      stack: ["TypeScript", "React", "Civic Schemas", "Data Validation"],
      year: "2026",
      stars: 0,
      links: {
        source: "https://github.com/134shubhamyadav/NetaLens",
      },
      featured: true,
      status: "In Development",
      openToCollaborate: true,
      image: "/assets/projects/netalens.jpg",
      categories: ["Data & Civic", "Frontend"],
    },
    {
      id: "advenza",
      title: "Advenza",
      subtitle: "Autonomous Multi-Agent AI Travel Intelligence Platform",
      domain: "Multi-Agent AI & Transit",
      blurb:
        "Autonomous multi-agent AI travel planner unifying multi-modal transit routing and OSRM road-network pathing into end-to-end trip intelligence.",
      highlights: [
        "Multi-agent planning pipeline coordinating transit legs, budgets, and itinerary sequencing",
        "Integrated OSRM road routing alongside multi-modal rail, flight, and road options",
        "Interactive web interface built for real-time itinerary adjustments and route visualization",
      ],
      story:
        "Built to coordinate complex multi-city trips automatically by delegating route discovery, road distance calculation via OSRM, and schedule optimization across specialized AI agents.",
      stack: ["JavaScript", "React", "Node.js", "OSRM Roads", "Multi-Agent AI"],
      year: "2026",
      stars: 2,
      links: {
        source: "https://github.com/134shubhamyadav/Advenza",
      },
      featured: false,
      status: "Open Source",
      openToCollaborate: true,
      image: "/assets/projects/advenza.png",
      imageOrientation: "landscape",
      categories: ["Full Stack", "AI/ML"],
    },
    {
      id: "negotiate",
      title: "NegotiAte",
      subtitle: "Commute Emissions & Hybrid-Work ESG Platform",
      domain: "Climate & ESG Frontend",
      blurb:
        "Sustainability platform calculating commute carbon emissions and workplace savings with interactive ESG dashboards, hybrid-work proposal generation, and Vitest unit coverage.",
      highlights: [
        "Commute carbon footprint and workplace cost-savings calculation engine",
        "Interactive ESG dashboards with responsive visual comparisons",
        "Automated hybrid-work proposal generator backed by Vitest automated checks",
      ],
      story:
        "Built with React, Vite, Tailwind CSS, and Vitest so employees and workplace teams can quantify CO₂ reductions and operational savings clearly in hybrid-work proposals.",
      stack: ["React", "Vite", "Tailwind CSS", "Vitest"],
      year: "2026",
      stars: 0,
      links: {
        source: "https://github.com/134shubhamyadav/NegotiAte",
      },
      featured: false,
      status: "Open Source",
      openToCollaborate: true,
      image: "/assets/projects/negotiate.jpg",
      categories: ["Frontend", "Data & Civic"],
    },
  ],
  github: {
    username: "134shubhamyadav",
  },
  quotes: [
    {
      text: "I may not have all the answers today, but I refuse to stop asking questions, exploring possibilities, and building things that once existed only in my imagination.",
      author: "Shubham Yadav",
      role: "Personal Philosophy",
      personal: true,
    },
    {
      text: "Dream is not that which you see while sleeping; it is something that does not let you sleep.",
      author: "A. P. J. Abdul Kalam",
      role: "Aerospace Scientist & 11th President of India",
    },
    {
      text: "What I cannot create, I do not understand.",
      author: "Richard P. Feynman",
      role: "Theoretical Physicist",
    },
    {
      text: "The best way to predict the future is to invent it.",
      author: "Alan Kay",
      role: "Computer Scientist",
    },
    {
      text: "Simplicity is prerequisite for reliability.",
      author: "Edsger W. Dijkstra",
      role: "Computer Scientist",
    },
    {
      text: "Design is not just what it looks like and feels like. Design is how it works.",
      author: "Steve Jobs",
      role: "Co-founder, Apple",
    },
    {
      text: "Talk is cheap. Show me the code.",
      author: "Linus Torvalds",
      role: "Creator of Linux & Git",
    },
    {
      text: "Make it work, make it right, make it fast.",
      author: "Kent Beck",
      role: "Software Engineer",
    },
  ],
};
