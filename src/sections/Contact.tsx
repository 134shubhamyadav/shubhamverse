import React, { useEffect, useState } from "react";
import { motion } from "motion/react";
import {
  ArrowUpRight,
  Check,
  Copy,
  Download,
  FileText,
  Loader2,
  Mail,
  Phone,
  Send,
} from "lucide-react";
import { Container, CornerMarks, SectionHeading } from "@/src/components/Layout";
import {
  GitHubIcon,
  InstagramIcon,
  LinkedInIcon,
  ShubhLogoIcon,
  TwitterIcon,
  WhatsAppIcon,
} from "@/src/components/Icons";
import {
  BlurReveal,
  Magnetic,
  SpotlightCard,
  TextScramble,
} from "@/src/components/MotionPrimitives";
import { usePortfolio } from "@/src/context/PortfolioContext";
import { copyTextSafe } from "@/src/lib/clipboard";
import { downloadVisitingCardPng } from "@/src/lib/visitingCardPng";

const INQUIRY_SCOPES = [
  {
    id: "Internship",
    placeholder: "Share the engineering role, team, and internship timeline...",
  },
  {
    id: "Collaboration",
    placeholder: "Share which project you'd like to collaborate on, your ideas, or PR focus...",
  },
  {
    id: "Full-Stack Build",
    placeholder: "Outline the product idea, target stack, and expected delivery window...",
  },
  {
    id: "Mobile App",
    placeholder: "Describe the React Native / Flutter workflow, platforms, and key screens...",
  },
  {
    id: "AI / Hackathon",
    placeholder: "Share the problem statement, AI integration, or team collaboration details...",
  },
] as const;

type InquiryScope = (typeof INQUIRY_SCOPES)[number]["id"];

