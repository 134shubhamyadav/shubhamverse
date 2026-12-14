import type { IncomingMessage, ServerResponse } from "node:http";

const COUNTER_UP_URL = "https://api.counterapi.dev/v1/shubhamverse/portfolio-views/up";

export default async function handler(_req: IncomingMessage, res: ServerResponse) {
  try {
    const response = await fetch(COUNTER_UP_URL, { cache: "no-store" });
    if (!response.ok) {
      res.statusCode = 502;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ error: "Counter upstream error" }));
      return;
    }
    const data = (await response.json()) as { count?: number };
    const totalViews = typeof data.count === "number" ? data.count : 1;
    res.statusCode = 200;
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Cache-Control", "no-store");
    res.end(JSON.stringify({ totalViews, visitorNumber: totalViews }));
  } catch {
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ error: "Failed to increment views" }));
  }
}
