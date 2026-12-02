import { geoBounds, geoEquirectangular, geoMercator, geoPath } from "d3-geo";
import type { GeoPath, GeoProjection } from "d3-geo";
import type {
  Feature,
  FeatureCollection,
  Geography,
  Geometry,
  Location,
  MapDocument,
  Mark,
  ProjectionKind,
} from "./types";

const PAPER = "#f4f1ea";
const LAND = "#ddd6cb";
const SHORE = "#8d877d";
const INK = "#1f1d1a";
const CLIP_BLEED = 24;
const LABEL_GAP = 8;

type BBox = [west: number, south: number, east: number, north: number];

type Frame = {
  west: number;
  south: number;
  east: number;
  north: number;
  polygon: Feature;
};

type Layout = {
  width: number;
  height: number;
  margin: number;
  frame: Frame;
  projection: GeoProjection;
};

type IndexedFeature = {
  feature: Feature;
  bbox: BBox;
};

const bboxIndex = new WeakMap<FeatureCollection, IndexedFeature[]>();

export function renderMap(doc: MapDocument, geography: Geography): string {
  const width = clamp(doc.width, 64, 4096, 1080);
  const height = clamp(doc.height, 64, 4096, 420);
  const layout = layoutMap(doc);
  const title = escapeXml(doc.title.trim() || "Map");
  const slug = doc.journalSlug?.trim();
  const slugAttr = slug ? ` data-journal-slug="${escapeXml(slug)}"` : "";

  let geographyMarkup = "";
  let marks = "";
  if (layout) {
    layout.projection.clipExtent([
      [-CLIP_BLEED, -CLIP_BLEED],
      [layout.width + CLIP_BLEED, layout.height + CLIP_BLEED],
    ]);
    const path = geoPath(layout.projection);
    path.digits(1);
    const window = viewWindow(layout);
    const land =
      doc.showLand !== false ? featurePaths(geography.land, window, path, "map-land", LAND) : "";
    const lakes =
      doc.showLakes !== false ? featurePaths(geography.lakes, window, path, "map-lake", PAPER) : "";
    geographyMarkup = `<g class="map-geography" clip-path="url(#map-frame)">${land}${lakes}</g>`;
    marks = markMarkup(doc, layout.projection);
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" class="map-locator" viewBox="0 0 ${px(width)} ${px(height)}" width="${px(width)}" height="${px(height)}" role="img" overflow="hidden"${slugAttr}>
<title>${title}</title>
<style>
.map-paper { fill: ${PAPER}; }
.map-land { fill: ${LAND}; stroke: ${SHORE}; stroke-width: 0.75; stroke-linejoin: round; }
.map-lake { fill: ${PAPER}; stroke: ${SHORE}; stroke-width: 0.75; stroke-linejoin: round; }
.map-mark-dot, .map-mark-pin { fill: ${INK}; }
.map-label { font-family: Helvetica, Arial, sans-serif; font-size: 13px; fill: ${INK}; }
</style>
<defs>
<clipPath id="map-frame"><rect width="${px(width)}" height="${px(height)}" /></clipPath>
</defs>
<rect class="map-paper" width="${px(width)}" height="${px(height)}" fill="${PAPER}" />
${geographyMarkup}
${marks}
</svg>
`;
}

export function frameLatitudeSpan(doc: MapDocument): number | null {
  const frame = placeFrame(doc);
  if (!frame) return null;
  return frame.north - frame.south;
}

export function projectMapPoint(
  doc: MapDocument,
  lng: number,
  lat: number,
): [number, number] | null {
  const layout = layoutMap(doc);
  if (!layout) return null;
  return finitePoint(layout.projection([lng, lat]));
}

export function invertMapPoint(
  doc: MapDocument,
  x: number,
  y: number,
): [number, number] | null {
  const layout = layoutMap(doc);
  if (!layout || typeof layout.projection.invert !== "function") return null;
  const inverted = layout.projection.invert([x, y]);
  if (!inverted || !Number.isFinite(inverted[0]) || !Number.isFinite(inverted[1])) return null;
  return [inverted[0], inverted[1]];
}

function layoutMap(doc: MapDocument): Layout | null {
  const frame = placeFrame(doc);
  if (!frame) return null;
  const width = clamp(doc.width, 64, 4096, 1080);
  const height = clamp(doc.height, 64, 4096, 420);
  const margin = Math.max(12, Math.min(48, width / 8, height / 6));
  const projection = createProjection(doc.projection);
  // Fit the corner points. A polygon ring would be read as the rest of the sphere.
  const centerLng = (frame.west + frame.east) / 2;
  const normalizedCenter = ((((centerLng + 180) % 360) + 360) % 360) - 180;
  projection.rotate([-normalizedCenter, 0]);
  projection.fitExtent(
    [
      [margin, margin],
      [width - margin, height - margin],
    ],
    frame.polygon,
  );
  return { width, height, margin, frame, projection };
}

function createProjection(kind: ProjectionKind): GeoProjection {
  switch (kind) {
    case "mercator":
      return geoMercator();
    case "equirectangular":
      return geoEquirectangular();
    default: {
      const unknown: never = kind;
      throw new Error(`Unknown projection: ${String(unknown)}`);
    }
  }
}

function placeFrame(doc: MapDocument): Frame | null {
  const locations = usableLocations(doc);
  if (locations.length === 0) return null;
  const points: FeatureCollection = {
    type: "FeatureCollection",
    features: locations.map((location) => ({
      type: "Feature",
      properties: null,
      geometry: { type: "Point", coordinates: [location.lng, location.lat] },
    })),
  };
  const [[west0, south0], [east0, north0]] = geoBounds(points);
  if (![west0, south0, east0, north0].every(Number.isFinite)) return null;

  let west = west0;
  let east = east0;
  let south = south0;
  let north = north0;
  if (east < west) east += 360;

  const minSpan = clamp(doc.minSpan, 0.05, 60, 0.35);
  const padding = clamp(doc.padding, 0, 1.5, 0.28);
  let latSpan = north - south;
  let lngSpan = east - west;
  if (latSpan < minSpan) {
    const grow = (minSpan - latSpan) / 2;
    south -= grow;
    north += grow;
    latSpan = north - south;
  }
  if (lngSpan < minSpan) {
    const grow = (minSpan - lngSpan) / 2;
    west -= grow;
    east += grow;
    lngSpan = east - west;
  }
  const latPad = latSpan * padding;
  const lngPad = lngSpan * padding;
  south -= latPad;
  north += latPad;
  west -= lngPad;
  east += lngPad;

  const limit = 84;
  if (north > limit) {
    south -= north - limit;
    north = limit;
  }
  if (south < -limit) {
    north += -limit - south;
    south = -limit;
  }
  south = Math.max(-limit, south);
  north = Math.min(limit, north);
  if (!(north > south) || !(east > west)) return null;

  return {
    west,
    south,
    east,
    north,
    polygon: {
      type: "Feature",
      properties: null,
      geometry: {
        type: "MultiPoint",
        coordinates: [
          [west, south],
          [east, south],
          [east, north],
          [west, north],
        ],
      },
    },
  };
}

function viewWindow(layout: Layout): Frame {
  const innerW = Math.max(1, layout.width - layout.margin * 2);
  const innerH = Math.max(1, layout.height - layout.margin * 2);
  const lngBleed = ((layout.frame.east - layout.frame.west) * layout.margin) / innerW;
  const latBleed = ((layout.frame.north - layout.frame.south) * layout.margin) / innerH;
  return {
    ...layout.frame,
    west: layout.frame.west - lngBleed,
    east: layout.frame.east + lngBleed,
    south: layout.frame.south - latBleed * 1.35,
    north: layout.frame.north + latBleed * 1.35,
  };
}

function featurePaths(
  collection: FeatureCollection,
  frame: Frame,
  path: GeoPath,
  className: string,
  fill: string,
): string {
  const parts: string[] = [];
  for (const item of indexFeatures(collection)) {
    if (!intersects(item.bbox, frame)) continue;
    const d = path(item.feature);
    if (!d) continue;
    parts.push(
      `<path class="${className}" fill="${fill}" stroke="${SHORE}" stroke-width="0.75" stroke-linejoin="round" fill-rule="evenodd" d="${d}" />`,
    );
  }
  return parts.join("");
}

function indexFeatures(collection: FeatureCollection): IndexedFeature[] {
  const cached = bboxIndex.get(collection);
  if (cached) return cached;
  const indexed: IndexedFeature[] = [];
  for (const feature of collection.features) {
    if (!feature.geometry) continue;
    const bbox = geometryBBox(feature.geometry);
    if (!bbox) continue;
    indexed.push({ feature: orientedForSphere(feature), bbox });
  }
  bboxIndex.set(collection, indexed);
  return indexed;
}

function intersects(bbox: BBox, frame: Frame): boolean {
  if (bbox[3] < frame.south || bbox[1] > frame.north) return false;
  const west = bbox[0];
  const east = bbox[2];
  if (east - west > 180) return true;
  const ranges: Array<[number, number]> = east >= west ? [[west, east]] : [[west, 180], [-180, east]];
  for (const [start, end] of ranges) {
    for (const shift of [-360, 0, 360]) {
      if (start + shift <= frame.east && end + shift >= frame.west) return true;
    }
  }
  return false;
}

// d3-geo fills clockwise rings. These files follow the GeoJSON counterclockwise order.
function orientedForSphere(feature: Feature): Feature {
  if (!feature.geometry) return feature;
  return {
    type: "Feature",
    properties: feature.properties,
    geometry: reverseGeometry(feature.geometry),
  };
}

function reverseGeometry(geometry: Geometry): Geometry {
  switch (geometry.type) {
    case "Polygon":
      return { type: "Polygon", coordinates: geometry.coordinates.map(reverseRing) };
    case "MultiPolygon":
      return {
        type: "MultiPolygon",
        coordinates: geometry.coordinates.map((polygon) => polygon.map(reverseRing)),
      };
    case "GeometryCollection":
      return {
        type: "GeometryCollection",
        geometries: geometry.geometries.map(reverseGeometry),
      };
    case "Point":
    case "MultiPoint":
    case "LineString":
    case "MultiLineString":
      return geometry;
    default: {
      const unknown: never = geometry;
      return unknown;
    }
  }
}

function reverseRing(ring: Array<[number, number]>): Array<[number, number]> {
  return ring.slice().reverse();
}

function geometryBBox(geometry: Geometry): BBox | null {
  const bbox: BBox = [Infinity, Infinity, -Infinity, -Infinity];
  let found = false;
  const visit = (value: unknown): void => {
    if (!Array.isArray(value) || value.length === 0) return;
    if (typeof value[0] === "number" && typeof value[1] === "number") {
      const lng = value[0];
      const lat = value[1];
      if (!Number.isFinite(lng) || !Number.isFinite(lat)) return;
      found = true;
      if (lng < bbox[0]) bbox[0] = lng;
      if (lat < bbox[1]) bbox[1] = lat;
      if (lng > bbox[2]) bbox[2] = lng;
      if (lat > bbox[3]) bbox[3] = lat;
      return;
    }
    for (const child of value) visit(child);
  };
  if (geometry.type === "GeometryCollection") {
    for (const child of geometry.geometries) {
      const childBox = geometryBBox(child);
      if (!childBox) continue;
      found = true;
      if (childBox[0] < bbox[0]) bbox[0] = childBox[0];
      if (childBox[1] < bbox[1]) bbox[1] = childBox[1];
      if (childBox[2] > bbox[2]) bbox[2] = childBox[2];
      if (childBox[3] > bbox[3]) bbox[3] = childBox[3];
    }
  } else {
    visit(geometry.coordinates);
  }
  return found ? bbox : null;
}

function markMarkup(doc: MapDocument, projection: GeoProjection): string {
  const marks: string[] = [];
  const labels: string[] = [];
  for (const location of usableLocations(doc)) {
    const point = finitePoint(projection([location.lng, location.lat]));
    if (!point) continue;
    const [x, y] = point;
    const id = escapeXml(location.id);
    marks.push(markShape(location.mark, x, y, id));
    const label = location.name.replace(/\s+/g, " ").trim();
    if (!label) continue;
    const placed = placeLabel(location, x, y);
    labels.push(
      `<text class="map-label" data-location-id="${id}" x="${px(placed.x)}" y="${px(placed.y)}" text-anchor="${placed.textAnchor}" dominant-baseline="${placed.baseline}" font-family="Helvetica, Arial, sans-serif" font-size="13" fill="${INK}">${escapeXml(label)}</text>`,
    );
  }
  return `<g class="map-marks">${marks.join("")}</g><g class="map-labels">${labels.join("")}</g>`;
}

function markShape(mark: Mark, x: number, y: number, id: string): string {
  switch (mark) {
    case "dot":
      return `<circle class="map-mark map-mark-dot" data-location-id="${id}" cx="${px(x)}" cy="${px(y)}" r="3.5" fill="${INK}" />`;
    case "pin":
      return `<path class="map-mark map-mark-pin" data-location-id="${id}" fill="${INK}" d="${pinPath(x, y)}" />`;
    default: {
      const unknown: never = mark;
      throw new Error(`Unknown mark: ${String(unknown)}`);
    }
  }
}

function pinPath(x: number, y: number): string {
  const radius = 4.6;
  const cy = y - 13;
  return [
    `M${px(x)} ${px(y)}`,
    `C${px(x - 1.7)} ${px(y - 6.4)} ${px(x - radius)} ${px(cy + 1.2)} ${px(x - radius)} ${px(cy)}`,
    `A${px(radius)} ${px(radius)} 0 1 1 ${px(x + radius)} ${px(cy)}`,
    `C${px(x + radius)} ${px(cy + 1.2)} ${px(x + 1.7)} ${px(y - 6.4)} ${px(x)} ${px(y)}`,
    "Z",
  ].join("");
}

function placeLabel(
  location: Location,
  x: number,
  y: number,
): { x: number; y: number; textAnchor: "start" | "middle" | "end"; baseline: "middle" | "auto" | "hanging" } {
  const head = location.mark === "pin" ? 13 : 0;
  let tx = x;
  let ty = y;
  let textAnchor: "start" | "middle" | "end" = "middle";
  let baseline: "middle" | "auto" | "hanging" = "middle";
  switch (location.labelAnchor) {
    case "e":
      tx = x + LABEL_GAP;
      ty = y - head;
      textAnchor = "start";
      baseline = "middle";
      break;
    case "w":
      tx = x - LABEL_GAP;
      ty = y - head;
      textAnchor = "end";
      baseline = "middle";
      break;
    case "n":
      ty = y - head - LABEL_GAP;
      textAnchor = "middle";
      baseline = "auto";
      break;
    case "s":
      ty = y + (location.mark === "pin" ? 5 : LABEL_GAP);
      textAnchor = "middle";
      baseline = "hanging";
      break;
    default: {
      const unknown: never = location.labelAnchor;
      throw new Error(`Unknown label side: ${String(unknown)}`);
    }
  }
  return {
    x: tx + (location.nudge?.x ?? 0),
    y: ty + (location.nudge?.y ?? 0),
    textAnchor,
    baseline,
  };
}

function usableLocations(doc: MapDocument): Location[] {
  return doc.locations.filter(
    (location) =>
      Number.isFinite(location.lat) &&
      Number.isFinite(location.lng) &&
      location.lat >= -90 &&
      location.lat <= 90 &&
      location.lng >= -180 &&
      location.lng <= 180,
  );
}

function finitePoint(point: [number, number] | null): [number, number] | null {
  if (!point || !Number.isFinite(point[0]) || !Number.isFinite(point[1])) return null;
  return point;
}

function clamp(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

function px(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return String(rounded);
}

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