export function Contact({
  onOpenResume,
  onAskAI,
  prefilledCollaboration,
  expanded = false,
}: {
  onOpenResume: () => void;
  onAskAI?: (prompt: string) => void;
  prefilledCollaboration?: { id: number; projectTitle: string; isDeveloping: boolean } | null;
  expanded?: boolean;
}) {
  const { site, theme, showToast } = usePortfolio();
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [cardState, setCardState] = useState<"idle" | "generating" | "saved">("idle");
  const [scope, setScope] = useState<InquiryScope>("Internship");
  const [senderName, setSenderName] = useState("");
  const [senderEmail, setSenderEmail] = useState("");
  const [message, setMessage] = useState("");
  const [formErrors, setFormErrors] = useState<{
    name?: string;
    email?: string;
    message?: string;
  }>({});
  const [submittedNote, setSubmittedNote] = useState<string | null>(null);

  useEffect(() => {
    if (!prefilledCollaboration) return;
    setScope("Collaboration");
    setMessage(
      prefilledCollaboration.isDeveloping
        ? `Hi Shubham, I saw that ${prefilledCollaboration.projectTitle} is currently in its developing phase and open to collaboration. I'd love to contribute or co-build with you on `
        : `Hi Shubham, I'd love to collaborate on ${prefilledCollaboration.projectTitle}. Here's what I have in mind: `
    );
    setFormErrors((prev) => ({ ...prev, message: undefined }));
  }, [prefilledCollaboration]);

  const activeScope =
    INQUIRY_SCOPES.find((item) => item.id === scope) ?? INQUIRY_SCOPES[0];

  const handleCopyEmail = async () => {
    const ok = await copyTextSafe(site.email);
    if (ok) {
      setCopiedEmail(true);
      showToast(`Copied ${site.email}`);
      window.setTimeout(() => setCopiedEmail(false), 1800);
    } else {
      showToast(`Direct email: ${site.email}`);
    }
  };

  const handleDownloadVisitingCard = async () => {
    if (cardState === "generating") return;
    setCardState("generating");
    const ok = await downloadVisitingCardPng(site, theme);
    if (ok) {
      setCardState("saved");
      showToast("Downloaded Shubham_Yadav_Shubhamverse.png");
      window.setTimeout(() => setCardState("idle"), 2400);
    } else {
      setCardState("idle");
      showToast("Unable to generate Shubhamverse card PNG right now");
    }
  };

  const whatsappDigits = site.phone.replace(/\D/g, "");
  const whatsappMessage =
    "Hey Shubham, I just saw your portfolio and would love to connect with you!";
  const whatsappHref = `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
    whatsappMessage
  )}`;

  const validateFields = (): boolean => {
    const next: { name?: string; email?: string; message?: string } = {};
    if (senderName.trim().length < 2) {
      next.name = "Please enter your name (at least 2 characters).";
    }
    const emailVal = senderEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
      next.email = "Please enter a valid email address.";
    }
    if (message.trim().length < 10) {
      next.message = "Please add a short note (at least 10 characters).";
    }
    setFormErrors(next);
    return Object.keys(next).length === 0;
  };

  const buildDraftPayload = () => {
    const subjectText = `[${scope}] Inquiry from ${senderName.trim()}`;
    const bodyText = `Scope: ${scope}\nName: ${senderName.trim()}\nEmail: ${senderEmail.trim()}\n\n${message.trim()}`;
    return { subjectText, bodyText };
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateFields()) return;
    const { subjectText, bodyText } = buildDraftPayload();
    window.location.href = `mailto:${site.email}?subject=${encodeURIComponent(
      subjectText
    )}&body=${encodeURIComponent(bodyText)}`;
    setSubmittedNote(
      `Email draft prepared for ${site.email}. No mail client? Use "Copy Draft" below.`
    );
    showToast("Opening email draft...");
  };

  const handleCopyDraft = async () => {
    if (!validateFields()) return;
    const { subjectText, bodyText } = buildDraftPayload();
    const fullText = `To: ${site.email}\nSubject: ${subjectText}\n\n${bodyText}`;
    const ok = await copyTextSafe(fullText);
    if (ok) {
      setSubmittedNote(`Copied complete message draft for ${site.email}.`);
      showToast("Inquiry draft copied to clipboard");
    } else {
      showToast(`Email directly at ${site.email}`);
    }
  };

  const socialCards = [
    {
      label: "GitHub",
      handle: site.socials.githubHandle,
      href: site.socials.github,
      icon: <GitHubIcon className="size-4" />,
    },
    {
      label: "LinkedIn",
      handle: site.socials.linkedinHandle,
      href: site.socials.linkedin,
      icon: <LinkedInIcon className="size-4" />,
    },
    {
      label: "X / Twitter",
      handle: site.socials.twitterHandle,
      href: site.socials.twitter,
      icon: <TwitterIcon className="size-4" />,
    },
    {
      label: "Instagram",
      handle: site.socials.instagramHandle,
      href: site.socials.instagram,
      icon: <InstagramIcon className="size-4" />,
    },
  ];

  return (
    <section
      aria-label="Contact"
      className={`border-t border-[var(--line)] ${
        expanded ? "py-10 sm:py-14" : "py-12 sm:py-16"
      }`}
    >
      <Container>
        <SectionHeading
          id="contact"
          index="06"
          subtitle="Direct Channels & Inquiries"
          title="Let's Build Together"
        />

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Left: Direct Channels & Social Rail */}
          <BlurReveal className="lg:col-span-6 flex flex-col justify-between gap-6">
            <div>
              <p className="font-serif text-[24px] sm:text-[28px] leading-[1.3] tracking-tight text-[var(--fg)]">
                Open to software engineering internships, client web &amp; mobile builds,
                and ambitious hackathon teams.
              </p>

              {/* Direct Contact Lines */}
              <div className="mt-6 space-y-2.5 border-y border-[var(--line)] py-5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 text-[13.5px] text-[var(--fg)]">
                    <Mail className="size-4 text-[var(--muted)]" />
                    <button
                      type="button"
                      onClick={() => void handleCopyEmail()}
                      className="font-mono text-[13px] transition-opacity hover:opacity-75 cursor-pointer"
                    >
                      <TextScramble text={site.email} />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopyEmail()}
                    className="inline-flex items-center gap-1 rounded border border-[var(--line)] bg-[var(--chip)] px-2.5 py-1 font-mono text-[10.5px] text-[var(--muted)] hover:border-[var(--line-strong)] hover:text-[var(--fg)] cursor-pointer"
                  >
                    {copiedEmail ? (
                      <>
                        <Check className="size-3 text-[var(--accent)]" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="size-3" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 font-mono text-[12.5px] text-[var(--muted)]">
                    <Phone className="size-4 text-[var(--soft)]" />
                    <a
                      href={`tel:${site.phone.replace(/\s+/g, "")}`}
                      className="hover:text-[var(--fg)] transition-colors"
                    >
                      {site.phone}
                    </a>
                  </div>
                  <span className="font-mono text-[11px] text-[var(--soft)]">
                    {site.location}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-2">
                  <button
                    type="button"
                    disabled={cardState === "generating"}
                    onClick={() => void handleDownloadVisitingCard()}
                    title="Download Shubhamverse Card (PNG)"
                    aria-label="Download Shubham Yadav Shubhamverse Card PNG"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--line-strong)] bg-[var(--card)] px-3.5 py-2 font-mono text-[11.5px] font-medium text-[var(--fg)] transition-all duration-150 hover:border-[var(--accent)] hover:bg-[var(--hover)] active:scale-95 disabled:opacity-60 cursor-pointer"
                  >
                    {cardState === "generating" ? (
                      <>
                        <Loader2 className="size-3.5 animate-spin text-[var(--accent)]" />
                        <span>Rendering Card...</span>
                      </>
                    ) : cardState === "saved" ? (
                      <>
                        <Check className="size-3.5 text-[var(--accent)]" />
                        <span>Shubhamverse Saved</span>
                      </>
                    ) : (
                      <>
                        <Download className="size-3.5 text-[var(--accent)]" />
                        <span>Shubhamverse</span>
                      </>
                    )}
                  </button>

                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2 font-mono text-[11.5px] font-medium text-emerald-700 dark:text-emerald-300 transition-all duration-150 hover:border-emerald-500/60 hover:bg-emerald-500/18 active:scale-95"
                  >
                    <WhatsAppIcon className="size-3.5 shrink-0" />
                    <span>WhatsApp</span>
                  </a>

                  <button
                    type="button"
                    onClick={onOpenResume}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--chip)] px-3.5 py-2 font-mono text-[11.5px] font-medium text-[var(--fg)] transition-all duration-150 hover:border-[var(--line-strong)] hover:bg-[var(--hover)] active:scale-95 cursor-pointer"
                  >
                    <FileText className="size-3.5 text-[var(--muted)]" />
                    <span>Resume PDF</span>
                  </button>
                </div>
              </div>
            </div>

            {/* 4 Social Cards */}
            <div className="grid grid-cols-2 gap-3">
              {socialCards.map((item) => (
                <SpotlightCard
                  key={item.label}
                  className="surface-elevated touch-card rounded-xl border border-[var(--line)] bg-[var(--card)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--line-strong)]"
                >
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex flex-col justify-between p-4 active:opacity-85"
                  >
                    <div className="flex items-center justify-between text-[var(--fg)]">
                      {item.icon}
                      <ArrowUpRight className="size-3.5 text-[var(--soft)] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--fg)]" />
                    </div>
                    <p className="mt-4 text-[13px] font-medium text-[var(--fg)]">
                      {item.label}
                    </p>
                    <p className="mt-0.5 truncate font-mono text-[10.5px] text-[var(--soft)]">
                      {item.handle}
                    </p>
                  </a>
                </SpotlightCard>
              ))}
            </div>
          </BlurReveal>

          {/* Right: Direct Inquiry Composer with Spring Scope Selector */}
          <BlurReveal delay={0.06} className="lg:col-span-6">
            <SpotlightCard className="surface-elevated relative rounded-2xl border border-[var(--line)] bg-[var(--card)] p-6 sm:p-7">
              <CornerMarks />
              <h3 className="font-serif text-[21px] text-[var(--fg)]">
                Send a Quick Note
              </h3>
              <p className="mt-1 text-[13px] text-[var(--soft)]">
                Choose a topic and pre-fill an email directly to {site.email}.
              </p>

              {/* Interactive Inquiry Scope Selector */}
              <div className="mt-4 flex flex-wrap items-center gap-1.5">
                {INQUIRY_SCOPES.map((item) => {
                  const active = scope === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setScope(item.id)}
                      className={`relative rounded-md border px-2.5 py-1 font-mono text-[11px] transition-colors cursor-pointer ${
                        active
                          ? "border-transparent text-[var(--accent-fg)] font-medium"
                          : "border-[var(--line)] bg-[var(--bg)] text-[var(--muted)] hover:border-[var(--line-strong)] hover:text-[var(--fg)]"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="contact-scope-pill"
                          transition={{ type: "spring", stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-md bg-[var(--accent)]"
                        />
                      )}
                      <span className="relative z-10">{item.id}</span>
                    </button>
                  );
                })}
              </div>

              <form onSubmit={handleSend} noValidate className="mt-5 space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="mb-1.5 block font-mono text-[10.5px] text-[var(--soft)]"
                    >
                      Name
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      aria-invalid={Boolean(formErrors.name)}
                      aria-describedby={formErrors.name ? "contact-name-error" : undefined}
                      value={senderName}
                      onChange={(e) => {
                        setSenderName(e.target.value);
                        if (formErrors.name) {
                          setFormErrors((prev) => ({ ...prev, name: undefined }));
                        }
                      }}
                      placeholder="Your name"
                      className="w-full rounded-md border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2 text-[13px] text-[var(--fg)] placeholder:text-[var(--soft)] focus:border-[var(--accent)] focus:outline-none"
                    />
                    {formErrors.name && (
                      <p
                        id="contact-name-error"
                        role="alert"
                        className="mt-1 font-mono text-[10.5px] text-rose-600 dark:text-rose-400"
                      >
                        {formErrors.name}
                      </p>
                    )}
                  </div>
                  <div>
                    <label
                      htmlFor="contact-email"
                      className="mb-1.5 block font-mono text-[10.5px] text-[var(--soft)]"
                    >
                      Email
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      aria-invalid={Boolean(formErrors.email)}
                      aria-describedby={formErrors.email ? "contact-email-error" : undefined}
                      value={senderEmail}
                      onChange={(e) => {
                        setSenderEmail(e.target.value);
                        if (formErrors.email) {
                          setFormErrors((prev) => ({ ...prev, email: undefined }));
                        }
                      }}
                      placeholder="you@company.com"
                      className="w-full rounded-md border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2 text-[13px] text-[var(--fg)] placeholder:text-[var(--soft)] focus:border-[var(--accent)] focus:outline-none"
                    />
                    {formErrors.email && (
                      <p
                        id="contact-email-error"
                        role="alert"
                        className="mt-1 font-mono text-[10.5px] text-rose-600 dark:text-rose-400"
                      >
                        {formErrors.email}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="mb-1.5 block font-mono text-[10.5px] text-[var(--soft)]"
                  >
                    Project or Role Details
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    required
                    aria-invalid={Boolean(formErrors.message)}
                    aria-describedby={formErrors.message ? "contact-message-error" : undefined}
                    value={message}
                    onChange={(e) => {
                      setMessage(e.target.value);
                      if (formErrors.message) {
                        setFormErrors((prev) => ({ ...prev, message: undefined }));
                      }
                    }}
                    placeholder={activeScope.placeholder}
                    className="w-full rounded-md border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2.5 text-[13px] text-[var(--fg)] placeholder:text-[var(--soft)] focus:border-[var(--accent)] focus:outline-none"
                  />
                  {formErrors.message && (
                    <p
                      id="contact-message-error"
                      role="alert"
                      className="mt-1 font-mono text-[10.5px] text-rose-600 dark:text-rose-400"
                    >
                      {formErrors.message}
                    </p>
                  )}
                </div>

                {submittedNote && (
                  <p
                    role="status"
                    className="rounded-lg border border-[var(--accent)]/30 bg-[var(--accent-soft)] px-3.5 py-2 font-mono text-[11px] text-[var(--fg)]"
                  >
                    {submittedNote}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-3">
                  <Magnetic strength={0.14} className="inline-block">
                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-5 py-2.5 text-[13px] font-semibold text-[var(--accent-fg)] shadow-sm transition-all hover:brightness-110 cursor-pointer"
                    >
                      <Send className="size-3.5" />
                      <span>Compose Email</span>
                    </button>
                  </Magnetic>

                  <button
                    type="button"
                    onClick={() => void handleCopyDraft()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--line-strong)] bg-[var(--bg)] px-3.5 py-2.5 font-mono text-[11.5px] text-[var(--fg)] transition-colors hover:bg-[var(--hover)] cursor-pointer"
                  >
                    <Copy className="size-3.5 text-[var(--muted)]" />
                    <span>Copy Draft</span>
                  </button>

                  {onAskAI && (
                    <button
                      type="button"
                      onClick={() =>
                        onAskAI(
                          `How is Shubham's availability for a ${scope.toLowerCase()} opportunity, and which of his projects are most relevant?`
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-2 py-2 font-mono text-[11.5px] text-[var(--muted)] transition-colors hover:text-[var(--fg)] cursor-pointer"
                    >
                      <ShubhLogoIcon className="size-4" />
                      <span>Ask Shubh first</span>
                    </button>
                  )}
                </div>
              </form>
            </SpotlightCard>
          </BlurReveal>
        </div>
      </Container>
    </section>
  );
}
