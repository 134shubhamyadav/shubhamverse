import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Award,
  Check,
  Code2,
  Compass,
  Copy,
  Download,
  FileText,
  FolderGit2,
  GraduationCap,
  Mail,
  Moon,
  Quote,
  Search,
  Sun,
  User,
  X,
  Zap,
} from "lucide-react";
import { ShubhLogoIcon } from "@/src/components/Icons";
import { usePortfolio } from "@/src/context/PortfolioContext";
import { useBodyScrollLock } from "@/src/hooks/useLenisSmoothScroll";
import { useDialogA11y } from "@/src/hooks/useDialogA11y";
import { copyTextSafe } from "@/src/lib/clipboard";

interface PaletteItem {
  id: string;
  group: "Actions" | "Navigation" | "Projects";
  title: string;
  subtitle: string;
  keywords?: string;
  icon: React.ReactNode;
  action: () => void;
}

export function CommandPalette({
  open,
  onClose,
  onOpenResume,
  onOpenBrief,
  onOpenChat,
}: {
  open: boolean;
  onClose: () => void;
  onOpenResume: () => void;
  onOpenBrief?: () => void;
  onOpenChat: () => void;
}) {
  const { site, theme, toggleTheme, navigate, showToast, exportSiteConfig } =
    usePortfolio();
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [copied, setCopied] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useBodyScrollLock(open);
  useDialogA11y(open, dialogRef, onClose, inputRef);

  useEffect(() => {
    if (open) {
      setQuery("");
      setSelectedIndex(0);
    }
  }, [open]);

  const items: PaletteItem[] = useMemo(() => {
    const actionItems: PaletteItem[] = [
      {
        id: "action-chat",
        group: "Actions",
        title: "Open Shubh",
        subtitle: "Shubham's AI desk · projects, architecture, and hiring",
        icon: <ShubhLogoIcon className="size-4" />,
        action: () => {
          onClose();
          onOpenChat();
        },
      },
      ...(onOpenBrief
        ? [
            {
              id: "action-brief",
              group: "Actions" as const,
              title: "Open 60-Second Recruiter Brief",
              subtitle: "Zero-scroll snapshot: CGPA, internships, top demos & resume",
              keywords: "recruiter summary brief snapshot hire hr",
              icon: <Zap className="size-4" />,
              action: () => {
                onClose();
                onOpenBrief();
              },
            },
          ]
        : []),
      {
        id: "action-resume",
        group: "Actions",
        title: "View & Download Resume PDF",
        subtitle: "Interactive ATS curriculum vitae with instant PDF download",
        keywords: "cv pdf download hire recruiter",
        icon: <FileText className="size-4" />,
        action: () => {
          onClose();
          onOpenResume();
        },
      },
      {
        id: "action-copy-email",
        group: "Actions",
        title: copied ? "Email Copied" : "Copy Email",
        subtitle: site.email,
        icon: copied ? <Check className="size-4" /> : <Copy className="size-4" />,
        action: () => {
          void copyTextSafe(site.email).then((ok) => {
            if (ok) {
              setCopied(true);
              showToast(`Copied ${site.email}`);
              window.setTimeout(() => {
                setCopied(false);
                onClose();
              }, 600);
            } else {
              showToast(`Email: ${site.email}`);
              onClose();
            }
          });
        },
      },
      {
        id: "action-theme",
        group: "Actions",
        title: `Switch to ${theme === "dark" ? "Light" : "Dark"} Theme`,
        subtitle: "Toggle monochrome dark / light mode",
        icon: theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />,
        action: () => {
          toggleTheme();
          onClose();
        },
      },
      {
        id: "action-export",
        group: "Actions",
        title: "Export Config",
        subtitle: "Download site.config.ts",
        icon: <Download className="size-4" />,
        action: () => {
          exportSiteConfig();
          onClose();
        },
      },
    ];

    const navItems: PaletteItem[] = [
      {
        id: "nav-home",
        group: "Navigation",
        title: "Overview",
        subtitle: "Full portfolio overview",
        icon: <Compass className="size-4" />,
        action: () => {
          navigate("home");
          onClose();
        },
      },
      {
        id: "nav-projects",
        group: "Navigation",
        title: "Projects",
        subtitle: "RailGrid India, VoiceKhata, IndIQ, BrutalAudit, NetaLens + more",
        icon: <FolderGit2 className="size-4" />,
        action: () => {
          navigate("projects");
          onClose();
        },
      },
      {
        id: "nav-about",
        group: "Navigation",
        title: "About & Capabilities",
        subtitle: "Summary & professional strengths",
        icon: <User className="size-4" />,
        action: () => {
          navigate("home", "about");
          onClose();
        },
      },
      {
        id: "nav-background",
        group: "Navigation",
        title: "Experience & Education",
        subtitle: "Bright Hub Pvt. Ltd., InAmigos & University of Mumbai",
        icon: <GraduationCap className="size-4" />,
        action: () => {
          navigate("background");
          onClose();
        },
      },
      {
        id: "nav-certs",
        group: "Navigation",
        title: "Certificates",
        subtitle: "Bright Hub, InAmigos & 3 AWS Certificates",
        icon: <Award className="size-4" />,
        action: () => {
          navigate("home", "certificates");
          onClose();
        },
      },
      {
        id: "nav-skills",
        group: "Navigation",
        title: "Technical Stack",
        subtitle: "Frontend, Backend, Mobile, Database, Languages",
        icon: <Code2 className="size-4" />,
        action: () => {
          navigate("skills");
          onClose();
        },
      },
      {
        id: "nav-quotes",
        group: "Navigation",
        title: "Quotes & Philosophy",
        subtitle: "Shubham's note & curated engineering perspectives",
        keywords: "quotes philosophy inspiration kalam feynman jobs dijkstra",
        icon: <Quote className="size-4" />,
        action: () => {
          navigate("home", "quotes");
          onClose();
        },
      },
      {
        id: "nav-contact",
        group: "Navigation",
        title: "Contact",
        subtitle: "Email, phone, socials, and inquiry form",
        keywords: "hire collaborate email linkedin github",
        icon: <Mail className="size-4" />,
        action: () => {
          navigate("contact");
          onClose();
        },
      },
    ];

    const projectItems: PaletteItem[] = site.projects.map((p) => ({
      id: `project-${p.id}`,
      group: "Projects",
      title: p.title,
      subtitle: p.stack.join(" · "),
      keywords: `${p.subtitle} ${p.domain} ${p.status} ${p.blurb}`,
      icon: <FolderGit2 className="size-4" />,
      action: () => {
        navigate("projects");
        onClose();
      },
    }));

    return [...actionItems, ...navItems, ...projectItems];
  }, [
    site,
    theme,
    copied,
    navigate,
    onClose,
    onOpenResume,
    onOpenBrief,
    onOpenChat,
    toggleTheme,
    showToast,
    exportSiteConfig,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q) ||
        (item.keywords && item.keywords.toLowerCase().includes(q))
    );
  }, [items, query]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((prev) =>
          filtered.length > 0 ? (prev + 1) % filtered.length : 0
        );
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((prev) =>
          filtered.length > 0
            ? (prev - 1 + filtered.length) % filtered.length
            : 0
        );
      } else if (e.key === "Enter" && filtered[selectedIndex]) {
        e.preventDefault();
        filtered[selectedIndex].action();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, filtered, selectedIndex]);

  useEffect(() => {
    if (!open) return;
    const activeItem = filtered[selectedIndex];
    if (!activeItem) return;
    const el = document.getElementById(`cmd-opt-${activeItem.id}`);
    el?.scrollIntoView({ block: "nearest" });
  }, [open, filtered, selectedIndex]);

  const activeItemId = filtered[selectedIndex]
    ? `cmd-opt-${filtered[selectedIndex].id}`
    : undefined;

  const groups: Array<PaletteItem["group"]> = [
    "Actions",
    "Navigation",
    "Projects",
  ];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          onClick={onClose}
          data-lenis-prevent
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 px-4 pt-[12vh] backdrop-blur-sm overscroll-none"
        >
          <motion.div
            ref={dialogRef}
            tabIndex={-1}
            initial={{ opacity: 0, scale: 0.98, y: -6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: -6 }}
            transition={{ duration: 0.15 }}
            onClick={(e) => e.stopPropagation()}
            onWheel={(e) => e.stopPropagation()}
            data-lenis-prevent
            role="dialog"
            aria-modal="true"
            aria-label="Command palette"
            className="flex max-h-[76vh] w-full max-w-lg flex-col overflow-hidden rounded-xl border border-[var(--line-strong)] bg-[var(--bg)] shadow-2xl focus:outline-none"
          >
            <div className="flex shrink-0 items-center gap-3 border-b border-[var(--line)] px-4 py-3.5">
              <Search className="size-4 text-[var(--soft)] shrink-0" />
              <input
                ref={inputRef}
                type="text"
                role="combobox"
                aria-expanded="true"
                aria-controls="command-palette-listbox"
                aria-activedescendant={activeItemId}
                aria-autocomplete="list"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search projects, sections, or commands..."
                className="w-full bg-transparent text-[13.5px] text-[var(--fg)] placeholder:text-[var(--soft)] focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    inputRef.current?.focus();
                  }}
                  aria-label="Clear search"
                  className="inline-flex size-6 shrink-0 items-center justify-center rounded text-[var(--soft)] transition-colors hover:bg-[var(--hover)] hover:text-[var(--fg)] cursor-pointer"
                >
                  <X className="size-3.5" />
                </button>
              )}
              <kbd className="rounded border border-[var(--line)] bg-[var(--chip)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--soft)]">
                ESC
              </kbd>
            </div>

            <div
              id="command-palette-listbox"
              role="listbox"
              aria-label="Command palette results"
              data-lenis-prevent
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2"
            >
              {filtered.length === 0 ? (
                <p className="py-10 text-center font-mono text-[12px] text-[var(--soft)]">
                  No matching commands.
                </p>
              ) : (
                groups.map((group) => {
                  const groupItems = filtered.filter((item) => item.group === group);
                  if (groupItems.length === 0) return null;
                  return (
                    <div key={group} className="mb-2 last:mb-0">
                      <p className="px-3 py-1 font-mono text-[10.5px] text-[var(--soft)]">
                        {group}
                      </p>
                      {groupItems.map((item) => {
                        const globalIdx = filtered.indexOf(item);
                        const isSelected = globalIdx === selectedIndex;
                        return (
                          <button
                            key={item.id}
                            id={`cmd-opt-${item.id}`}
                            role="option"
                            aria-selected={isSelected}
                            type="button"
                            onMouseEnter={() => setSelectedIndex(globalIdx)}
                            onClick={item.action}
                            className={`flex w-full items-center gap-3 rounded-md px-3 py-2 text-left transition-colors cursor-pointer ${
                              isSelected
                                ? "bg-[var(--accent-soft)] text-[var(--fg)] ring-1 ring-inset ring-[var(--accent)]/35"
                                : "text-[var(--muted)] hover:bg-[var(--hover)]"
                            }`}
                          >
                            <span
                              className={`shrink-0 ${
                                isSelected ? "text-[var(--accent)]" : "text-[var(--muted)]"
                              }`}
                            >
                              {item.icon}
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-[13px] font-medium text-[var(--fg)]">
                                {item.title}
                              </p>
                              <p className="truncate text-[11.5px] text-[var(--soft)]">
                                {item.subtitle}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  );
                })
              )}
            </div>

            <div className="flex items-center justify-between border-t border-[var(--line)] bg-[var(--card)] px-4 py-2 font-mono text-[10.5px] text-[var(--soft)]">
              <span>↑↓ Navigate · Enter Select</span>
              <span>⌘K Toggle</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
