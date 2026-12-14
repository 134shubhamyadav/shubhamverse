import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";
import { Container } from "@/src/components/Layout";
import { usePortfolio } from "@/src/context/PortfolioContext";

export function Footer({
  onOpenCustomizer,
}: {
  onOpenCustomizer: () => void;
}) {
  const { site } = usePortfolio();
  const [localTime, setLocalTime] = useState("");

  useEffect(() => {
    const updateClock = () => {
      try {
        setLocalTime(
          new Intl.DateTimeFormat("en-US", {
            timeZone: site.timezone || "Asia/Kolkata",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: true,
          }).format(new Date())
        );
      } catch {
        setLocalTime("");
      }
    };
    updateClock();
    const timer = window.setInterval(updateClock, 1000);
    return () => window.clearInterval(timer);
  }, [site.timezone]);

  return (
    <footer className="border-t border-[var(--line)] bg-[var(--card)]/45">
      <Container className="py-8">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="font-serif text-[17px] text-[var(--fg)]">
              {site.name}
            </p>
            <p className="mt-1 font-mono text-[11px] text-[var(--soft)]">
              © {new Date().getFullYear()} · {site.location}
              {localTime ? ` · ${localTime} IST` : ""}
            </p>
            <p className="mt-1 font-mono text-[10px] text-[var(--soft)]/80">
              Engineered with Motion · Lenis · React Flow · TanStack Table · Apache ECharts
            </p>
          </div>

          <div className="flex items-center gap-5 font-mono text-[11px] text-[var(--muted)]">
            <button
              type="button"
              onClick={onOpenCustomizer}
              className="underline decoration-[var(--line-strong)] underline-offset-4 transition-colors hover:text-[var(--fg)] cursor-pointer"
            >
              Customize
            </button>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="inline-flex items-center gap-1 transition-colors hover:text-[var(--fg)] cursor-pointer"
            >
              <span>Top</span>
              <ArrowUp className="size-3" />
            </button>
          </div>
        </div>
      </Container>
    </footer>
  );
}
