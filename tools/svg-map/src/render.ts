import { geoBounds, geoContains, geoEquirectangular, geoMercator, geoPath } from "d3-geo";
import type { GeoPath, GeoProjection } from "d3-geo";
import {
  journeyInvert,
  journeyProject,
  journeyVisibleBounds,
  renderJourney,
} from "./journey";
import { contourPath } from "./terrain";
import type {
  Feature,
  FeatureCollection,
  FrameKind,
  Geography,
  Geometry,
  Location,
  MapDocument,
  ProjectionKind,
} from "./types";

const GROUND = "#ffffff";
const LAND = "#e6e6e6";
const CONTOUR = "#c5c5c5";
const CONTOUR_INDEX = "#b7b7b7";
const DOT = "#b3b3b3";
const LABEL = "#9a9a9a";
const REGION = "#b0b0b0";
const CLIP_BLEED = 24;
const LABEL_GAP = 7;
const PLACE_FONT = "Georgia, 'Times New Roman', serif";
const REGION_FONT = "Georgia, 'Times New Roman', serif";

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
  country: Feature | null;
};

type IndexedFeature = {
  feature: Feature;
  bbox: BBox;
};

const bboxIndex = new WeakMap<FeatureCollection, IndexedFeature[]>();

export function renderMap(doc: MapDocument, geography: Geography): string {
  if (doc.composition === "journey") return renderJourney(doc, geography, doc.theme);
  const width = clamp(doc.width, 64, 4096, 1080);
  const height = clamp(doc.height, 64, 4096, 420);
  const layout = layoutMap(doc, geography);
  const title = escapeXml(doc.title.trim() || "Map");
  const slug = doc.journalSlug?.trim();
  const slugAttr = slug ? ` data-journal-slug="${escapeXml(slug)}"` : "";

  let geographyMarkup = "";
  let marks = "";
  let landClip = "";
  let path: GeoPath | null = null;
  if (layout) {
    layout.projection.clipExtent([
      [-CLIP_BLEED, -CLIP_BLEED],
      [layout.width + CLIP_BLEED, layout.height + CLIP_BLEED],
    ]);
    path = geoPath(layout.projection);
    path.digits(1);
    landClip = landClipMarkup(layout, geography, path);
    const window = viewWindow(layout);
    const land = doc.showLand !== false ? landMarkup(layout, geography, window, path) : "";
    const shoreLand =
      doc.showLand !== false && geography.shoreLand
        ? featurePaths(geography.shoreLand, window, path, "map-land")
        : "";
    const contours =
      doc.showTerrain !== false && geography.terrain
        ? contourMarkup(geography.terrain, layout)
        : "";
    const lakes =
      doc.showLakes !== false ? featurePaths(geography.lakes, window, path, "map-lake") : "";
    const water =
      doc.showLakes !== false && geography.water
        ? featurePaths(geography.water, window, path, "map-lake")
        : "";
    geographyMarkup = `<g class="map-geography" clip-path="url(#map-frame)">${land}${shoreLand}<g class="map-contours" clip-path="url(#map-land-clip)">${contours}</g>${lakes}${water}</g>`;
    marks = markMarkup(doc, layout, geography);
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" class="map-locator" viewBox="0 0 ${px(width)} ${px(height)}" width="${px(width)}" height="${px(height)}" role="img" overflow="hidden"${slugAttr}>
<title>${title}</title>
<style>
.map-ground { fill: ${GROUND}; }
.map-land { fill: ${LAND}; }
.map-contour { fill: none; stroke: ${CONTOUR}; stroke-width: 0.7; }
.map-contour-index { fill: none; stroke: ${CONTOUR_INDEX}; stroke-width: 1.05; }
.map-lake { fill: ${GROUND}; }
.map-mark-dot { fill: ${DOT}; }
.map-label { font-family: ${PLACE_FONT}; font-style: italic; font-size: 15px; fill: ${LABEL}; paint-order: stroke fill; stroke-width: 3.2px; stroke-linejoin: round; }
.map-label-land { stroke: ${LAND}; }
.map-label-water { stroke: ${GROUND}; }
.map-region { font-family: ${REGION_FONT}; font-size: 11px; letter-spacing: 0.28em; fill: ${REGION}; paint-order: stroke fill; stroke-width: 3px; stroke-linejoin: round; }
.map-region-land { stroke: ${LAND}; }
.map-region-water { stroke: ${GROUND}; }
</style>
<defs>
<clipPath id="map-frame"><rect width="${px(width)}" height="${px(height)}" /></clipPath>
<clipPath id="map-land-clip">${landClip}</clipPath>
</defs>
<rect class="map-ground" width="${px(width)}" height="${px(height)}" fill="${GROUND}" />
${geographyMarkup}
${marks}
</svg>
`;
}

export function visibleBounds(
  doc: MapDocument,
  geography: Geography,
): [west: number, south: number, east: number, north: number] | null {
  if (doc.composition === "journey") return journeyVisibleBounds(doc);
  const layout = layoutMap(doc, geography);
  if (!layout || typeof layout.projection.invert !== "function") return null;
  const corners: Array<[number, number]> = [
    [0, 0],
    [layout.width, 0],
    [layout.width, layout.height],
    [0, layout.height],
  ];
  let west = Infinity;
  let south = Infinity;
  let east = -Infinity;
  let north = -Infinity;
  for (const corner of corners) {
    const inverted = layout.projection.invert(corner);
    if (!inverted || !Number.isFinite(inverted[0]) || !Number.isFinite(inverted[1])) return null;
    west = Math.min(west, inverted[0]);
    east = Math.max(east, inverted[0]);
    south = Math.min(south, inverted[1]);
    north = Math.max(north, inverted[1]);
  }
  if (!(east > west) || !(north > south)) return null;
  return [west, south, east, north];
}

export function frameIsInland(doc: MapDocument, geography: Geography): boolean {
  const layout = layoutMap(doc, geography);
  if (!layout || typeof layout.projection.invert !== "function") return false;
  const samples: Array<[number, number]> = [
    [layout.width * 0.5, layout.height * 0.5],
    [layout.width * 0.2, layout.height * 0.2],
    [layout.width * 0.8, layout.height * 0.2],
    [layout.width * 0.2, layout.height * 0.8],
    [layout.width * 0.8, layout.height * 0.8],
  ];
  for (const sample of samples) {
    const inverted = layout.projection.invert(sample);
    if (!inverted) return false;
    if (!onLand(inverted[0], inverted[1], layout, geography)) return false;
  }
  return true;
}

export function frameLatitudeSpan(doc: MapDocument): number | null {
  const frame = placeFrame(doc, null);
  if (!frame) return null;
  return frame.north - frame.south;
}

export function projectMapPoint(
  doc: MapDocument,
  lng: number,
  lat: number,
  geography?: Geography,
): [number, number] | null {
  if (doc.composition === "journey") return journeyProject(doc, lng, lat);
  const layout = layoutMap(doc, geography ?? emptyGeography());
  if (!layout) return null;
  return finitePoint(layout.projection([lng, lat]));
}

export function invertMapPoint(
  doc: MapDocument,
  x: number,
  y: number,
  geography?: Geography,
): [number, number] | null {
  const invert = createMapInvert(doc, geography ?? emptyGeography());
  return invert ? invert(x, y) : null;
}

export function createMapInvert(
  doc: MapDocument,
  geography: Geography,
): ((x: number, y: number) => [number, number] | null) | null {
  if (doc.composition === "journey") return (x, y) => journeyInvert(doc, x, y);
  const layout = layoutMap(doc, geography);
  if (!layout || typeof layout.projection.invert !== "function") return null;
  const projection = layout.projection;
  return (x, y) => {
    const inverted = projection.invert?.([x, y]);
    if (!inverted || !Number.isFinite(inverted[0]) || !Number.isFinite(inverted[1])) return null;
    return [inverted[0], inverted[1]];
  };
}

function emptyGeography(): Geography {
  const empty: FeatureCollection = { type: "FeatureCollection", features: [] };
  return { land: empty, lakes: empty, countries: empty };
}

function layoutMap(doc: MapDocument, geography: Geography): Layout | null {
  const country = countryForPlaces(doc, geography);
  const frame = placeFrame(doc, country);
  if (!frame) return null;
  const width = clamp(doc.width, 64, 4096, 1080);
  const height = clamp(doc.height, 64, 4096, 420);
  const margin = 28;
  const crop = clamp(doc.crop, 0, 0.45, 0.1);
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
  if (crop > 0) {
    const scale = projection.scale() * (1 + crop);
    const [tx, ty] = projection.translate();
    const cx = width / 2;
    const cy = height / 2;
    projection.scale(scale);
    projection.translate([cx - (cx - tx) * (1 + crop), cy - (cy - ty) * (1 + crop)]);
  }
  return { width, height, margin, frame, projection, country };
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

function placeFrame(doc: MapDocument, country: Feature | null): Frame | null {
  if (doc.frame === "country" && country) {
    const bounds = featureBounds(country);
    if (bounds) return frameFromBounds(bounds, 0.02, 0.05);
  }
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
  return frameFromBounds([west0, south0, east0, north0], doc.padding, doc.minSpan);
}

function frameFromBounds(
  bounds: BBox,
  paddingValue: number,
  minSpanValue: number,
): Frame | null {
  let [west, south, east, north] = bounds;
  if (east < west) east += 360;

  const minSpan = clamp(minSpanValue, 0.02, 60, 0.12);
  const padding = clamp(paddingValue, 0, 1.5, 0.08);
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
    west: layout.frame.west - lngBleed - 0.4,
    east: layout.frame.east + lngBleed + 0.4,
    south: layout.frame.south - latBleed * 1.35 - 0.4,
    north: layout.frame.north + latBleed * 1.35 + 0.4,
  };
}

function landMarkup(
  layout: Layout,
  geography: Geography,
  window: Frame,
  path: GeoPath,
): string {
  if (layout.country) {
    const d = path(layout.country);
    if (!d) return "";
    return `<path class="map-land" fill="${LAND}" fill-rule="evenodd" d="${d}" />`;
  }
  return featurePaths(geography.land, window, path, "map-land");
}

function landClipMarkup(layout: Layout | null, geography: Geography, path: GeoPath | null): string {
  if (!layout || !path) return "";
  const window = viewWindow(layout);
  const parts: string[] = [];
  if (layout.country) {
    const d = path(layout.country);
    if (d) parts.push(`<path d="${d}" fill-rule="evenodd" />`);
  } else {
    for (const item of indexFeatures(geography.land)) {
      if (!intersects(item.bbox, window)) continue;
      const d = path(item.feature);
      if (d) parts.push(`<path d="${d}" fill-rule="evenodd" />`);
    }
  }
  if (geography.shoreLand) {
    for (const item of indexFeatures(geography.shoreLand)) {
      if (!intersects(item.bbox, window)) continue;
      const d = path(item.feature);
      if (d) parts.push(`<path d="${d}" fill-rule="evenodd" />`);
    }
  }
  return parts.join("");
}

function contourMarkup(terrain: NonNullable<Geography["terrain"]>, layout: Layout): string {
  const parts: string[] = [];
  for (const line of terrain.lines) {
    const d = contourPath(line, (lng, lat) => finitePoint(layout.projection([lng, lat])));
    if (!d) continue;
    const className = line.index ? "map-contour-index" : "map-contour";
    parts.push(`<path class="${className}" d="${d}" />`);
  }
  return parts.join("");
}

function featurePaths(
  collection: FeatureCollection,
  frame: Frame,
  path: GeoPath,
  className: string,
): string {
  const fill = className === "map-lake" ? GROUND : LAND;
  const parts: string[] = [];
  for (const item of indexFeatures(collection)) {
    if (!intersects(item.bbox, frame)) continue;
    const d = path(item.feature);
    if (!d) continue;
    parts.push(`<path class="${className}" fill="${fill}" fill-rule="evenodd" d="${d}" />`);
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

function countryForPlaces(doc: MapDocument, geography: Geography): Feature | null {
  const locations = usableLocations(doc);
  if (locations.length === 0 || geography.countries.features.length === 0) return null;
  const counts = new Map<Feature, number>();
  for (const location of locations) {
    for (const item of indexFeatures(geography.countries)) {
      if (!containsPoint(item, location.lng, location.lat)) continue;
      counts.set(item.feature, (counts.get(item.feature) ?? 0) + 1);
      break;
    }
  }
  let best: Feature | null = null;
  let bestCount = 0;
  for (const [feature, count] of counts) {
    if (count > bestCount) {
      best = feature;
      bestCount = count;
    }
  }
  return best;
}

function containsPoint(item: IndexedFeature, lng: number, lat: number): boolean {
  const [west, south, east, north] = item.bbox;
  const latHit = lat >= south && lat <= north;
  if (!latHit) return false;
  const lngHit =
    east >= west ? lng >= west && lng <= east : lng >= west || lng <= east;
  if (!lngHit) return false;
  return geoContains(item.feature, [lng, lat]);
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

function featureBounds(feature: Feature): BBox | null {
  if (!feature.geometry) return null;
  return geometryBBox(feature.geometry);
}

function markMarkup(doc: MapDocument, layout: Layout, geography: Geography): string {
  const marks: string[] = [];
  const labels: string[] = [];
  for (const location of usableLocations(doc)) {
    const point = finitePoint(layout.projection([location.lng, location.lat]));
    if (!point) continue;
    const [x, y] = point;
    const id = escapeXml(location.id);
    marks.push(
      `<circle class="map-mark map-mark-dot" data-location-id="${id}" cx="${px(x)}" cy="${px(y)}" r="2.4" fill="${DOT}" />`,
    );
    const label = location.name.replace(/\s+/g, " ").trim();
    if (!label) continue;
    const placed = placeLabelOnLand(location, x, y, layout, geography, label);
    const haloPoint = labelHaloPoint(placed, label);
    const halo = labelHaloClass(haloPoint[0], haloPoint[1], layout, geography, "map-label");
    labels.push(
      `<text class="map-label ${halo}" data-location-id="${id}" x="${px(placed.x)}" y="${px(placed.y)}" text-anchor="${placed.textAnchor}" dominant-baseline="${placed.baseline}" font-family="${PLACE_FONT}" font-style="italic" font-size="15" fill="${LABEL}">${escapeXml(label)}</text>`,
    );
  }
  const region = regionMarkup(doc, layout, geography);
  return `<g class="map-marks">${marks.join("")}</g><g class="map-labels">${labels.join("")}</g>${region}`;
}

function regionMarkup(doc: MapDocument, layout: Layout, geography: Geography): string {
  const name = doc.regionName?.replace(/\s+/g, " ").trim();
  if (!name) return "";
  const placed = regionPoint(doc, layout, geography);
  if (!placed) return "";
  const text = escapeXml(name.toUpperCase());
  const halo = labelHaloClass(placed[0], placed[1], layout, geography, "map-region");
  return `<text class="map-region ${halo}" x="${px(placed[0])}" y="${px(placed[1])}" text-anchor="middle" dominant-baseline="middle" font-family="${REGION_FONT}" font-size="11" letter-spacing="0.28em" fill="${REGION}">${text}</text>`;
}

function regionPoint(
  doc: MapDocument,
  layout: Layout,
  geography: Geography,
): [number, number] | null {
  if (Number.isFinite(doc.regionLat) && Number.isFinite(doc.regionLng)) {
    return finitePoint(layout.projection([doc.regionLng as number, doc.regionLat as number]));
  }
  const occupied = usableLocations(doc)
    .map((location) => finitePoint(layout.projection([location.lng, location.lat])))
    .filter((point): point is [number, number] => point !== null);
  let best: { point: [number, number]; score: number } | null = null;
  for (let row = 1; row <= 6; row++) {
    for (let col = 1; col <= 8; col++) {
      const x = (layout.width * col) / 9;
      const y = (layout.height * row) / 7;
      const inverted = layout.projection.invert?.([x, y]);
      if (!inverted) continue;
      if (!onLand(inverted[0], inverted[1], layout, geography)) continue;
      const nearest = occupied.reduce(
        (min, point) => Math.min(min, Math.hypot(point[0] - x, point[1] - y)),
        Infinity,
      );
      if (nearest < 48) continue;
      const score = nearest + x * 0.15 + y * 0.05;
      if (!best || score > best.score) best = { point: [x, y], score };
    }
  }
  return best?.point ?? [layout.width * 0.72, layout.height * 0.7];
}

function onLand(lng: number, lat: number, layout: Layout, geography: Geography): boolean {
  if (inWater(lng, lat, geography)) return false;
  if (geography.shoreLand) {
    for (const item of indexFeatures(geography.shoreLand)) {
      if (containsPoint(item, lng, lat)) return true;
    }
  }
  if (layout.country) return geoContains(layout.country, [lng, lat]);
  for (const item of indexFeatures(geography.land)) {
    if (containsPoint(item, lng, lat)) return true;
  }
  return false;
}

function inWater(lng: number, lat: number, geography: Geography): boolean {
  const collections = [geography.water, geography.lakes];
  for (const collection of collections) {
    if (!collection) continue;
    for (const item of indexFeatures(collection)) {
      if (containsPoint(item, lng, lat)) return true;
    }
  }
  return false;
}

function labelHaloClass(
  x: number,
  y: number,
  layout: Layout,
  geography: Geography,
  prefix: "map-label" | "map-region",
): string {
  const inverted = layout.projection.invert?.([x, y]);
  if (!inverted) return `${prefix}-land`;
  return onLand(inverted[0], inverted[1], layout, geography) ? `${prefix}-land` : `${prefix}-water`;
}

function placeLabelOnLand(
  location: Location,
  x: number,
  y: number,
  layout: Layout,
  geography: Geography,
  label: string,
): { x: number; y: number; textAnchor: "start" | "middle" | "end"; baseline: "middle" | "auto" | "hanging" } {
  const sides: Array<Location["labelAnchor"]> = [location.labelAnchor, "e", "w", "s", "n"];
  let fallback = placeLabel(location, x, y);
  for (const side of sides) {
    const placed = placeLabel({ ...location, labelAnchor: side }, x, y);
    const haloPoint = labelHaloPoint(placed, label);
    const inverted = layout.projection.invert?.(haloPoint);
    if (inverted && onLand(inverted[0], inverted[1], layout, geography)) return placed;
    if (side === location.labelAnchor) fallback = placed;
  }
  return fallback;
}

function labelHaloPoint(
  placed: { x: number; y: number; textAnchor: "start" | "middle" | "end" },
  label: string,
): [number, number] {
  const width = Math.max(8, label.length * 7.1);
  if (placed.textAnchor === "start") return [placed.x + width / 2, placed.y];
  if (placed.textAnchor === "end") return [placed.x - width / 2, placed.y];
  return [placed.x, placed.y];
}

function placeLabel(
  location: Location,
  x: number,
  y: number,
): { x: number; y: number; textAnchor: "start" | "middle" | "end"; baseline: "middle" | "auto" | "hanging" } {
  let tx = x;
  let ty = y;
  let textAnchor: "start" | "middle" | "end" = "middle";
  let baseline: "middle" | "auto" | "hanging" = "middle";
  switch (location.labelAnchor) {
    case "e":
      tx = x + LABEL_GAP;
      textAnchor = "start";
      baseline = "middle";
      break;
    case "w":
      tx = x - LABEL_GAP;
      textAnchor = "end";
      baseline = "middle";
      break;
    case "n":
      ty = y - LABEL_GAP;
      textAnchor = "middle";
      baseline = "auto";
      break;
    case "s":
      ty = y + LABEL_GAP;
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

export type { FrameKind };
