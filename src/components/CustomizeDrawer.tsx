import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Download, Plus, RotateCcw, Trash2, X } from "lucide-react";
import { usePortfolio } from "@/src/context/PortfolioContext";
import { useBodyScrollLock } from "@/src/hooks/useLenisSmoothScroll";
import type { Project, ProjectCategory } from "@/src/config/site";

type TabId = "profile" | "projects" | "links";

export function CustomizeDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { site, updateSite, resetSite, exportSiteConfig, showToast } =
    usePortfolio();
  const [activeTab, setActiveTab] = useState<TabId>("profile");

  useBodyScrollLock(open);

  const [newTitle, setNewTitle] = useState("");
  const [newSubtitle, setNewSubtitle] = useState("");
  const [newBlurb, setNewBlurb] = useState("");
  const [newStack, setNewStack] = useState("React, Node.js, MongoDB");
  const [newCategory, setNewCategory] = useState<ProjectCategory>("Full Stack");
  const [newStatus, setNewStatus] = useState<Project["status"]>("In Development");
  const [newLiveUrl, setNewLiveUrl] = useState("");
  const [newSourceUrl, setNewSourceUrl] = useState("");

  const handleAddProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newBlurb.trim()) return;

    const project: Project = {
      id: `custom-${Date.now()}`,
      title: newTitle.trim(),
      subtitle: newSubtitle.trim() || "Software Project",
      domain: `${newCategory} Build`,
      blurb: newBlurb.trim(),
      highlights: [newBlurb.trim()],
      story: newBlurb.trim(),
      stack: newStack
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      year: String(new Date().getFullYear()),
      links: {
        live: newLiveUrl.trim() || undefined,
        source: newSourceUrl.trim() || undefined,
      },
      featured: false,
      status: newStatus,
      openToCollaborate: true,
      categories: [newCategory],
    };

    updateSite((prev) => ({
      ...prev,
      projects: [...prev.projects, project],
    }));

    setNewTitle("");
    setNewSubtitle("");
    setNewBlurb("");
    setNewLiveUrl("");
    setNewSourceUrl("");
    showToast(`Added "${project.title}"`);
  };

  const handleRemoveProject = (id: string) => {
    updateSite((prev) => ({
      ...prev,
      projects: prev.projects.filter((p) => p.id !== id),
    }));
    showToast("Removed project");
  };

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
          className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-sm overscroll-none"
        >
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            onWheel={(e) => e.stopPropagation()}
            data-lenis-prevent
            role="dialog"
            aria-modal="true"
            aria-label="Edit portfolio"
            className="flex h-full w-full max-w-md flex-col border-l border-[var(--line-strong)] bg-[var(--bg)] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--line)] px-6 py-4">
              <div>
                <h2 className="font-serif text-[20px] text-[var(--fg)]">
                  Edit Portfolio
                </h2>
                <p className="text-[12px] text-[var(--soft)]">
                  Saves locally in your browser.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close editor"
                className="grid size-8 shrink-0 place-items-center rounded-md border border-[var(--line)] bg-[var(--chip)] text-[var(--muted)] hover:text-[var(--fg)] cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="border-b border-[var(--line)] px-6 py-3">
              <div className="grid grid-cols-3 gap-1 rounded-md border border-[var(--line)] bg-[var(--chip)] p-1">
                {(
                  [
                    { id: "profile", label: "Profile" },
                    { id: "projects", label: "Projects" },
                    { id: "links", label: "Links" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`rounded py-1.5 text-[12px] font-medium transition-colors cursor-pointer ${
                      activeTab === tab.id
                        ? "bg-[var(--fg)] text-[var(--bg)] font-semibold"
                        : "text-[var(--muted)] hover:text-[var(--fg)]"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div
              data-lenis-prevent
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-5 space-y-4"
            >
              {activeTab === "profile" && (
                <>
                  <div>
                    <label
                      htmlFor="edit-name"
                      className="mb-1.5 block text-[12px] text-[var(--muted)]"
                    >
                      Name
                    </label>
                    <input
                      id="edit-name"
                      type="text"
                      value={site.name}
                      onChange={(e) =>
                        updateSite((prev) => ({
                          ...prev,
                          name: e.target.value,
                          firstName: e.target.value.split(" ")[0] || prev.firstName,
                        }))
                      }
                      className="w-full rounded-md border border-[var(--line)] bg-[var(--chip)] px-3 py-2 text-[13px] text-[var(--fg)] focus:border-[var(--line-strong)] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="edit-role"
                      className="mb-1.5 block text-[12px] text-[var(--muted)]"
                    >
                      Role
                    </label>
                    <input
                      id="edit-role"
                      type="text"
                      value={site.role}
                      onChange={(e) =>
                        updateSite((prev) => ({
                          ...prev,
                          role: e.target.value,
                          headlineTitles: [
                            e.target.value,
                            ...prev.headlineTitles.slice(1),
                          ],
                        }))
                      }
                      className="w-full rounded-md border border-[var(--line)] bg-[var(--chip)] px-3 py-2 text-[13px] text-[var(--fg)] focus:border-[var(--line-strong)] focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="edit-location"
                        className="mb-1.5 block text-[12px] text-[var(--muted)]"
                      >
                        Location
                      </label>
                      <input
                        id="edit-location"
                        type="text"
                        value={site.location}
                        onChange={(e) =>
                          updateSite((prev) => ({
                            ...prev,
                            location: e.target.value,
                          }))
                        }
                        className="w-full rounded-md border border-[var(--line)] bg-[var(--chip)] px-3 py-2 text-[13px] text-[var(--fg)] focus:border-[var(--line-strong)] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="edit-cgpa"
                        className="mb-1.5 block text-[12px] text-[var(--muted)]"
                      >
                        CGPA
                      </label>
                      <input
                        id="edit-cgpa"
                        type="text"
                        value={site.education.cgpa}
                        onChange={(e) =>
                          updateSite((prev) => ({
                            ...prev,
                            education: { ...prev.education, cgpa: e.target.value },
                          }))
                        }
                        className="w-full rounded-md border border-[var(--line)] bg-[var(--chip)] px-3 py-2 font-mono text-[13px] text-[var(--fg)] focus:border-[var(--line-strong)] focus:outline-none"
                      />
                    </div>
                  </div>
                </>
              )}

              {activeTab === "projects" && (
                <>
                  <form
                    onSubmit={handleAddProject}
                    className="space-y-3 rounded-lg border border-[var(--line)] bg-[var(--card)] p-4"
                  >
                    <p className="text-[12.5px] font-semibold text-[var(--fg)]">
                      Add Project
                    </p>
                    <input
                      type="text"
                      required
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      placeholder="Project title"
                      className="w-full rounded-md border border-[var(--line)] bg-[var(--chip)] px-3 py-2 text-[13px] text-[var(--fg)] placeholder:text-[var(--soft)] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={newSubtitle}
                      onChange={(e) => setNewSubtitle(e.target.value)}
                      placeholder="Subtitle"
                      className="w-full rounded-md border border-[var(--line)] bg-[var(--chip)] px-3 py-2 text-[13px] text-[var(--fg)] placeholder:text-[var(--soft)] focus:outline-none"
                    />
                    <textarea
                      rows={2}
                      required
                      value={newBlurb}
                      onChange={(e) => setNewBlurb(e.target.value)}
                      placeholder="Description..."
                      className="w-full rounded-md border border-[var(--line)] bg-[var(--chip)] px-3 py-2 text-[13px] text-[var(--fg)] placeholder:text-[var(--soft)] focus:outline-none resize-none"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={newCategory}
                        onChange={(e) =>
                          setNewCategory(e.target.value as ProjectCategory)
                        }
                        className="w-full rounded-md border border-[var(--line)] bg-[var(--chip)] px-3 py-2 text-[12px] text-[var(--fg)] focus:outline-none"
                      >
                        <option value="Full Stack">Full Stack</option>
                        <option value="Mobile">Mobile</option>
                        <option value="AI/ML">AI/ML</option>
                        <option value="Data & Civic">Data &amp; Civic</option>
                        <option value="Frontend">Frontend</option>
                      </select>
                      <select
                        value={newStatus}
                        onChange={(e) =>
                          setNewStatus(e.target.value as Project["status"])
                        }
                        className="w-full rounded-md border border-[var(--line)] bg-[var(--chip)] px-3 py-2 text-[12px] text-[var(--fg)] focus:outline-none"
                      >
                        <option value="In Development">In Development</option>
                        <option value="Live">Live</option>
                        <option value="Open Source">Open Source</option>
                      </select>
                    </div>
                    <input
                      type="text"
                      value={newStack}
                      onChange={(e) => setNewStack(e.target.value)}
                      placeholder="Stack: React, Node.js, MongoDB"
                      className="w-full rounded-md border border-[var(--line)] bg-[var(--chip)] px-3 py-2 text-[12px] text-[var(--fg)] focus:outline-none"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="url"
                        value={newLiveUrl}
                        onChange={(e) => setNewLiveUrl(e.target.value)}
                        placeholder="Live URL"
                        className="w-full rounded-md border border-[var(--line)] bg-[var(--chip)] px-3 py-2 text-[12px] text-[var(--fg)] placeholder:text-[var(--soft)] focus:outline-none"
                      />
                      <input
                        type="url"
                        value={newSourceUrl}
                        onChange={(e) => setNewSourceUrl(e.target.value)}
                        placeholder="GitHub URL"
                        className="w-full rounded-md border border-[var(--line)] bg-[var(--chip)] px-3 py-2 text-[12px] text-[var(--fg)] placeholder:text-[var(--soft)] focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-[var(--fg)] px-4 py-2 text-[12.5px] font-semibold text-[var(--bg)] cursor-pointer"
                    >
                      <Plus className="size-3.5" />
                      <span>Add Project</span>
                    </button>
                  </form>

                  <div className="space-y-2">
                    {site.projects.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between gap-3 rounded-md border border-[var(--line)] bg-[var(--card)] px-3.5 py-2"
                      >
                        <span className="truncate text-[13px] text-[var(--fg)]">
                          {p.title}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveProject(p.id)}
                          aria-label={`Remove ${p.title}`}
                          className="grid size-7 place-items-center rounded text-[var(--soft)] hover:text-[var(--fg)] cursor-pointer"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {activeTab === "links" && (
                <>
                  <div>
                    <label
                      htmlFor="edit-github-user"
                      className="mb-1.5 block text-[12px] text-[var(--muted)]"
                    >
                      GitHub Username
                    </label>
                    <input
                      id="edit-github-user"
                      type="text"
                      value={site.github.username}
                      onChange={(e) => {
                        const username = e.target.value.trim();
                        updateSite((prev) => ({
                          ...prev,
                          github: { username },
                          socials: {
                            ...prev.socials,
                            github: username
                              ? `https://github.com/${username}`
                              : prev.socials.github,
                            githubHandle: username
                              ? `@${username}`
                              : prev.socials.githubHandle,
                          },
                        }));
                      }}
                      className="w-full rounded-md border border-[var(--line)] bg-[var(--chip)] px-3 py-2 font-mono text-[13px] text-[var(--fg)] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="edit-email"
                      className="mb-1.5 block text-[12px] text-[var(--muted)]"
                    >
                      Email
                    </label>
                    <input
                      id="edit-email"
                      type="email"
                      value={site.email}
                      onChange={(e) =>
                        updateSite((prev) => ({ ...prev, email: e.target.value }))
                      }
                      className="w-full rounded-md border border-[var(--line)] bg-[var(--chip)] px-3 py-2 font-mono text-[13px] text-[var(--fg)] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="edit-linkedin"
                      className="mb-1.5 block text-[12px] text-[var(--muted)]"
                    >
                      LinkedIn
                    </label>
                    <input
                      id="edit-linkedin"
                      type="url"
                      value={site.socials.linkedin}
                      onChange={(e) =>
                        updateSite((prev) => ({
                          ...prev,
                          socials: { ...prev.socials, linkedin: e.target.value },
                        }))
                      }
                      className="w-full rounded-md border border-[var(--line)] bg-[var(--chip)] px-3 py-2 font-mono text-[12px] text-[var(--fg)] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="edit-twitter"
                      className="mb-1.5 block text-[12px] text-[var(--muted)]"
                    >
                      X / Twitter
                    </label>
                    <input
                      id="edit-twitter"
                      type="url"
                      value={site.socials.twitter}
                      onChange={(e) => {
                        const url = e.target.value;
                        const match = url.match(/(?:x\.com|twitter\.com)\/([^/?#]+)/i);
                        updateSite((prev) => ({
                          ...prev,
                          socials: {
                            ...prev.socials,
                            twitter: url,
                            twitterHandle: match?.[1]
                              ? `@${match[1]}`
                              : prev.socials.twitterHandle,
                          },
                        }));
                      }}
                      className="w-full rounded-md border border-[var(--line)] bg-[var(--chip)] px-3 py-2 font-mono text-[12px] text-[var(--fg)] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="edit-instagram"
                      className="mb-1.5 block text-[12px] text-[var(--muted)]"
                    >
                      Instagram
                    </label>
                    <input
                      id="edit-instagram"
                      type="url"
                      value={site.socials.instagram}
                      onChange={(e) =>
                        updateSite((prev) => ({
                          ...prev,
                          socials: { ...prev.socials, instagram: e.target.value },
                        }))
                      }
                      className="w-full rounded-md border border-[var(--line)] bg-[var(--chip)] px-3 py-2 font-mono text-[12px] text-[var(--fg)] focus:outline-none"
                    />
                  </div>
                </>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-[var(--line)] bg-[var(--card)] px-6 py-4">
              <button
                type="button"
                onClick={resetSite}
                className="inline-flex items-center gap-1.5 rounded-md border border-[var(--line)] bg-[var(--chip)] px-3 py-1.5 text-[12px] text-[var(--muted)] hover:text-[var(--fg)] cursor-pointer"
              >
                <RotateCcw className="size-3.5" />
                <span>Reset</span>
              </button>
              <button
                type="button"
                onClick={exportSiteConfig}
                className="inline-flex items-center gap-1.5 rounded-md bg-[var(--fg)] px-3.5 py-1.5 text-[12px] font-semibold text-[var(--bg)] cursor-pointer"
              >
                <Download className="size-3.5" />
                <span>Export Config</span>
              </button>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
