import type { PlaceDraft } from "./types";

export type ParseResult = {
  places: PlaceDraft[];
  errors: string[];
};

const NAME_KEYS = ["name", "Name", "NAME", "title", "label", "place"];

export function parsePlaceLines(text: string): ParseResult {
  const places: PlaceDraft[] = [];
  const errors: string[] = [];
  const lines = text.split(/\r?\n/);
  for (let index = 0; index < lines.length; index += 1) {
    const trimmed = lines[index].trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const parts = trimmed.split(",");
    if (parts.length < 3) {
      errors.push(`Line ${index + 1} needs a name, latitude, and longitude.`);
      continue;
    }
    const lng = Number(parts[parts.length - 1].trim());
    const lat = Number(parts[parts.length - 2].trim());
    const name = parts.slice(0, -2).join(",").trim();
    if (!name || !isLatitude(lat) || !isLongitude(lng)) {
      errors.push(`Line ${index + 1} needs a name, latitude, and longitude.`);
      continue;
    }
    places.push({ name, lat, lng });
  }
  return { places, errors };
}

export function parseGeoJsonPoints(text: string): ParseResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { places: [], errors: ["That text is not JSON."] };
  }
  const places: PlaceDraft[] = [];
  let skipped = 0;
  collect(parsed, places, () => {
    skipped += 1;
  });
  if (places.length === 0) {
    return { places: [], errors: ["No GeoJSON points in that text."] };
  }
  const errors = skipped > 0 ? [`Skipped ${skipped} features that are not points.`] : [];
  return { places, errors };
}

function collect(value: unknown, places: PlaceDraft[], skip: () => void): void {
  if (!value || typeof value !== "object") return;
  if (Array.isArray(value)) {
    for (const item of value) collect(item, places, skip);
    return;
  }
  const record = value as Record<string, unknown>;
  if (record.type === "FeatureCollection" && Array.isArray(record.features)) {
    for (const feature of record.features) collect(feature, places, skip);
    return;
  }
  if (record.type === "Feature") {
    collectGeometry(record.geometry, placeName(record.properties), places, skip);
    return;
  }
  if (typeof record.type === "string") {
    collectGeometry(record, "Place", places, skip);
  }
}

function collectGeometry(
  geometry: unknown,
  name: string,
  places: PlaceDraft[],
  skip: () => void,
): void {
  if (!geometry || typeof geometry !== "object") {
    skip();
    return;
  }
  const record = geometry as Record<string, unknown>;
  if (record.type === "Point") {
    const place = pointFrom(record.coordinates, name);
    if (place) places.push(place);
    else skip();
    return;
  }
  if (record.type === "MultiPoint" && Array.isArray(record.coordinates)) {
    const positions = record.coordinates;
    let added = 0;
    positions.forEach((position, index) => {
      const label = positions.length > 1 ? `${name} ${index + 1}` : name;
      const place = pointFrom(position, label);
      if (place) {
        places.push(place);
        added += 1;
      }
    });
    if (added === 0) skip();
    return;
  }
  if (record.type === "GeometryCollection" && Array.isArray(record.geometries)) {
    for (const child of record.geometries) collectGeometry(child, name, places, skip);
    return;
  }
  if (typeof record.type === "string") skip();
}

function pointFrom(value: unknown, name: string): PlaceDraft | null {
  if (!Array.isArray(value) || value.length < 2) return null;
  const lng = value[0];
  const lat = value[1];
  if (typeof lng !== "number" || typeof lat !== "number") return null;
  if (!isLatitude(lat) || !isLongitude(lng)) return null;
  return { name, lat, lng };
}

function placeName(properties: unknown): string {
  if (!properties || typeof properties !== "object") return "Place";
  const record = properties as Record<string, unknown>;
  for (const key of NAME_KEYS) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "Place";
}

function isLatitude(value: number): boolean {
  return Number.isFinite(value) && value >= -90 && value <= 90;
}

function isLongitude(value: number): boolean {
  return Number.isFinite(value) && value >= -180 && value <= 180;
}
