import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import {
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  MarkerType,
  MiniMap,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { ArrowUpRight, Layers, X } from "lucide-react";
import type { Project } from "@/src/config/site";
import { usePortfolio } from "@/src/context/PortfolioContext";
import { useBodyScrollLock } from "@/src/hooks/useLenisSmoothScroll";
import { useDialogA11y } from "@/src/hooks/useDialogA11y";

interface ArchNodeData extends Record<string, unknown> {
  layer: string;
  label: string;
  tech: string;
  detail: string;
  highlight?: boolean;
}

type ArchNode = Node<ArchNodeData, "archNode">;

function ArchitectureNode({ data, selected }: NodeProps<ArchNode>) {
  return (
    <div
      className={`min-w-[178px] max-w-[215px] rounded-lg border px-3.5 py-2.5 transition-all duration-150 ${
        selected
          ? "border-[var(--fg)] bg-[var(--fg)] text-[var(--bg)] shadow-xl"
          : data.highlight
          ? "border-[var(--line-strong)] bg-[var(--chip)] text-[var(--fg)] shadow-md"
          : "border-[var(--line)] bg-[var(--card)] text-[var(--fg)] hover:border-[var(--line-strong)]"
      }`}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!h-2 !w-2 !border !border-[var(--bg)] !bg-[var(--muted)]"
      />
      <p
        className={`font-mono text-[9px] tracking-[0.12em] uppercase ${
          selected ? "text-[var(--bg)]/70" : "text-[var(--soft)]"
        }`}
      >
        {data.layer}
      </p>
      <p className="mt-1 font-serif text-[14px] leading-snug font-medium">
        {data.label}
      </p>
      <p
        className={`mt-0.5 font-mono text-[10px] ${
          selected ? "text-[var(--bg)]/80" : "text-[var(--muted)]"
        }`}
      >
        {data.tech}
      </p>
      <Handle
        type="source"
        position={Position.Right}
        className="!h-2 !w-2 !border !border-[var(--bg)] !bg-[var(--muted)]"
      />
    </div>
  );
}

const NODE_TYPES = {
  archNode: ArchitectureNode,
};

interface ArchitectureBlueprint {
  summary: string;
  nodes: ArchNode[];
  edges: Edge[];
}

function makeEdge(
  id: string,
  source: string,
  target: string,
  label?: string,
  animated = true
): Edge {
  return {
    id,
    source,
    target,
    label,
    animated,
    type: "smoothstep",
    markerEnd: {
      type: MarkerType.ArrowClosed,
      width: 14,
      height: 14,
      color: "var(--muted)",
    },
    style: {
      stroke: "var(--line-strong)",
      strokeWidth: 1.4,
    },
    labelStyle: {
      fill: "var(--muted)",
      fontSize: 10,
      fontFamily: "JetBrains Mono, monospace",
    },
    labelBgStyle: {
      fill: "var(--bg)",
      fillOpacity: 0.9,
    },
    labelBgPadding: [4, 2] as [number, number],
  };
}

const BLUEPRINTS: Record<string, ArchitectureBlueprint> = {
  "railgrid-india": {
    summary:
      "End-to-end Indian Railways geospatial dataset pipeline powering a versioned Express REST API v1, 19/19 data integrity checks, Leaflet station atlas, and bulk JSZip exports.",
    nodes: [
      {
        id: "rg-ingest",
        type: "archNode",
        position: { x: 20, y: 120 },
        data: {
          layer: "01 · DATASET",
          label: "2026 Rail Snapshots",
          tech: "9,915 Stations · 17,503 Trains",
          detail:
            "Normalized static timetable, route geometry, and fare-class records validated with 19/19 automated data-quality checks before release.",
        },
      },
      {
        id: "rg-api",
        type: "archNode",
        position: { x: 290, y: 40 },
        data: {
          layer: "02 · BACKEND",
          label: "Express REST API v1",
          tech: "TypeScript · OpenAPI 3.1",
          detail:
            "Versioned HTTP endpoints exposing station search, train timetable queries, route lookup, and machine-readable OpenAPI 3.1 documentation.",
          highlight: true,
        },
      },
      {
        id: "rg-fare",
        type: "archNode",
        position: { x: 290, y: 200 },
        data: {
          layer: "02 · ENGINE",
          label: "Fare & Route Modeller",
          tech: "Distance · Class · Forecast",
          detail:
            "Deterministic journey fare estimator and corridor routing engine computing distance bands, train schedules, and booking-window forecasts.",
        },
      },
      {
        id: "rg-atlas",
        type: "archNode",
        position: { x: 580, y: 40 },
        data: {
          layer: "03 · GEOSPATIAL UI",
          label: "Leaflet Station Atlas",
          tech: "React · Vite · Leaflet",
          detail:
            "Interactive monochrome/cartographic station map supporting instant search, zone inspection, and multi-stop corridor visualization.",
          highlight: true,
        },
      },
      {
        id: "rg-export",
        type: "archNode",
        position: { x: 580, y: 200 },
        data: {
          layer: "03 · DEVELOPER SDK",
          label: "API-Ready Bulk Export",
          tech: "JSZip · JSON / CSV",
          detail:
            "One-click downloadable dataset bundles allowing researchers and developers to consume verified railway datasets offline or in pipelines.",
        },
      },
    ],
    edges: [
      makeEdge("rg-e1", "rg-ingest", "rg-api", "validated index"),
      makeEdge("rg-e2", "rg-ingest", "rg-fare", "timetables"),
      makeEdge("rg-e3", "rg-api", "rg-atlas", "REST / JSON"),
      makeEdge("rg-e4", "rg-fare", "rg-atlas", "routes & fares"),
      makeEdge("rg-e5", "rg-api", "rg-export", "snapshot bundle", false),
    ],
  },

  voicekhata: {
    summary:
      "Voice-first multilingual merchant ledger converting Hindi, Marathi, and English speech into structured udhaar transactions, MongoDB credit balances, and automated risk alerts.",
    nodes: [
      {
        id: "vk-voice",
        type: "archNode",
        position: { x: 20, y: 120 },
        data: {
          layer: "01 · INPUT PWA",
          label: "Multilingual Voice Capture",
          tech: "Next.js PWA · HI / MR / EN",
          detail:
            "Mobile-friendly Progressive Web App capturing natural merchant speech in Hindi, Marathi, Hinglish, and English right at the shop counter.",
        },
      },
      {
        id: "vk-nlp",
        type: "archNode",
        position: { x: 290, y: 40 },
        data: {
          layer: "02 · AI PARSER",
          label: "Intent & Amount Extractor",
          tech: "Gemini API · Structured JSON",
          detail:
            "Parses spoken credit/payment entries into strict fields: customer name, transaction type (udhaar/jama), INR amount, and due window.",
          highlight: true,
        },
      },
      {
        id: "vk-api",
        type: "archNode",
        position: { x: 290, y: 200 },
        data: {
          layer: "02 · CORE API",
          label: "Ledger REST Service",
          tech: "Node.js · Express.js",
          detail:
            "Handles atomic credit updates, customer balance aggregation, repayment histories, and due-date reminder scheduling.",
        },
      },
      {
        id: "vk-db",
        type: "archNode",
        position: { x: 580, y: 40 },
        data: {
          layer: "03 · PERSISTENCE",
          label: "Merchant Credit Store",
          tech: "MongoDB · Mongoose",
          detail:
            "Stores indexed customer ledgers, immutable payment logs, and rolling settlement histories for fast balance retrieval.",
          highlight: true,
        },
      },
      {
        id: "vk-risk",
        type: "archNode",
        position: { x: 580, y: 200 },
        data: {
          layer: "03 · INTELLIGENCE",
          label: "Risk Score & Reminders",
          tech: "Overdue Rules · Alerts",
          detail:
            "Computes customer repayment reliability scores and triggers structured follow-up reminders before accounts slip overdue.",
        },
      },
    ],
    edges: [
      makeEdge("vk-e1", "vk-voice", "vk-nlp", "audio transcript"),
      makeEdge("vk-e2", "vk-nlp", "vk-api", "typed entry"),
      makeEdge("vk-e3", "vk-voice", "vk-api", "manual override", false),
      makeEdge("vk-e4", "vk-api", "vk-db", "ledger write"),
      makeEdge("vk-e5", "vk-api", "vk-risk", "balance signal"),
    ],
  },

  brutalaudit: {
    summary:
      "Technical due diligence OS pairing deterministic static analysis with parallel Groq multi-agent AI personas to surface CVEs, secret leaks, N+1 queries, and architectural debt.",
    nodes: [
      {
        id: "ba-repo",
        type: "archNode",
        position: { x: 20, y: 120 },
        data: {
          layer: "01 · INGESTION",
          label: "Repository Analyzer",
          tech: "Next.js 16 · AST & Static Scan",
          detail:
            "Ingests project source trees, dependency manifests, and route structures to detect circular dependencies, secret patterns, and bundle bloat.",
        },
      },
      {
        id: "ba-sec",
        type: "archNode",
        position: { x: 300, y: 20 },
        data: {
          layer: "02 · PERSONA A",
          label: "Security Auditor Agent",
          tech: "Groq SDK · CVE & SQLi Checks",
          detail:
            "Evaluates authentication boundaries, SQL injection vectors, exposed credentials, and OWASP security risks across backend routes.",
          highlight: true,
        },
      },
      {
        id: "ba-arch",
        type: "archNode",
        position: { x: 300, y: 130 },
        data: {
          layer: "02 · PERSONA B",
          label: "Architecture & DB Agent",
          tech: "Coupling · N+1 · AI-Slop Check",
          detail:
            "Flags over-coupled modules, N+1 database queries, dead abstractions, and generic AI-generated boilerplate hallmarks.",
        },
      },
      {
        id: "ba-devops",
        type: "archNode",
        position: { x: 300, y: 240 },
        data: {
          layer: "02 · PERSONA C",
          label: "DevOps & Perf Agent",
          tech: "Build Health · Runtime Risk",
          detail:
            "Audits deployment readiness, environment variable hygiene, cold-start risks, and client bundle efficiency.",
        },
      },
      {
        id: "ba-report",
        type: "archNode",
        position: { x: 600, y: 130 },
        data: {
          layer: "03 · SAAS REPORT",
          label: "Due Diligence Scorecard",
          tech: "Supabase · Shiki · Chart.js · Stripe",
          detail:
            "Persists versioned audit reports in Supabase PostgreSQL with Firebase Auth, Stripe billing, Chart.js risk breakdowns, and Shiki code annotations.",
          highlight: true,
        },
      },
    ],
    edges: [
      makeEdge("ba-e1", "ba-repo", "ba-sec", "security slice"),
      makeEdge("ba-e2", "ba-repo", "ba-arch", "dependency graph"),
      makeEdge("ba-e3", "ba-repo", "ba-devops", "infra config"),
      makeEdge("ba-e4", "ba-sec", "ba-report", "CVE severity"),
      makeEdge("ba-e5", "ba-arch", "ba-report", "debt score"),
      makeEdge("ba-e6", "ba-devops", "ba-report", "ops score"),
    ],
  },

  netalens: {
    summary:
      "Non-partisan Indian civic registry spanning 28 States & 8 Union Territories with strict nullability, primary source citations, and zero-fabrication validation.",
    nodes: [
      {
        id: "nl-src",
        type: "archNode",
        position: { x: 20, y: 120 },
        data: {
          layer: "01 · STATUTORY DATA",
          label: "Official Public Registries",
          tech: "Form 26 · Electoral & ULB Feeds",
          detail:
            "Collects verifiable public-representative metadata, Form 26 affidavit summaries, and Urban Local Body directories across 28 States & 8 UTs.",
        },
      },
      {
        id: "nl-guard",
        type: "archNode",
        position: { x: 300, y: 50 },
        data: {
          layer: "02 · INTEGRITY LAYER",
          label: "Zero-Fabrication Validator",
          tech: "TypeScript · Strict Nullability",
          detail:
            "Enforces VerifiedFact schemas and SourceRegistry references; any unverified or missing statutory field explicitly remains null rather than guessed.",
          highlight: true,
        },
      },
      {
        id: "nl-poster",
        type: "archNode",
        position: { x: 300, y: 195 },
        data: {
          layer: "02 · VERIFICATION",
          label: "Campaign Media Inspector",
          tech: "Magic-Byte Check · Safe Parse",
          detail:
            "Validates uploaded civic media via binary magic-byte inspection before routing claims against verified source registries.",
        },
      },
      {
        id: "nl-ui",
        type: "archNode",
        position: { x: 590, y: 120 },
        data: {
          layer: "03 · CITIZEN EXPLORER",
          label: "Non-Partisan Civic Index",
          tech: "React · State / UT Drilldown",
          detail:
            "Transparent lookup interface displaying representative profiles alongside primary source citations with a strict Zero-Winner Standard.",
          highlight: true,
        },
      },
    ],
    edges: [
      makeEdge("nl-e1", "nl-src", "nl-guard", "raw public records"),
      makeEdge("nl-e2", "nl-src", "nl-poster", "citation corpus", false),
      makeEdge("nl-e3", "nl-guard", "nl-ui", "VerifiedFact[]"),
      makeEdge("nl-e4", "nl-poster", "nl-ui", "verified status"),
    ],
  },

  advenza: {
    summary:
      "Multi-agent travel intelligence platform uniting grounded Indian rail timetables, OSRM road distances/tolls, and deterministic trip budgeting without LLM arithmetic drift.",
    nodes: [
      {
        id: "ad-intent",
        type: "archNode",
        position: { x: 20, y: 120 },
        data: {
          layer: "01 · ORCHESTRATOR",
          label: "Trip Constraint Intake",
          tech: "React · Dates · Budget · Mode",
          detail:
            "Captures origin, multi-city waypoints, travel dates, lodging preferences (including zero-cost own-home stays), and hard INR caps.",
        },
      },
      {
        id: "ad-rail",
        type: "archNode",
        position: { x: 295, y: 40 },
        data: {
          layer: "02 · TRANSIT AGENT",
          label: "Rail & Flight Grounding",
          tech: "Node.js · Timetables & Fares",
          detail:
            "Queries grounded Indian Railways schedule and fare records so transit legs reflect real connections instead of hallucinated timings.",
        },
      },
      {
        id: "ad-osrm",
        type: "archNode",
        position: { x: 295, y: 200 },
        data: {
          layer: "02 · ROAD AGENT",
          label: "Project-OSRM Road Engine",
          tech: "OSRM · Distance · Fuel · Tolls",
          detail:
            "Calculates real highway distances, travel durations, fuel estimates, and toll brackets for road-trip segments.",
          highlight: true,
        },
      },
      {
        id: "ad-budget",
        type: "archNode",
        position: { x: 585, y: 120 },
        data: {
          layer: "03 · DETERMINISTIC CORE",
          label: "Zero-Drift Budget Engine",
          tech: "Exact Ledger · Day-by-Day Plan",
          detail:
            "Performs all itinerary cost aggregation deterministically in code, eliminating LLM math errors while outputting an interactive trip plan.",
          highlight: true,
        },
      },
    ],
    edges: [
      makeEdge("ad-e1", "ad-intent", "ad-rail", "rail legs"),
      makeEdge("ad-e2", "ad-intent", "ad-osrm", "road waypoints"),
      makeEdge("ad-e3", "ad-rail", "ad-budget", "verified fares"),
      makeEdge("ad-e4", "ad-osrm", "ad-budget", "fuel + tolls"),
    ],
  },

  negotiate: {
    summary:
      "Interactive commute carbon-emissions calculator and workplace ESG dashboard translating daily travel patterns into quantified CO₂ reductions and hybrid-work proposals.",
    nodes: [
      {
        id: "ng-input",
        type: "archNode",
        position: { x: 20, y: 120 },
        data: {
          layer: "01 · WORKSPACE INPUT",
          label: "Commute & Mode Profile",
          tech: "React · Vite · Tailwind CSS",
          detail:
            "Captures round-trip distance, transport mode (car, rail, transit, EV), office frequency, and team size.",
        },
      },
      {
        id: "ng-calc",
        type: "archNode",
        position: { x: 300, y: 120 },
        data: {
          layer: "02 · ESG ENGINE",
          label: "Emissions & Savings Math",
          tech: "TypeScript · Vitest Tested",
          detail:
            "Computes annual CO₂e deltas, commute hours reclaimed, and direct workplace cost savings verified by automated Vitest unit suites.",
          highlight: true,
        },
      },
      {
        id: "ng-dash",
        type: "archNode",
        position: { x: 580, y: 45 },
        data: {
          layer: "03 · ANALYTICS",
          label: "Interactive ESG Charts",
          tech: "Scenario Comparison UI",
          detail:
            "Side-by-side visualization contrasting 5-day office baselines against hybrid and remote schedules.",
        },
      },
      {
        id: "ng-prop",
        type: "archNode",
        position: { x: 580, y: 195 },
        data: {
          layer: "03 · OUTPUT",
          label: "Hybrid-Work Proposal",
          tech: "Structured Stakeholder Brief",
          detail:
            "Generates a clean, evidence-backed hybrid schedule proposal ready to share with engineering managers or HR.",
          highlight: true,
        },
      },
    ],
    edges: [
      makeEdge("ng-e1", "ng-input", "ng-calc", "commute params"),
      makeEdge("ng-e2", "ng-calc", "ng-dash", "carbon metrics"),
      makeEdge("ng-e3", "ng-calc", "ng-prop", "savings brief"),
    ],
  },
};

function buildFallbackBlueprint(project: Project): ArchitectureBlueprint {
  const stackA = project.stack.slice(0, 2).join(" · ") || "Frontend";
  const stackB = project.stack.slice(2, 4).join(" · ") || "Application Logic";
  const stackC = project.stack.slice(4).join(" · ") || "Deployment";

  return {
    summary: project.story || project.blurb,
    nodes: [
      {
        id: "fb-1",
        type: "archNode",
        position: { x: 30, y: 115 },
        data: {
          layer: "01 · INTERFACE",
          label: `${project.title} Client`,
          tech: stackA,
          detail: project.blurb,
        },
      },
      {
        id: "fb-2",
        type: "archNode",
        position: { x: 310, y: 115 },
        data: {
          layer: "02 · CORE ENGINE",
          label: "Domain Processing",
          tech: stackB,
          detail: project.highlights[0] || project.story,
          highlight: true,
        },
      },
      {
        id: "fb-3",
        type: "archNode",
        position: { x: 590, y: 115 },
        data: {
          layer: "03 · DELIVERY",
          label: "Output & Storage",
          tech: stackC,
          detail: project.highlights[1] || project.subtitle,
        },
      },
    ],
    edges: [
      makeEdge("fb-e1", "fb-1", "fb-2", "request"),
      makeEdge("fb-e2", "fb-2", "fb-3", "persist"),
    ],
  };
}

export function ArchitectureFlowModal({
  project,
  projects,
  onSelectProject,
  onClose,
}: {
  project: Project | null;
  projects: Project[];
  onSelectProject: (next: Project) => void;
  onClose: () => void;
}) {
  const { theme } = usePortfolio();
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useBodyScrollLock(Boolean(project));
  useDialogA11y(Boolean(project), dialogRef, onClose);

  const blueprint = useMemo(() => {
    if (!project) return null;
    return BLUEPRINTS[project.id] ?? buildFallbackBlueprint(project);
  }, [project]);

  useEffect(() => {
    if (!blueprint) {
      setSelectedNodeId(null);
      return;
    }
    const highlighted = blueprint.nodes.find((n) => n.data.highlight);
    setSelectedNodeId(highlighted?.id ?? blueprint.nodes[0]?.id ?? null);
  }, [blueprint]);

  const activeNode = useMemo(() => {
    if (!blueprint) return null;
    return (
      blueprint.nodes.find((n) => n.id === selectedNodeId) ??
      blueprint.nodes[0] ??
      null
    );
  }, [blueprint, selectedNodeId]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {project && blueprint && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
          data-lenis-prevent
          className="fixed inset-0 z-[85] flex items-center justify-center bg-black/75 p-3 sm:p-6 backdrop-blur-sm overscroll-none"
        >
          <motion.div
            ref={dialogRef}
            tabIndex={-1}
            initial={{ opacity: 0, scale: 0.97, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 10 }}
            transition={{ type: "spring", stiffness: 360, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={`${project.title} interactive system architecture`}
            className="flex h-[min(700px,88vh)] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[var(--line-strong)] bg-[var(--bg)] shadow-2xl focus:outline-none"
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-4 border-b border-[var(--line)] bg-[var(--card)] px-5 py-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 font-mono text-[10.5px] tracking-[0.1em] uppercase text-[var(--soft)]">
                  <Layers className="size-3.5 text-[var(--muted)]" />
                  <span>Interactive System Architecture</span>
                  <span aria-hidden="true">/</span>
                  <span>React Flow</span>
                </div>
                <h2 className="mt-1.5 font-serif text-[22px] sm:text-[26px] leading-tight text-[var(--fg)]">
                  {project.title}
                </h2>
                <p className="mt-0.5 text-[12.5px] text-[var(--muted)]">
                  {blueprint.summary}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {project.links.source && (
                  <a
                    href={project.links.source}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hidden sm:inline-flex items-center gap-1 rounded-md border border-[var(--line)] bg-[var(--bg)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--muted)] transition-colors hover:border-[var(--line-strong)] hover:text-[var(--fg)]"
                  >
                    <span>Source</span>
                    <ArrowUpRight className="size-3" />
                  </a>
                )}
                {project.links.live && (
                  <a
                    href={project.links.live}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hidden sm:inline-flex items-center gap-1 rounded-md bg-[var(--fg)] px-2.5 py-1.5 font-mono text-[11px] font-medium text-[var(--bg)] transition-opacity hover:opacity-90"
                  >
                    <span>Live</span>
                    <ArrowUpRight className="size-3" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close architecture explorer"
                  className="inline-flex size-8 items-center justify-center rounded-md border border-[var(--line)] text-[var(--muted)] transition-colors hover:border-[var(--line-strong)] hover:text-[var(--fg)] cursor-pointer"
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>

            {/* Project Switcher Rail */}
            <div className="flex items-center gap-1.5 overflow-x-auto border-b border-[var(--line)] bg-[var(--bg)] px-5 py-2.5">
              {projects.map((p) => {
                const isCurrent = p.id === project.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onSelectProject(p)}
                    className={`shrink-0 rounded-md px-2.5 py-1 font-mono text-[11px] transition-colors cursor-pointer ${
                      isCurrent
                        ? "bg-[var(--fg)] text-[var(--bg)] font-medium"
                        : "text-[var(--muted)] hover:bg-[var(--hover)] hover:text-[var(--fg)]"
                    }`}
                  >
                    {p.title}
                  </button>
                );
              })}
            </div>

            {/* React Flow Interactive Canvas */}
            <div className="relative flex-1 bg-[var(--bg)]">
              <ReactFlow
                key={project.id}
                nodes={blueprint.nodes.map((node) => ({
                  ...node,
                  selected: node.id === selectedNodeId,
                }))}
                edges={blueprint.edges}
                nodeTypes={NODE_TYPES}
                onNodeClick={(_event, node) => setSelectedNodeId(node.id)}
                fitView
                fitViewOptions={{ padding: 0.24 }}
                minZoom={0.55}
                maxZoom={1.6}
                proOptions={{ hideAttribution: true }}
              >
                <Background
                  variant={BackgroundVariant.Dots}
                  gap={22}
                  size={1}
                  color={
                    theme === "dark"
                      ? "rgba(255,255,255,0.14)"
                      : "rgba(0,0,0,0.15)"
                  }
                />
                <Controls showInteractive={false} />
                <MiniMap
                  pannable
                  zoomable
                  nodeColor={() =>
                    theme === "dark" ? "#3f3f46" : "#a1a1aa"
                  }
                  maskColor={
                    theme === "dark"
                      ? "rgba(9, 9, 11, 0.72)"
                      : "rgba(250, 250, 248, 0.72)"
                  }
                />
              </ReactFlow>
            </div>

            {/* Selected Node Engineering Inspector */}
            <div className="border-t border-[var(--line)] bg-[var(--card)] px-5 py-3.5">
              {activeNode ? (
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[10.5px] text-[var(--soft)]">
                      <span className="uppercase">{activeNode.data.layer}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[var(--fg)] font-medium">
                        {activeNode.data.label}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{activeNode.data.tech}</span>
                    </div>
                    <p className="mt-1 text-[13px] leading-relaxed text-[var(--muted)]">
                      {activeNode.data.detail}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-[10.5px] text-[var(--soft)]">
                    Click any node · Drag & zoom canvas
                  </span>
                </div>
              ) : null}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
