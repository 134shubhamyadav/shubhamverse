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
  Search,
  SlidersHorizontal,
  Sun,
  User,
} from "lucide-react";
import { ShubhLogoIcon } from "@/src/components/Icons";
import { usePortfolio } from "@/src/context/PortfolioContext";

interface PaletteItem {
  id: string;
  group: "Actions" | "Navigation" | "Projects";
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  action: () => void;
}

export function CommandPalette({
  open,
  onClose,
  onOpenCustomizer,
  onOpenResume,
  onOpenChat,
}: {
  open: boolean;
  onClose: () => void;
  onOpenCustomizer: () => void;
  onOpenResume: () => void;
  onOpenChat: () => void;
}) {
  const { site, theme, toggleTheme, navigate, showToast, exportSiteConfig } =
    usePortfolio();
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [copied, setCopied] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery("");
      setSelectedIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 40);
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
      {
        id: "action-resume",
        group: "Actions",
        title: "Preview Resume",
        subtitle: "View and print formatted CV",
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
          navigator.clipboard.writeText(site.email).then(() => {
            setCopied(true);
            showToast(`Copied ${site.email}`);
            window.setTimeout(() => {
              setCopied(false);
              onClose();
            }, 600);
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
        id: "action-customize",
        group: "Actions",
        title: "Edit Portfolio",
        subtitle: "Update profile, projects, and links",
        icon: <SlidersHorizontal className="size-4" />,
        action: () => {
          onClose();
          onOpenCustomizer();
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
        subtitle: "RailGrid India, VoiceKhata, BrutalAudit, NetaLens, Advenza + more",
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
        id: "nav-contact",
        group: "Navigation",
        title: "Contact",
        subtitle: "Email, phone, socials, and inquiry form",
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
    onOpenCustomizer,
    onOpenResume,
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
        item.group.toLowerCase().includes(q)
    );
  }, [items, query]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown") {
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
  }, [open, filtered, selectedIndex, onClose]);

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
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 px-4 pt-[12vh] backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.98, y: -6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: -6 }}
            transition={{ duration: 0.15 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Command palette"
            className="w-full max-w-lg overflow-hidden rounded-xl border border-[var(--line-strong)] bg-[var(--bg)] shadow-2xl"
          >
            <div className="flex items-center gap-3 border-b border-[var(--line)] px-4 py-3.5">
              <Search className="size-4 text-[var(--soft)] shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Type a command, section, or project..."
                className="w-full bg-transparent text-[13.5px] text-[var(--fg)] placeholder:text-[var(--soft)] focus:outline-none"
              />
              <kbd className="rounded border border-[var(--line)] bg-[var(--chip)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--soft)]">
                ESC
              </kbd>
            </div>

            <div className="max-h-[55vh] overflow-y-auto p-2">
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
                            type="button"
                            onMouseEnter={() => setSelectedIndex(globalIdx)}
                            onClick={item.action}
                            className={`flex w-full items-center gap-3 rounded-md px-3 py-2 text-left transition-colors cursor-pointer ${
                              isSelected
                                ? "bg-[var(--chip)] text-[var(--fg)]"
                                : "text-[var(--muted)] hover:bg-[var(--hover)]"
                            }`}
                          >
                            <span className="shrink-0 text-[var(--muted)]">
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
