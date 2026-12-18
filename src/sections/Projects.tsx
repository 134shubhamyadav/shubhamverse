import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import {
  createColumnHelper,
  createSortedRowModel,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  sortFn_text,
  tableFeatures,
  useTable,
  type SortingState,
} from "@tanstack/react-table";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ArrowUpRight,
  BarChart3,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  GalleryHorizontalEnd,
  LayoutGrid,
  Network,
  Search,
  Star,
  Table2,
  X,
  ZoomIn,
} from "lucide-react";
import { Container, CornerMarks, SectionHeading } from "@/src/components/Layout";
import {
  AdvenzaGraphic,
  BrutalAuditGraphic,
  NegotiAteGraphic,
  NetaLensGraphic,
  RailGridGraphic,
  VoiceKhataGraphic,
} from "@/src/components/EditorialGraphics";
import { ProjectCaseStudySheet } from "@/src/components/ProjectCaseStudySheet";
import {
  BlurReveal,
  SpotlightCard,
  TiltPreview,
} from "@/src/components/MotionPrimitives";

const ArchitectureFlowModal = lazy(() =>
  import("@/src/components/ArchitectureFlowModal").then((m) => ({
    default: m.ArchitectureFlowModal,
  }))
);

const ProjectAnalyticsModal = lazy(() =>
  import("@/src/components/ProjectAnalyticsModal").then((m) => ({
    default: m.ProjectAnalyticsModal,
  }))
);
import { usePortfolio } from "@/src/context/PortfolioContext";
import { useBodyScrollLock } from "@/src/hooks/useLenisSmoothScroll";
import { useDialogA11y } from "@/src/hooks/useDialogA11y";
import type { Project } from "@/src/config/site";

type FilterTab = "All" | "Full Stack" | "Mobile" | "AI/ML";

const FILTER_TABS: FilterTab[] = ["All", "Full Stack", "Mobile", "AI/ML"];

function matchesFilterTab(project: Project, tab: FilterTab): boolean {
  if (tab === "All") return true;
  if (project.categories.includes(tab)) return true;
  const legacy = project.categories as string[];
  if (tab === "Full Stack" && legacy.includes("Fullstack")) return true;
  if (tab === "AI/ML" && legacy.includes("AI & Agents")) return true;
  return false;
}

function ProjectArchitectureDiagram({ projectId }: { projectId: string }) {
  if (projectId === "railgrid-india") return <RailGridGraphic />;
  if (projectId === "voicekhata") return <VoiceKhataGraphic />;
  if (projectId === "brutalaudit") return <BrutalAuditGraphic />;
  if (projectId === "netalens") return <NetaLensGraphic />;
  if (projectId === "advenza") return <AdvenzaGraphic />;
  if (projectId === "negotiate") return <NegotiAteGraphic />;
  return null;
}

const projectTableFeatures = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    text: sortFn_text,
    basic: sortFn_basic,
  },
});

const columnHelper = createColumnHelper<typeof projectTableFeatures, Project>();

