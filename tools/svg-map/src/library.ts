import { freshMapId, normalizeDocument, serializeDocument } from "./document";
import type { MapDocument, MotionKind } from "./types";

const STORAGE_KEY = "svg-map-library-v1";

export type LibraryMap = {
  id: string;
  name: string;
  updatedAt: string;
  motion: MotionKind;
  document: MapDocument;
};

export type MapLibrary = {
  activeId: string;
  maps: LibraryMap[];
};

export function seedLibrary(samples: unknown[]): MapLibrary {
  const maps = samples.map((sample) => entryFromDocument(normalizeDocument(sample)));
  return { activeId: maps[0]?.id ?? "", maps };
}

export function loadLibrary(): MapLibrary | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return null;
    const record = parsed as Record<string, unknown>;
    if (!Array.isArray(record.maps) || record.maps.length === 0) return null;
    const used = new Set<string>();
    const maps = record.maps.flatMap((item) => {
      const entry = normalizeEntry(item, used);
      return entry ? [entry] : [];
    });
    if (maps.length === 0) return null;
    const activeId = typeof record.activeId === "string" && maps.some((map) => map.id === record.activeId)
      ? record.activeId
      : maps[0].id;
    return { activeId, maps };
  } catch {
    return null;
  }
}

export function saveLibrary(library: MapLibrary): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(library));
}

export function entryFromDocument(doc: MapDocument, updatedAt = doc.updatedAt || new Date().toISOString()): LibraryMap {
  const next = normalizeDocument(JSON.parse(serializeDocument({ ...doc, updatedAt })));
  return {
    id: next.id,
    name: next.name,
    updatedAt,
    motion: next.motion,
    document: next,
  };
}

export function uniqueLibraryId(library: MapLibrary, preferred: string): string {
  const used = new Set(library.maps.map((map) => map.id));
  if (preferred && !used.has(preferred)) return preferred;
  return freshMapId(used);
}

function normalizeEntry(value: unknown, used: Set<string>): LibraryMap | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  const source = record.document ?? record;
  const doc = normalizeDocument(source);
  let id = typeof record.id === "string" && record.id.trim() ? record.id.trim() : doc.id;
  if (used.has(id)) id = freshMapId(used);
  used.add(id);
  const name = typeof record.name === "string" && record.name.trim() ? record.name.trim() : doc.name;
  const updatedAt =
    typeof record.updatedAt === "string" && record.updatedAt.trim()
      ? record.updatedAt.trim()
      : doc.updatedAt || new Date().toISOString();
  const motion = record.motion === "static" || record.motion === "animated" ? record.motion : doc.motion;
  return {
    id,
    name,
    updatedAt,
    motion,
    document: { ...doc, id, name, motion, updatedAt },
  };
}
