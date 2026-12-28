import { existsSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { Plugin } from "vite";

const MAP_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

type StoredMap = {
  file: string;
  document: Record<string, unknown>;
};

export function mapLibraryPlugin(): Plugin {
  const mapsDir = resolve(process.cwd(), "maps");
  return {
    name: "svg-map-library",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url ?? "";
        if (!url.startsWith("/__svg-map/maps")) {
          next();
          return;
        }
        const parsed = new URL(url, "http://svg-map.local");
        if (parsed.pathname === "/__svg-map/maps" && req.method === "GET") {
          sendJson(res, 200, { maps: listMaps(mapsDir) });
          return;
        }
        const match = parsed.pathname.match(/^\/__svg-map\/maps\/([^/]+)$/);
        const id = match?.[1] ?? "";
        if (!MAP_ID.test(id)) {
          sendJson(res, 400, { error: "Map id is not valid." });
          return;
        }
        if (req.method === "PUT") {
          void readBody(req).then((body) => {
            const result = writeMap(mapsDir, id, body);
            sendJson(res, result.status, result.body);
          });
          return;
        }
        if (req.method === "DELETE") {
          const result = deleteMap(mapsDir, id);
          sendJson(res, result.status, result.body);
          return;
        }
        sendJson(res, 405, { error: "Use GET, PUT, or DELETE." });
      });
    },
  };
}

function listMaps(mapsDir: string): StoredMap[] {
  if (!existsSync(mapsDir)) return [];
  return readdirSync(mapsDir)
    .filter((file) => file.endsWith(".json"))
    .flatMap((file) => {
      try {
        const parsed = JSON.parse(readFileSync(join(mapsDir, file), "utf8")) as unknown;
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return [];
        const document = parsed as Record<string, unknown>;
        if (typeof document.id !== "string" || !MAP_ID.test(document.id)) return [];
        return [{ file, document }];
      } catch {
        return [];
      }
    });
}

function writeMap(
  mapsDir: string,
  id: string,
  body: string,
): { status: number; body: Record<string, unknown> } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(body) as unknown;
  } catch {
    return { status: 400, body: { error: "Map JSON is not valid." } };
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return { status: 400, body: { error: "Map JSON is not valid." } };
  }
  const document = parsed as Record<string, unknown>;
  if (document.id !== id) return { status: 400, body: { error: "Map id does not match the file." } };
  mkdirSync(mapsDir, { recursive: true });
  const existing = listMaps(mapsDir).find((item) => item.document.id === id);
  const file = existing?.file ?? `${id}.json`;
  writeFileSync(join(mapsDir, file), `${JSON.stringify(document, null, 2)}\n`);
  return { status: 200, body: { file, id } };
}

function deleteMap(mapsDir: string, id: string): { status: number; body: Record<string, unknown> } {
  const existing = listMaps(mapsDir).find((item) => item.document.id === id);
  if (!existing) return { status: 404, body: { error: "Map file was not found." } };
  unlinkSync(join(mapsDir, existing.file));
  return { status: 200, body: { deleted: existing.file, id } };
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