function ProjectsIndexTable({
  data,
  onInspectFlow,
  onInspectAnalytics,
  onOpenCaseStudy,
}: {
  data: Project[];
  onInspectFlow: (project: Project) => void;
  onInspectAnalytics: (project: Project) => void;
  onOpenCaseStudy: (project: Project) => void;
}) {
  const [sorting, setSorting] = useState<SortingState>([]);

  const columns = useMemo(
    () =>
      columnHelper.columns([
        columnHelper.accessor("title", {
          header: "Project",
          cell: (info) => {
            const p = info.row.original;
            return (
              <button
                type="button"
                onClick={() => onOpenCaseStudy(p)}
                className="min-w-[190px] text-left group/row cursor-pointer"
              >
                <p className="font-serif text-[16px] leading-snug text-[var(--fg)] underline-offset-4 group-hover/row:underline">
                  {p.title}
                </p>
                <p className="mt-0.5 text-[12px] text-[var(--soft)] line-clamp-1">
                  {p.subtitle}
                </p>
              </button>
            );
          },
        }),
        columnHelper.accessor("domain", {
          header: "Domain",
          cell: (info) => (
            <span className="font-mono text-[11.5px] text-[var(--muted)] whitespace-nowrap">
              {info.getValue()}
            </span>
          ),
        }),
        columnHelper.accessor((row) => row.stack.join(", "), {
          id: "stack",
          header: "Core Stack",
          enableSorting: false,
          cell: (info) => (
            <span className="font-mono text-[11px] text-[var(--soft)]">
              {info.row.original.stack.slice(0, 4).join(" · ")}
            </span>
          ),
        }),
        columnHelper.accessor((row) => row.stars ?? 0, {
          id: "stars",
          header: "Stars",
          cell: (info) => {
            const count = info.getValue();
            return (
              <span className="inline-flex items-center gap-1 font-mono text-[11.5px] text-[var(--muted)]">
                <Star className="size-3 text-[var(--soft)]" />
                <span>{count}</span>
              </span>
            );
          },
        }),
        columnHelper.accessor("status", {
          header: "Status",
          cell: (info) => {
            const p = info.row.original;
            const isDeveloping = p.status === "In Development";
            return (
              <div className="whitespace-nowrap">
                <p
                  className={`font-mono text-[11px] ${
                    isDeveloping
                      ? "font-medium text-[var(--fg)]"
                      : "text-[var(--muted)]"
                  }`}
                >
                  {isDeveloping ? "Developing Phase" : p.status}
                </p>
                {p.openToCollaborate !== false && (
                  <p className="mt-0.5 font-mono text-[10px] text-[var(--soft)]">
                    Open to collaborate
                  </p>
                )}
              </div>
            );
          },
        }),
        columnHelper.display({
          id: "actions",
          header: "Inspect",
          cell: (info) => {
            const p = info.row.original;
            return (
              <div className="flex items-center justify-end gap-2 whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => onInspectAnalytics(p)}
                  className="inline-flex items-center gap-1 rounded border border-[var(--line)] bg-[var(--bg)] px-2 py-1 font-mono text-[10.5px] text-[var(--muted)] transition-colors hover:border-[var(--line-strong)] hover:text-[var(--fg)] cursor-pointer"
                >
                  <BarChart3 className="size-3" />
                  <span>Stats</span>
                </button>
                <button
                  type="button"
                  onClick={() => onInspectFlow(p)}
                  className="inline-flex items-center gap-1 rounded border border-[var(--line-strong)] bg-[var(--chip)] px-2 py-1 font-mono text-[10.5px] text-[var(--fg)] transition-colors hover:bg-[var(--fg)] hover:text-[var(--bg)] cursor-pointer"
                >
                  <Network className="size-3" />
                  <span>Flow</span>
                </button>
                {p.links.source && (
                  <a
                    href={p.links.source}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 px-1.5 py-1 font-mono text-[11px] text-[var(--muted)] transition-colors hover:text-[var(--fg)]"
                  >
                    <span>Code</span>
                    <ArrowUpRight className="size-3" />
                  </a>
                )}
                {p.links.live && (
                  <a
                    href={p.links.live}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 rounded bg-[var(--accent)] px-2 py-1 font-mono text-[10.5px] font-medium text-[var(--accent-fg)] transition-all hover:brightness-110"
                  >
                    <span>Live</span>
                    <ArrowUpRight className="size-3" />
                  </a>
                )}
              </div>
            );
          },
        }),
      ]),
    [onInspectFlow, onInspectAnalytics, onOpenCaseStudy]
  );

  const table = useTable({
    features: projectTableFeatures,
    data,
    columns,
    state: {
      sorting,
    },
    onSortingChange: setSorting,
  });

  const rows = table.getRowModel().rows;

  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--card)]">
      <div className="flex items-center justify-between border-b border-[var(--line)] px-4 py-2.5 font-mono text-[10.5px] text-[var(--soft)]">
        <span>TANSTACK TABLE · SORTABLE REPOSITORY INDEX</span>
        <span>{rows.length} MATCHING SYSTEMS</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr
                key={headerGroup.id}
                className="border-b border-[var(--line)] bg-[var(--chip)]/60"
              >
                {headerGroup.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  const sorted = header.column.getIsSorted();
                  return (
                    <th
                      key={header.id}
                      className={`px-4 py-3 font-mono text-[10.5px] font-medium tracking-[0.08em] uppercase text-[var(--soft)] ${
                        header.id === "actions" ? "text-right" : ""
                      }`}
                    >
                      {canSort ? (
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className="inline-flex items-center gap-1 transition-colors hover:text-[var(--fg)] cursor-pointer"
                        >
                          <table.FlexRender header={header} />
                          {sorted === "asc" ? (
                            <ArrowUp className="size-3 text-[var(--fg)]" />
                          ) : sorted === "desc" ? (
                            <ArrowDown className="size-3 text-[var(--fg)]" />
                          ) : (
                            <ArrowUpDown className="size-3 opacity-50" />
                          )}
                        </button>
                      ) : (
                        <table.FlexRender header={header} />
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-[var(--line)]">
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-4 py-12 text-center font-mono text-[12px] text-[var(--soft)]"
                >
                  No repositories match that query.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr
                  key={row.id}
                  className="transition-colors hover:bg-[var(--hover)]"
                >
                  {row.getAllCells().map((cell) => (
                    <td key={cell.id} className="px-4 py-3.5 align-middle">
                      <table.FlexRender cell={cell} />
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function Projects({
  isSearchable = false,
  onAskAI,
  onCollaborate,
}: {
  isSearchable?: boolean;
  onAskAI?: (prompt: string) => void;
  onCollaborate?: (project: Project) => void;
}) {
  const { site, navigate } = usePortfolio();
  const [selectedCategory, setSelectedCategory] = useState<FilterTab>("All");
  const [viewMode, setViewMode] = useState<"showcase" | "gallery" | "table">("showcase");
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [galleryDirection, setGalleryDirection] = useState<1 | -1>(1);
  const [query, setQuery] = useState("");
  const [showAllOnHome, setShowAllOnHome] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [lightboxProject, setLightboxProject] = useState<Project | null>(null);
  const [lightboxDirection, setLightboxDirection] = useState<1 | -1>(1);
  const [flowProject, setFlowProject] = useState<Project | null>(null);
  const [analyticsModal, setAnalyticsModal] = useState<{
    open: boolean;
    projectId: string | null;
  }>({ open: false, projectId: null });
  const [caseStudyProject, setCaseStudyProject] = useState<Project | null>(null);
  const lightboxRef = useRef<HTMLDivElement>(null);
  const lightboxCloseBtnRef = useRef<HTMLButtonElement>(null);

  useBodyScrollLock(Boolean(lightboxProject));
  useDialogA11y(
    Boolean(lightboxProject),
    lightboxRef,
    () => setLightboxProject(null),
    lightboxCloseBtnRef
  );

  const tabCounts = useMemo(() => {
    const counts: Record<FilterTab, number> = {
      All: site.projects.length,
      "Full Stack": 0,
      Mobile: 0,
      "AI/ML": 0,
    };
    for (const project of site.projects) {
      if (matchesFilterTab(project, "Full Stack")) counts["Full Stack"] += 1;
      if (matchesFilterTab(project, "Mobile")) counts.Mobile += 1;
      if (matchesFilterTab(project, "AI/ML")) counts["AI/ML"] += 1;
    }
    return counts;
  }, [site.projects]);

  const filtered = useMemo(() => {
    return site.projects.filter((project) => {
      if (!matchesFilterTab(project, selectedCategory)) return false;
      const q = query.trim().toLowerCase();
      if (!q) return true;
      return (
        project.title.toLowerCase().includes(q) ||
        project.subtitle.toLowerCase().includes(q) ||
        project.domain.toLowerCase().includes(q) ||
        project.blurb.toLowerCase().includes(q) ||
        project.stack.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [site.projects, selectedCategory, query]);

  const lightboxGallery = useMemo(
    () => filtered.filter((p) => Boolean(p.image)),
    [filtered]
  );

  const lightboxIndex = useMemo(() => {
    if (!lightboxProject) return -1;
    return lightboxGallery.findIndex((p) => p.id === lightboxProject.id);
  }, [lightboxGallery, lightboxProject]);

  const stepLightbox = (dir: 1 | -1) => {
    if (lightboxGallery.length <= 1 || lightboxIndex < 0) return;
    setLightboxDirection(dir);
    const nextIdx =
      (lightboxIndex + dir + lightboxGallery.length) % lightboxGallery.length;
    setLightboxProject(lightboxGallery[nextIdx]);
  };

  useEffect(() => {
    setGalleryIndex(0);
  }, [selectedCategory, query]);

  useEffect(() => {
    if (!lightboxProject) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxProject(null);
      if (e.key === "ArrowRight") stepLightbox(1);
      if (e.key === "ArrowLeft") stepLightbox(-1);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxProject, lightboxIndex, lightboxGallery]);

  const safeGalleryIndex =
    filtered.length > 0 ? galleryIndex % filtered.length : 0;
  const activeGalleryProject =
    filtered.length > 0 ? filtered[safeGalleryIndex] : null;

  const stepGallery = (dir: 1 | -1) => {
    if (filtered.length <= 1) return;
    setGalleryDirection(dir);
    setGalleryIndex((prev) => (prev + dir + filtered.length) % filtered.length);
  };

  return (
    <section aria-label="Projects" className="py-12 sm:py-16">
      <Container>
        <SectionHeading
          id="projects"
          index="01"
          subtitle="GitHub & Production Systems"
          title="Shipped Projects"
          aside={
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setAnalyticsModal({ open: true, projectId: null })}
                className="inline-flex items-center gap-1.5 rounded-md border border-[var(--line-strong)] bg-[var(--card)] px-2.5 py-1 font-mono text-[11px] text-[var(--fg)] transition-colors hover:bg-[var(--hover)] whitespace-nowrap cursor-pointer"
              >
                <BarChart3 className="size-3.5 text-[var(--muted)]" />
                <span>Repo Analytics</span>
              </button>
              <button
                type="button"
                onClick={() => setFlowProject(filtered[0] ?? site.projects[0] ?? null)}
                className="inline-flex items-center gap-1.5 rounded-md border border-[var(--line-strong)] bg-[var(--card)] px-2.5 py-1 font-mono text-[11px] text-[var(--fg)] transition-colors hover:bg-[var(--hover)] whitespace-nowrap cursor-pointer"
              >
                <Network className="size-3.5 text-[var(--muted)]" />
                <span>Architecture Explorer</span>
              </button>
              {!isSearchable ? (
                <button
                  type="button"
                  onClick={() => navigate("projects")}
                  className="inline-flex items-center gap-1 font-mono text-[11.5px] text-[var(--muted)] transition-colors hover:text-[var(--fg)] cursor-pointer"
                >
                  <span>Full Archive ({site.projects.length})</span>
                  <ArrowUpRight className="size-3.5" />
                </button>
              ) : (
                <span className="font-mono text-[11.5px] text-[var(--soft)]">
                  {filtered.length} of {site.projects.length}
                </span>
              )}
            </div>
          }
        />

        {/* Interactive Category Filter Tabs (All, Full Stack, Mobile, AI/ML) + View Toggle */}
        <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div
            role="tablist"
            aria-label="Filter repositories by category"
            className="inline-flex flex-wrap items-center gap-1 self-start rounded-lg border border-[var(--line)] bg-[var(--card)] p-1"
          >
            {FILTER_TABS.map((category) => {
              const active = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(category)}
                  className={`relative inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-mono text-[11.5px] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? "text-[var(--accent-fg)] font-medium"
                      : "text-[var(--muted)] hover:text-[var(--fg)]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="projects-filter-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-md bg-[var(--accent)] shadow-sm"
                    />
                  )}
                  <span className="relative z-10">{category}</span>
                  <span
                    className={`relative z-10 text-[10px] tabular-nums ${
                      active ? "text-[var(--accent-fg)]/80" : "text-[var(--soft)]"
                    }`}
                  >
                    {tabCounts[category]}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {(isSearchable || viewMode === "table") && (
              <div className="relative w-full sm:w-56">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-[var(--soft)]" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter by stack or name..."
                  className="w-full rounded-md border border-[var(--line)] bg-[var(--card)] py-1.5 pr-3 pl-9 text-[12.5px] text-[var(--fg)] placeholder:text-[var(--soft)] focus:border-[var(--line-strong)] focus:outline-none"
                />
              </div>
            )}

            {/* Showcase vs Interactive Swipe Gallery vs TanStack Table Spring Toggle */}
            <div className="inline-flex items-center rounded-md border border-[var(--line)] bg-[var(--card)] p-0.5">
              <button
                type="button"
                onClick={() => setViewMode("showcase")}
                className={`relative inline-flex items-center gap-1.5 rounded px-2.5 py-1 font-mono text-[11px] transition-colors cursor-pointer ${
                  viewMode === "showcase"
                    ? "text-[var(--accent-fg)] font-medium"
                    : "text-[var(--muted)] hover:text-[var(--fg)]"
                }`}
              >
                {viewMode === "showcase" && (
                  <motion.span
                    layoutId="projects-view-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded bg-[var(--accent)]"
                  />
                )}
                <LayoutGrid className="relative z-10 size-3" />
                <span className="relative z-10">Showcase</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("gallery")}
                className={`relative inline-flex items-center gap-1.5 rounded px-2.5 py-1 font-mono text-[11px] transition-colors cursor-pointer ${
                  viewMode === "gallery"
                    ? "text-[var(--accent-fg)] font-medium"
                    : "text-[var(--muted)] hover:text-[var(--fg)]"
                }`}
              >
                {viewMode === "gallery" && (
                  <motion.span
                    layoutId="projects-view-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded bg-[var(--accent)]"
                  />
                )}
                <GalleryHorizontalEnd className="relative z-10 size-3" />
                <span className="relative z-10">Swipe Gallery</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={`relative inline-flex items-center gap-1.5 rounded px-2.5 py-1 font-mono text-[11px] transition-colors cursor-pointer ${
                  viewMode === "table"
                    ? "text-[var(--accent-fg)] font-medium"
                    : "text-[var(--muted)] hover:text-[var(--fg)]"
                }`}
              >
                {viewMode === "table" && (
                  <motion.span
                    layoutId="projects-view-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded bg-[var(--accent)]"
                  />
                )}
                <Table2 className="relative z-10 size-3" />
                <span className="relative z-10">Index Table</span>
              </button>
            </div>
          </div>
        </div>

        {/* View Content: TanStack Index Table OR Interactive Swipe Gallery OR Asymmetric Case Study Grid */}
        {viewMode === "table" ? (
          <ProjectsIndexTable
            data={filtered}
            onInspectFlow={(p) => setFlowProject(p)}
            onInspectAnalytics={(p) =>
              setAnalyticsModal({ open: true, projectId: p.id })
            }
            onOpenCaseStudy={(p) => setCaseStudyProject(p)}
          />
        ) : viewMode === "gallery" && activeGalleryProject ? (
          <div className="space-y-4">
            <div className="relative overflow-hidden rounded-2xl border border-[var(--line-strong)] bg-[var(--card)] surface-elevated">
              <CornerMarks />
              <div className="flex items-center justify-between border-b border-[var(--line)] bg-[var(--bg)]/70 px-4 py-2.5 font-mono text-[11px] text-[var(--soft)] sm:px-6">
                <span>
                  INTERACTIVE GALLERY ·{" "}
                  <strong className="text-[var(--fg)]">
                    {String(safeGalleryIndex + 1).padStart(2, "0")}
                  </strong>{" "}
                  / {String(filtered.length).padStart(2, "0")}
                </span>
                <div className="flex items-center gap-1.5">
                  <span className="mr-1 hidden text-[10px] sm:inline">
                    Drag or swipe card
                  </span>
                  <button
                    type="button"
                    onClick={() => stepGallery(-1)}
                    aria-label="Previous project"
                    className="inline-flex size-8 items-center justify-center rounded-md border border-[var(--line)] bg-[var(--card)] text-[var(--muted)] transition-all hover:border-[var(--line-strong)] hover:text-[var(--fg)] active:scale-90 cursor-pointer"
                  >
                    <ChevronLeft className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => stepGallery(1)}
                    aria-label="Next project"
                    className="inline-flex size-8 items-center justify-center rounded-md border border-[var(--line)] bg-[var(--card)] text-[var(--muted)] transition-all hover:border-[var(--line-strong)] hover:text-[var(--fg)] active:scale-90 cursor-pointer"
                  >
                    <ChevronRight className="size-4" />
                  </button>
                </div>
              </div>

              <div className="overflow-hidden">
                <AnimatePresence mode="wait" custom={galleryDirection}>
                  <motion.div
                    key={activeGalleryProject.id}
                    custom={galleryDirection}
                    drag="x"
                    dragDirectionLock
                    dragConstraints={{ left: 0, right: 0 }}
                    dragElastic={0.28}
                    onDragEnd={(_event, info) => {
                      if (info.offset.x < -56 || info.velocity.x < -320) {
                        stepGallery(1);
                      } else if (info.offset.x > 56 || info.velocity.x > 320) {
                        stepGallery(-1);
                      }
                    }}
                    initial={{ opacity: 0, x: galleryDirection * 42 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: galleryDirection * -42 }}
                    transition={{ type: "spring", stiffness: 360, damping: 32 }}
                    className="grid grid-cols-1 touch-pan-y cursor-grab active:cursor-grabbing lg:grid-cols-12"
                  >
                    <div className="border-b border-[var(--line)] bg-[var(--chip)] p-4 sm:p-6 lg:col-span-7 lg:border-r lg:border-b-0">
                      {activeGalleryProject.image && (
                        <button
                          type="button"
                          onClick={() => setLightboxProject(activeGalleryProject)}
                          aria-label={`Inspect ${activeGalleryProject.title} full screen`}
                          className={`group/gimg relative block aspect-[16/10] w-full overflow-hidden rounded-xl border border-[var(--line)] active:scale-[0.988] transition-transform cursor-zoom-in ${
                            activeGalleryProject.imageOrientation === "portrait"
                              ? "bg-gradient-to-br from-[#eef4ff] via-[#f8fafc] to-[#e6f0ff] dark:from-[#161b26] dark:via-[#12151d] dark:to-[#1a2232]"
                              : "bg-[var(--bg)]"
                          }`}
                        >
                          {activeGalleryProject.imageOrientation === "portrait" ? (
                            <div className="flex h-full w-full items-center justify-center p-3">
                              <div className="h-full overflow-hidden rounded-[14px] border border-black/10 bg-white shadow-lg dark:border-white/15">
                                <img
                                  src={activeGalleryProject.image}
                                  alt={activeGalleryProject.title}
                                  draggable={false}
                                  className="h-full w-auto object-contain select-none"
                                />
                              </div>
                            </div>
                          ) : (
                            <img
                              src={activeGalleryProject.image}
                              alt={activeGalleryProject.title}
                              draggable={false}
                              className={`h-full w-full object-cover select-none ${
                                activeGalleryProject.id === "railgrid-india"
                                  ? "object-top"
                                  : "object-center"
                              }`}
                            />
                          )}
                          <span className="pointer-events-none absolute right-2.5 bottom-2.5 inline-flex items-center gap-1 rounded border border-[var(--line-strong)] bg-[var(--bg)]/90 px-2 py-0.5 font-mono text-[10px] text-[var(--fg)] shadow-sm backdrop-blur-sm">
                            <ZoomIn className="size-2.5" />
                            <span>Inspect</span>
                          </span>
                        </button>
                      )}
                    </div>

                    <div className="flex flex-col justify-between p-5 sm:p-7 lg:col-span-5">
                      <div>
                        <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-[var(--soft)]">
                          <span className="text-[var(--accent)] font-medium">
                            {activeGalleryProject.domain}
                          </span>
                          <span>
                            {activeGalleryProject.status === "In Development"
                              ? "Developing Phase"
                              : activeGalleryProject.status}{" "}
                            · {activeGalleryProject.year}
                          </span>
                        </div>
                        <h3 className="mt-2.5 font-serif text-[26px] sm:text-[30px] leading-tight text-[var(--fg)]">
                          {activeGalleryProject.title}
                        </h3>
                        <p className="mt-1 font-mono text-[11.5px] text-[var(--muted)]">
                          {activeGalleryProject.subtitle}
                        </p>
                        <p className="mt-3.5 text-[14px] leading-relaxed text-[var(--muted)]">
                          {activeGalleryProject.blurb}
                        </p>
                        <p className="mt-4 font-mono text-[11px] text-[var(--soft)]">
                          {activeGalleryProject.stack.join(" · ")}
                        </p>
                      </div>

                      <div className="mt-6 flex flex-wrap items-center justify-between gap-2.5 border-t border-[var(--line)] pt-4">
                        <div className="flex flex-wrap items-center gap-3">
                          <button
                            type="button"
                            onClick={() => setCaseStudyProject(activeGalleryProject)}
                            className="font-mono text-[11.5px] text-[var(--fg)] underline decoration-[var(--line-strong)] underline-offset-4 active:opacity-70 cursor-pointer"
                          >
                            Case Study
                          </button>
                          <button
                            type="button"
                            onClick={() => setFlowProject(activeGalleryProject)}
                            className="inline-flex items-center gap-1 font-mono text-[11.5px] text-[var(--muted)] hover:text-[var(--fg)] active:opacity-70 cursor-pointer"
                          >
                            <Network className="size-3.5" />
                            <span>Flow</span>
                          </button>
                        </div>
                        <div className="flex items-center gap-3">
                          {activeGalleryProject.links.source && (
                            <a
                              href={activeGalleryProject.links.source}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-mono text-[11.5px] text-[var(--muted)] hover:text-[var(--fg)]"
                            >
                              <span>GitHub</span>
                              <ArrowUpRight className="size-3.5" />
                            </a>
                          )}
                          {activeGalleryProject.links.live && (
                            <a
                              href={activeGalleryProject.links.live}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-md bg-[var(--accent)] px-3 py-1.5 font-mono text-[11px] font-medium text-[var(--accent-fg)] active:scale-95 transition-transform"
                            >
                              <span>Live</span>
                              <ArrowUpRight className="size-3" />
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>

            {/* Tactile Project Jump Strip */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 hide-scrollbar">
              {filtered.map((proj, idx) => {
                const isActive = idx === safeGalleryIndex;
                return (
                  <button
                    key={proj.id}
                    type="button"
                    onClick={() => {
                      setGalleryDirection(idx >= safeGalleryIndex ? 1 : -1);
                      setGalleryIndex(idx);
                    }}
                    className={`shrink-0 rounded-lg border px-3 py-1.5 font-mono text-[11px] transition-all active:scale-95 cursor-pointer ${
                      isActive
                        ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)] font-medium shadow-sm"
                        : "border-[var(--line)] bg-[var(--card)] text-[var(--muted)] hover:border-[var(--line-strong)] hover:text-[var(--fg)]"
                    }`}
                  >
                    0{idx + 1} · {proj.title}
                  </button>
                );
              })}
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-xl border border-[var(--line)] bg-[var(--card)] py-16 text-center font-mono text-[12.5px] text-[var(--soft)]">
            No projects match that filter.
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 xl:gap-7">
              {(isSearchable || selectedCategory !== "All" || showAllOnHome
                ? filtered
                : filtered.slice(0, 4)
              ).map((project, idx) => {
              const isFlagship =
                filtered.length > 1 &&
                (idx === 0 || (idx === 1 && project.status === "Live"));
              const isReversedSpread = isFlagship && idx === 1;
              const isExpanded = expandedId === project.id;
              const hasDiagram = Boolean(
                [
                  "railgrid-india",
                  "voicekhata",
                  "brutalaudit",
                  "netalens",
                  "advenza",
                  "negotiate",
                ].includes(project.id)
              );

              return (
                <BlurReveal
                  key={project.id}
                  delay={Math.min(idx * 0.05, 0.25)}
                  className={isFlagship ? "lg:col-span-2" : ""}
                >
                  <SpotlightCard className="surface-elevated touch-card group relative flex h-full flex-col overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--card)] transition-colors duration-200 hover:border-[var(--line-strong)]">
                    <CornerMarks />

                    <div
                      className={`grid flex-1 ${
                        isFlagship
                          ? "grid-cols-1 lg:grid-cols-12"
                          : "grid-cols-1"
                      }`}
                    >
                      {/* Visual Preview Column */}
                      <div
                        className={`relative overflow-hidden border-b border-[var(--line)] bg-[var(--chip)] p-4 sm:p-5 ${
                          isFlagship
                            ? isReversedSpread
                              ? "lg:col-span-6 lg:order-2 lg:border-l lg:border-b-0 flex flex-col justify-between gap-4"
                              : "lg:col-span-6 lg:order-1 lg:border-r lg:border-b-0 flex flex-col justify-between gap-4"
                            : ""
                        }`}
                      >
                        {project.image && (
                          <TiltPreview>
                            <button
                              type="button"
                              onClick={() => setLightboxProject(project)}
                              aria-label={`Inspect ${project.title} preview`}
                              className={`group/img relative block aspect-[16/10] w-full overflow-hidden rounded-lg border border-[var(--line)] cursor-zoom-in ${
                                project.imageOrientation === "portrait"
                                  ? "bg-gradient-to-br from-[#eef4ff] via-[#f8fafc] to-[#e6f0ff] dark:from-[#161b26] dark:via-[#12151d] dark:to-[#1a2232]"
                                  : "bg-[var(--bg)]"
                              }`}
                            >
                              {project.imageOrientation === "portrait" ? (
                                <div className="flex h-full w-full items-center justify-center p-2.5 sm:p-3">
                                  <div className="h-full overflow-hidden rounded-[14px] border border-black/10 bg-white shadow-lg transition-transform duration-500 ease-out group-hover/img:scale-[1.03] dark:border-white/15">
                                    <img
                                      src={project.image}
                                      alt={`${project.title} mobile app preview`}
                                      loading="lazy"
                                      className="h-full w-auto object-contain"
                                    />
                                  </div>
                                </div>
                              ) : (
                                <img
                                  src={project.image}
                                  alt={`${project.title} live interface preview`}
                                  loading="lazy"
                                  className={`h-full w-full object-cover ${
                                    project.id === "railgrid-india"
                                      ? "object-top"
                                      : "object-center"
                                  } ${
                                    project.imageOrientation === "landscape"
                                      ? "transition-transform duration-500 ease-out group-hover/img:scale-[1.03]"
                                      : "grayscale-[32%] contrast-[1.03] transition-all duration-500 ease-out group-hover/img:grayscale-0 group-hover/img:scale-[1.03]"
                                  }`}
                                />
                              )}
                              <span className="pointer-events-none absolute right-2.5 bottom-2.5 inline-flex items-center gap-1 rounded border border-[var(--line-strong)] bg-[var(--bg)]/90 px-2 py-0.5 font-mono text-[10px] text-[var(--fg)] shadow-sm backdrop-blur-sm transition-opacity duration-200 sm:opacity-85 sm:group-hover/img:opacity-100">
                                <ZoomIn className="size-2.5" />
                                <span>Inspect</span>
                              </span>
                            </button>
                          </TiltPreview>
                        )}

                        {/* Bespoke Architectural SVG System Graphic */}
                        {hasDiagram && (
                          <div className="mt-4 rounded-lg border border-[var(--line)] bg-[var(--bg)]/85 px-3 py-2.5 bg-dot-matrix">
                            <ProjectArchitectureDiagram projectId={project.id} />
                          </div>
                        )}
                      </div>

                      {/* Editorial Spec & Story Column */}
                      <div
                        className={`flex flex-col justify-between p-6 sm:p-7 ${
                          isFlagship
                            ? isReversedSpread
                              ? "lg:col-span-6 lg:order-1"
                              : "lg:col-span-6 lg:order-2"
                            : ""
                        }`}
                      >
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[var(--soft)]">
                            <span>
                              <span className="font-semibold text-[var(--accent)]">
                                0{idx + 1}
                              </span>{" "}
                              · {project.domain}
                            </span>
                            <div className="flex items-center gap-2.5">
                              {typeof project.stars === "number" &&
                                project.stars > 0 && (
                                  <span className="inline-flex items-center gap-1 text-[var(--muted)]">
                                    <Star className="size-3" />
                                    <span>{project.stars}</span>
                                  </span>
                                )}
                              <span
                                className={
                                  project.status === "In Development"
                                    ? "font-medium text-[var(--fg)]"
                                    : undefined
                                }
                              >
                                {project.status === "In Development"
                                  ? "Developing Phase"
                                  : project.status}
                              </span>
                              <span>·</span>
                              <span>{project.year}</span>
                            </div>
                          </div>

                          <h3 className="mt-3 font-serif text-[26px] sm:text-[30px] leading-tight tracking-tight text-[var(--fg)]">
                            {project.title}
                          </h3>
                          <p className="mt-1 font-mono text-[12px] text-[var(--muted)]">
                            {project.subtitle}
                          </p>

                          <p className="mt-4 text-[14px] leading-relaxed text-[var(--muted)]">
                            {project.blurb}
                          </p>

                          {/* Clean inline stack list */}
                          <p className="mt-5 font-mono text-[11.5px] text-[var(--soft)]">
                            {project.stack.join("  ·  ")}
                          </p>

                          {/* Quiet unboxed collaboration note */}
                          {project.openToCollaborate !== false && (
                            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--line)]/70 pt-3 font-mono text-[11px]">
                              <span className="text-[var(--soft)]">
                                Open to collaborate
                                {project.status === "In Development"
                                  ? " · Active developing phase"
                                  : " · PRs & co-building welcome"}
                              </span>
                              {onCollaborate && (
                                <button
                                  type="button"
                                  onClick={() => onCollaborate(project)}
                                  className="inline-flex items-center gap-1 text-[var(--fg)] underline decoration-[var(--line-strong)] underline-offset-4 transition-opacity hover:opacity-75 whitespace-nowrap cursor-pointer"
                                >
                                  <span>Collaborate</span>
                                  <ArrowUpRight className="size-3" />
                                </button>
                              )}
                            </div>
                          )}

                          {/* Expandable Architecture Notes */}
                          <AnimatePresence initial={false}>
                            {isExpanded && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: "auto", opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{
                                  duration: 0.24,
                                  ease: [0.16, 1, 0.3, 1],
                                }}
                                className="overflow-hidden"
                              >
                                <div className="mt-5 space-y-3 border-t border-[var(--line)] pt-4">
                                  <p className="text-[13.5px] leading-relaxed text-[var(--muted)]">
                                    {project.story}
                                  </p>
                                  <ul className="space-y-1.5 text-[13px] text-[var(--fg)]/85">
                                    {project.highlights.map((h) => (
                                      <li
                                        key={h}
                                        className="flex items-start gap-2"
                                      >
                                        <span className="mt-2 size-1 shrink-0 rounded-full bg-[var(--soft)]" />
                                        <span>{h}</span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>

                        {/* Card Footer Actions */}
                        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] pt-4">
                          <div className="flex flex-wrap items-center gap-3.5">
                            <button
                              type="button"
                              onClick={() => setCaseStudyProject(project)}
                              className="inline-flex items-center gap-1 font-mono text-[11.5px] text-[var(--fg)] underline decoration-[var(--line-strong)] underline-offset-4 transition-opacity hover:opacity-75 cursor-pointer"
                            >
                              <span>Case Study</span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                setAnalyticsModal({ open: true, projectId: project.id })
                              }
                              className="inline-flex items-center gap-1.5 font-mono text-[11.5px] text-[var(--muted)] transition-colors hover:text-[var(--fg)] whitespace-nowrap cursor-pointer"
                            >
                              <BarChart3 className="size-3.5" />
                              <span>Analytics</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setFlowProject(project)}
                              className="inline-flex items-center gap-1.5 font-mono text-[11.5px] text-[var(--muted)] transition-colors hover:text-[var(--fg)] whitespace-nowrap cursor-pointer"
                            >
                              <Network className="size-3.5" />
                              <span>System Flow</span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                setExpandedId(isExpanded ? null : project.id)
                              }
                              className="inline-flex items-center gap-1 font-mono text-[11.5px] text-[var(--muted)] transition-colors hover:text-[var(--fg)] cursor-pointer"
                            >
                              <span>{isExpanded ? "Hide Notes" : "Notes"}</span>
                              <ChevronDown
                                className={`size-3.5 transition-transform duration-200 ${
                                  isExpanded ? "rotate-180" : ""
                                }`}
                              />
                            </button>
                          </div>

                          <div className="flex items-center gap-4">
                            {project.links.source && (
                              <a
                                href={project.links.source}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-mono text-[11.5px] text-[var(--muted)] transition-colors hover:text-[var(--fg)]"
                              >
                                <span>GitHub</span>
                                <ArrowUpRight className="size-3.5" />
                              </a>
                            )}
                            {project.links.live && (
                              <a
                                href={project.links.live}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 rounded-md bg-[var(--accent)] px-3 py-1.5 font-mono text-[11px] font-medium text-[var(--accent-fg)] shadow-sm transition-all hover:brightness-110"
                              >
                                <span>Live Demo</span>
                                <ArrowUpRight className="size-3" />
                              </a>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </SpotlightCard>
                </BlurReveal>
              );
            })}
            </div>
            {!isSearchable &&
              selectedCategory === "All" &&
              filtered.length > 4 && (
                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--line)] bg-[var(--card)]/80 px-4 py-3 sm:px-5">
                  <span className="font-mono text-[11.5px] tabular-nums text-[var(--muted)]">
                    {showAllOnHome
                      ? `Showing all ${filtered.length} systems`
                      : `Showing top 4 of ${filtered.length} systems to save scroll time`}
                  </span>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setShowAllOnHome((prev) => !prev)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[var(--line-strong)] bg-[var(--bg)] px-3 py-1.5 font-mono text-[11px] font-medium text-[var(--fg)] transition-colors hover:bg-[var(--hover)] cursor-pointer"
                    >
                      <span>
                        {showAllOnHome
                          ? "Show Featured (4)"
                          : `Show Remaining ${filtered.length - 4}`}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode("table")}
                      className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent)] px-3 py-1.5 font-mono text-[11px] font-medium text-[var(--accent-fg)] transition-all hover:brightness-110 cursor-pointer"
                    >
                      <Table2 className="size-3" />
                      <span>Compact Table ({filtered.length})</span>
                    </button>
                  </div>
                </div>
              )}
          </>
        )}

        {selectedCategory === "Mobile" && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] pt-4 font-mono text-[11.5px] text-[var(--muted)]">
            <span>
              Also delivered 4 native Android apps (Java, XML, Firebase, Room DB) during the Bright Hub internship.
            </span>
            <button
              type="button"
              onClick={() => navigate("home", "background")}
              className="inline-flex items-center gap-1 text-[var(--fg)] underline decoration-[var(--line-strong)] underline-offset-4 transition-opacity hover:opacity-75 whitespace-nowrap cursor-pointer"
            >
              <span>View Android Internship</span>
              <ArrowUpRight className="size-3.5" />
            </button>
          </div>
        )}
      </Container>

      {/* Interactive React Flow Architecture Explorer Modal (lazy-loaded on demand) */}
      {flowProject && (
        <Suspense fallback={null}>
          <ArchitectureFlowModal
            project={flowProject}
            projects={site.projects}
            onSelectProject={(next) => setFlowProject(next)}
            onClose={() => setFlowProject(null)}
          />
        </Suspense>
      )}

      {/* Interactive Recharts Repository & Commit Frequency Analytics Modal (lazy-loaded on demand) */}
      {analyticsModal.open && (
        <Suspense fallback={null}>
          <ProjectAnalyticsModal
            open={analyticsModal.open}
            initialProjectId={analyticsModal.projectId}
            projects={site.projects}
            onClose={() => setAnalyticsModal({ open: false, projectId: null })}
          />
        </Suspense>
      )}

      {/* Swiss Editorial Deep-Dive Case Study Sheet */}
      <ProjectCaseStudySheet
        project={caseStudyProject}
        onClose={() => setCaseStudyProject(null)}
        onOpenFlow={(p) => setFlowProject(p)}
        onInspectImage={(p) => setLightboxProject(p)}
        onAskAI={onAskAI}
        onCollaborate={onCollaborate}
      />

      {/* Spring Lightbox Preview (Portaled to document.body for guaranteed viewport anchoring) */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {lightboxProject && lightboxProject.image && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16 }}
                onClick={() => setLightboxProject(null)}
                data-lenis-prevent
                className="fixed inset-0 z-[90] flex items-center justify-center bg-black/82 p-3 sm:p-6 backdrop-blur-md overscroll-none"
              >
                <motion.div
                  ref={lightboxRef}
                  tabIndex={-1}
                  initial={{ opacity: 0, scale: 0.96, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: 10 }}
                  transition={{ type: "spring", stiffness: 360, damping: 28 }}
                  onClick={(e) => e.stopPropagation()}
                  role="dialog"
                  aria-modal="true"
                  aria-label={`${lightboxProject.title} preview`}
                  className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[var(--line-strong)] bg-[var(--bg)] shadow-2xl focus:outline-none"
                >
                  <div className="flex shrink-0 items-center justify-between gap-4 border-b border-[var(--line)] bg-[var(--card)] px-5 py-3.5">
                    <div className="min-w-0">
                      <p className="truncate font-serif text-[19px] leading-snug text-[var(--fg)]">
                        {lightboxProject.title}
                      </p>
                      <p className="truncate font-mono text-[11px] text-[var(--soft)]">
                        {lightboxProject.subtitle}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {lightboxProject.links.live && (
                        <a
                          href={lightboxProject.links.live}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hidden sm:inline-flex items-center gap-1 rounded-md bg-[var(--accent)] px-2.5 py-1.5 font-mono text-[11px] font-medium text-[var(--accent-fg)] transition-all hover:brightness-110"
                        >
                          <span>Live Demo</span>
                          <ArrowUpRight className="size-3" />
                        </a>
                      )}
                      <a
                        href={lightboxProject.image}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hidden sm:inline-flex items-center gap-1 rounded-md border border-[var(--line)] bg-[var(--bg)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--muted)] transition-colors hover:border-[var(--line-strong)] hover:text-[var(--fg)]"
                      >
                        <span>Open Full Image</span>
                        <ArrowUpRight className="size-3" />
                      </a>
                      <button
                        ref={lightboxCloseBtnRef}
                        type="button"
                        onClick={() => setLightboxProject(null)}
                        aria-label="Close preview"
                        className="inline-flex size-8 items-center justify-center rounded-md border border-[var(--line)] text-[var(--muted)] transition-colors hover:border-[var(--line-strong)] hover:bg-[var(--hover)] hover:text-[var(--fg)] cursor-pointer"
                      >
                        <X className="size-4" />
                      </button>
                    </div>
                  </div>
                  <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-[var(--chip)] p-3 sm:p-5">
                    {lightboxGallery.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={() => stepLightbox(-1)}
                          aria-label="Previous project image"
                          className="absolute left-2.5 sm:left-4 z-20 inline-flex size-9 items-center justify-center rounded-full border border-[var(--line-strong)] bg-[var(--bg)]/88 text-[var(--fg)] shadow-md backdrop-blur-md transition-transform hover:scale-105 active:scale-90 cursor-pointer"
                        >
                          <ChevronLeft className="size-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => stepLightbox(1)}
                          aria-label="Next project image"
                          className="absolute right-2.5 sm:right-4 z-20 inline-flex size-9 items-center justify-center rounded-full border border-[var(--line-strong)] bg-[var(--bg)]/88 text-[var(--fg)] shadow-md backdrop-blur-md transition-transform hover:scale-105 active:scale-90 cursor-pointer"
                        >
                          <ChevronRight className="size-4" />
                        </button>
                      </>
                    )}
                    <AnimatePresence mode="wait" custom={lightboxDirection}>
                      <motion.div
                        key={lightboxProject.id}
                        custom={lightboxDirection}
                        drag={lightboxGallery.length > 1 ? "x" : false}
                        dragConstraints={{ left: 0, right: 0 }}
                        dragElastic={0.3}
                        onDragEnd={(_event, info) => {
                          if (info.offset.x < -52 || info.velocity.x < -300) {
                            stepLightbox(1);
                          } else if (info.offset.x > 52 || info.velocity.x > 300) {
                            stepLightbox(-1);
                          }
                        }}
                        initial={{ opacity: 0, x: lightboxDirection * 36 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: lightboxDirection * -36 }}
                        transition={{ type: "spring", stiffness: 380, damping: 32 }}
                        className="flex max-h-full max-w-full items-center justify-center cursor-grab active:cursor-grabbing"
                      >
                        <img
                          src={lightboxProject.image}
                          alt={lightboxProject.title}
                          draggable={false}
                          className={`max-h-[70vh] w-auto max-w-full rounded-lg object-contain shadow-lg select-none ${
                            lightboxProject.imageOrientation === "portrait"
                              ? "border border-black/10 bg-white dark:border-white/15"
                              : ""
                          }`}
                        />
                      </motion.div>
                    </AnimatePresence>
                  </div>
                  {lightboxGallery.length > 1 && (
                    <div className="flex shrink-0 items-center justify-between gap-3 border-t border-[var(--line)] bg-[var(--card)] px-5 py-2.5">
                      <span className="font-mono text-[10.5px] tabular-nums text-[var(--soft)]">
                        {String(lightboxIndex + 1).padStart(2, "0")} /{" "}
                        {String(lightboxGallery.length).padStart(2, "0")} · Swipe or use arrow keys
                      </span>
                      <div className="flex items-center gap-1.5">
                        {lightboxGallery.map((item, idx) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setLightboxDirection(idx >= lightboxIndex ? 1 : -1);
                              setLightboxProject(item);
                            }}
                            aria-label={`View ${item.title}`}
                            className={`h-1.5 rounded-full transition-all cursor-pointer ${
                              idx === lightboxIndex
                                ? "w-5 bg-[var(--accent)]"
                                : "w-1.5 bg-[var(--line-strong)] hover:bg-[var(--muted)]"
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </section>
  );
}
