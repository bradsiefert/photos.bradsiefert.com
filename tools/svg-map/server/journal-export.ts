import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { Plugin } from "vite";

const YEAR = /^(?:\d{4}|ongoing)$/;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

type JournalEntry = {
  year: string;
  slug: string;
  title: string;
};

export function journalExportPlugin(): Plugin {
  const repoRoot = resolve(process.cwd(), "../..");
  return {
    name: "svg-map-journal-export",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url ?? "";
        if (url.startsWith("/__svg-map/journals") && req.method === "GET") {
          sendJson(res, 200, { journals: listJournals(repoRoot) });
          return;
        }
        if (url.startsWith("/__svg-map/export-status") && req.method === "GET") {
          const parsed = new URL(url, "http://svg-map.local");
          const year = parsed.searchParams.get("year") ?? "";
          const slug = parsed.searchParams.get("slug") ?? "";
          const map = parsed.searchParams.get("map") ?? "";
          const folder = exportFolder(repoRoot, year, slug, map);
          if (!folder) {
            sendJson(res, 400, { error: "Year, slug, or map is not valid." });
            return;
          }
          sendJson(res, 200, { exists: existsSync(folder), folder: publicFolder(year, slug, map) });
          return;
        }
        if (url.startsWith("/__svg-map/search") && req.method === "GET") {
          void searchPlaces(url, res);
          return;
        }
        if (url === "/__svg-map/export" && req.method === "POST") {
          void readBody(req).then((body) => {
            const result = writeExport(repoRoot, body);
            sendJson(res, result.status, result.body);
          });
          return;
        }
        next();
      });
    },
  };
}

function listJournals(repoRoot: string): JournalEntry[] {
  const roots = [join(repoRoot, "pages/journal"), join(repoRoot, "app/journal")];
  const found: JournalEntry[] = [];
  for (const root of roots) {
    if (!existsSync(root)) continue;
    for (const year of readdirSync(root, { withFileTypes: true })) {
      if (!year.isDirectory() || !YEAR.test(year.name)) continue;
      const yearDir = join(root, year.name);
      for (const file of readdirSync(yearDir)) {
        const match = file.match(/^([a-z0-9]+(?:-[a-z0-9]+)*)\.(vue|tsx|jsx|mdx)$/);
        if (!match) continue;
        found.push({ year: year.name, slug: match[1], title: `${year.name} / ${match[1]}` });
      }
    }
  }
  return found.sort((a, b) => a.title.localeCompare(b.title));
}

function exportFolder(repoRoot: string, year: string, slug: string, map: string): string | null {
  if (!YEAR.test(year) || !SLUG.test(slug) || !SLUG.test(map)) return null;
  const journal = journalFile(repoRoot, year, slug);
  if (!journal) return null;
  return join(repoRoot, "public/maps", year, slug, map);
}

function journalFile(repoRoot: string, year: string, slug: string): string | null {
  const candidates = [
    join(repoRoot, "pages/journal", year, `${slug}.vue`),
    join(repoRoot, "app/journal", year, `${slug}.tsx`),
    join(repoRoot, "app/journal", year, slug, "page.tsx"),
  ];
  return candidates.find((path) => existsSync(path)) ?? null;
}

function publicFolder(year: string, slug: string, map: string): string {
  return `/maps/${year}/${slug}/${map}`;
}

function writeExport(repoRoot: string, raw: string): { status: number; body: Record<string, unknown> } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { status: 400, body: { error: "Export body is not JSON." } };
  }
  if (!parsed || typeof parsed !== "object") return { status: 400, body: { error: "Export body is empty." } };
  const record = parsed as Record<string, unknown>;
  const year = typeof record.year === "string" ? record.year : "";
  const slug = typeof record.slug === "string" ? record.slug : "";
  const map = typeof record.map === "string" ? record.map : "";
  const folder = exportFolder(repoRoot, year, slug, map);
  if (!folder) return { status: 400, body: { error: "Year, slug, or map is not a journal export in this repo." } };
  const files = record.files;
  if (!files || typeof files !== "object") return { status: 400, body: { error: "Export is missing files." } };
  const fileRecord = files as Record<string, unknown>;
  const allowed = ["journey-light.svg", "journey-dark.svg", "journey-animated-light.svg", "journey-animated-dark.svg", "journey.json"];
  const writes: Array<{ name: string; contents: string }> = [];
  for (const name of allowed) {
    const contents = fileRecord[name];
    if (typeof contents !== "string" || contents.length === 0) continue;
    if (name.endsWith(".svg") && !contents.includes("<svg")) {
      return { status: 400, body: { error: `${name} is not an SVG.` } };
    }
    writes.push({ name, contents });
  }
  if (writes.length === 0) return { status: 400, body: { error: "Nothing to write." } };
  if (existsSync(folder) && record.overwrite !== true) {
    return { status: 409, body: { error: "That map folder already has an export.", folder: publicFolder(year, slug, map) } };
  }
  mkdirSync(folder, { recursive: true });
  for (const file of writes) writeFileSync(join(folder, file.name), file.contents);
  return { status: 200, body: { folder: publicFolder(year, slug, map), files: writes.map((file) => file.name) } };
}

async function searchPlaces(url: string, res: ServerResponse): Promise<void> {
  const parsed = new URL(url, "http://svg-map.local");
  const query = (parsed.searchParams.get("q") ?? "").trim();
  if (query.length < 2) {
    sendJson(res, 400, { error: "Type at least two characters." });
    return;
  }
  const endpoint = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&q=${encodeURIComponent(query)}`;
  try {
    const response = await fetch(endpoint, {
      headers: { "User-Agent": "photos.bradsiefert.com svg-map tool" },
    });
    if (!response.ok) {
      sendJson(res, 502, { error: "Place search failed." });
      return;
    }
    const rows = (await response.json()) as Array<{ display_name?: string; lat?: string; lon?: string }>;
    sendJson(res, 200, {
      places: rows.flatMap((row) => {
        const lat = Number(row.lat);
        const lng = Number(row.lon);
        if (!row.display_name || !Number.isFinite(lat) || !Number.isFinite(lng)) return [];
        return [{ name: row.display_name.split(",")[0]?.trim() || row.display_name, lat, lng, label: row.display_name }];
      }),
    });
  } catch {
    sendJson(res, 502, { error: "Place search failed." });
  }
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolveBody, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk) => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)));
    req.on("end", () => resolveBody(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

function sendJson(res: ServerResponse, status: number, body: Record<string, unknown>): void {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(body));
}
