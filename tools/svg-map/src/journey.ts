import { geoArea, geoMercator, geoPath } from "d3-geo";
import type { GeoProjection } from "d3-geo";
import { contourPath } from "./terrain";
import type {
  Feature,
  FeatureCollection,
  Geography,
  Geometry,
  Location,
  MapDocument,
  ThemeKind,
} from "./types";

type Palette = {
  ground: string;
  land: string;
  park: string;
  water: string;
  waterEdge: string;
  contour: string;
  ink: string;
  muted: string;
  route: string;
  card: string;
  cardInk: string;
  cardMuted: string;
  ring: string;
  locatorLand: string;
  locatorFocus: string;
};

type JourneyLayout = {
  width: number;
  height: number;
  projection: GeoProjection;
  mapCx: number;
  mapCy: number;
  mapR: number;
};

const LIGHT: Palette = {
  ground: "#f4f2ee",
  land: "#ddd9d2",
  park: "#c8c2b6",
  water: "#f7f8f8",
  waterEdge: "#8d99a1",
  contour: "#c9c4bb",
  ink: "#1b1b1b",
  muted: "#5e5a54",
  route: "#1b1b1b",
  card: "#1f1f1f",
  cardInk: "#f6f4f0",
  cardMuted: "#c8c2b8",
  ring: "#f4f2ee",
  locatorLand: "#cfcbc4",
  locatorFocus: "#6f6a62",
};

const DARK: Palette = {
  ground: "#161616",
  land: "#3a3a3a",
  park: "#525252",
  water: "#101010",
  waterEdge: "#8b969c",
  contour: "#555555",
  ink: "#f3f1ec",
  muted: "#c2bbb2",
  route: "#f3f1ec",
  card: "#ece8e1",
  cardInk: "#1b1b1b",
  cardMuted: "#5c5852",
  ring: "#161616",
  locatorLand: "#4a4a4a",
  locatorFocus: "#ece8e1",
};

export function renderJourney(doc: MapDocument, geography: Geography, theme: ThemeKind = doc.theme): string {
  const layout = journeyLayout(doc);
  const palette = theme === "dark" ? DARK : LIGHT;
  const width = layout?.width ?? 1080;
  const height = layout?.height ?? 1320;
  const title = escapeXml(doc.title.trim() || "Map");
  const slug = doc.journalSlug?.trim();
  const slugAttr = slug ? ` data-journal-slug="${escapeXml(slug)}"` : "";
  if (!layout) {
    return emptyJourney(width, height, title, slugAttr, palette);
  }

  layout.projection.clipExtent([
    [layout.mapCx - layout.mapR - 8, layout.mapCy - layout.mapR - 8],
    [layout.mapCx + layout.mapR + 8, layout.mapCy + layout.mapR + 8],
  ]);
  const path = geoPath(layout.projection);
  path.digits(1);

  const land = featureMarkup(geography.land, path, "journey-land");
  const shoreLand = geography.shoreLand ? featureMarkup(geography.shoreLand, path, "journey-land") : "";
  const park = geography.park ? featureMarkup(geography.park, path, "journey-park") : "";
  const contours =
    doc.showTerrain !== false && geography.terrain
      ? geography.terrain.lines
          .map((line) => {
            const d = contourPath(line, (lng, lat) => finitePoint(layout.projection([lng, lat])));
            if (!d) return "";
            return `<path class="journey-contour" d="${d}" fill="none" stroke="${paint("--map-contour", palette.contour)}" stroke-width="0.8" />`;
          })
          .join("")
      : "";
  const lakes = doc.showLakes !== false ? featureMarkup(geography.lakes, path, "journey-water") : "";
  const water = doc.showLakes !== false && geography.water ? featureMarkup(geography.water, path, "journey-water") : "";

  const stops = doc.locations.filter((location) => location.role !== "landmark" && usable(location));
  const landmarks = doc.locations.filter((location) => location.role === "landmark" && usable(location));
  const route = doc.showRoute ? routeMarkup(stops, layout, palette) : "";
  const marks = [
    ...stops.map((location, index) => stopMarkup(location, index + 1, layout, palette)),
    ...landmarks.map((location) => landmarkMarkup(location, layout, palette)),
  ].join("");

  const locator = locatorMarkup(doc, geography, palette);
  const card = cardMarkup(doc, palette);

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" class="map-journey" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" overflow="hidden"${slugAttr}>
<title>${title}</title>
<style>
.map-journey { --map-ground: ${palette.ground}; --map-land: ${palette.land}; --map-park: ${palette.park}; --map-water: ${palette.water}; --map-ink: ${palette.ink}; --map-route: ${palette.route}; --map-card: ${palette.card}; }
.journey-land { fill: var(--map-land, ${palette.land}); }
.journey-park { fill: var(--map-park, ${palette.park}); }
.journey-water { fill: var(--map-water, ${palette.water}); stroke: var(--map-water-edge, ${palette.waterEdge}); stroke-width: 1.2; }
.journey-label { font-family: Helvetica, Arial, sans-serif; font-weight: 700; }
.journey-card-title { font-family: Helvetica, Arial, sans-serif; font-weight: 700; }
.journey-metric-label { font-family: Helvetica, Arial, sans-serif; letter-spacing: 0.08em; }
.journey-metric-value { font-family: Helvetica, Arial, sans-serif; font-weight: 700; }
</style>
<rect class="journey-ground" width="${width}" height="${height}" fill="${paint("--map-ground", palette.ground)}" />
<defs>
<clipPath id="journey-map-clip"><circle cx="${layout.mapCx}" cy="${layout.mapCy}" r="${layout.mapR}" /></clipPath>
<clipPath id="journey-land-clip">${landClip(geography, path)}</clipPath>
</defs>
<circle cx="${layout.mapCx}" cy="${layout.mapCy}" r="${layout.mapR}" fill="${paint("--map-land", palette.land)}" />
<g clip-path="url(#journey-map-clip)">
${land}${shoreLand}${park}
<g clip-path="url(#journey-land-clip)">${contours}</g>
${lakes}${water}
${route}
${marks}
</g>
<circle cx="${layout.mapCx}" cy="${layout.mapCy}" r="${layout.mapR}" fill="none" stroke="${paint("--map-ink", palette.ink)}" stroke-width="3" />
${locator}
${card}
</svg>
`;
}

export function journeyLayout(doc: MapDocument): JourneyLayout | null {
  const locations = doc.locations.filter(usable);
  if (locations.length === 0) return null;
  const width = 1080;
  const height = 1320;
  const mapCx = 500;
  const mapCy = 470;
  const mapR = 430;
  const pad = 108;
  const projection = geoMercator();
  const centerLng = locations.reduce((sum, location) => sum + location.lng, 0) / locations.length;
  projection.rotate([-centerLng, 0]);
  projection.fitExtent(
    [
      [mapCx - mapR + pad, mapCy - mapR + pad],
      [mapCx + mapR - pad, mapCy + mapR - pad],
    ],
    {
      type: "MultiPoint",
      coordinates: locations.map((location) => [location.lng, location.lat]),
    },
  );
  return { width, height, projection, mapCx, mapCy, mapR };
}

export function journeyProject(
  doc: MapDocument,
  lng: number,
  lat: number,
): [number, number] | null {
  const layout = journeyLayout(doc);
  if (!layout) return null;
  return finitePoint(layout.projection([lng, lat]));
}

export function journeyInvert(doc: MapDocument, x: number, y: number): [number, number] | null {
  const layout = journeyLayout(doc);
  if (!layout || typeof layout.projection.invert !== "function") return null;
  const dx = x - layout.mapCx;
  const dy = y - layout.mapCy;
  if (dx * dx + dy * dy > layout.mapR * layout.mapR) return null;
  const inverted = layout.projection.invert([x, y]);
  if (!inverted || !Number.isFinite(inverted[0]) || !Number.isFinite(inverted[1])) return null;
  return [inverted[0], inverted[1]];
}

export function journeyVisibleBounds(
  doc: MapDocument,
): [west: number, south: number, east: number, north: number] | null {
  const layout = journeyLayout(doc);
  if (!layout || typeof layout.projection.invert !== "function") return null;
  const corners: Array<[number, number]> = [
    [layout.mapCx - layout.mapR, layout.mapCy],
    [layout.mapCx + layout.mapR, layout.mapCy],
    [layout.mapCx, layout.mapCy - layout.mapR],
    [layout.mapCx, layout.mapCy + layout.mapR],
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

function routeMarkup(stops: Location[], layout: JourneyLayout, palette: Palette): string {
  if (stops.length < 2) return "";
  const parts: string[] = [];
  for (let i = 1; i < stops.length; i++) {
    const from = finitePoint(layout.projection([stops[i - 1].lng, stops[i - 1].lat]));
    const to = finitePoint(layout.projection([stops[i].lng, stops[i].lat]));
    if (!from || !to) continue;
    const leg = stops[i].leg?.trim() ?? "";
    const dash = legDash(leg);
    const midX = (from[0] + to[0]) / 2;
    const midY = (from[1] + to[1]) / 2;
    const dx = to[0] - from[0];
    const dy = to[1] - from[1];
    const length = Math.hypot(dx, dy) || 1;
    const curve = Math.min(36, length * 0.12);
    const cx = midX - (dy / length) * curve;
    const cy = midY + (dx / length) * curve;
    parts.push(
      `<path class="journey-route" data-leg="${escapeXml(leg)}" d="M${round(from[0])} ${round(from[1])} Q${round(cx)} ${round(cy)} ${round(to[0])} ${round(to[1])}" fill="none" stroke="${paint("--map-route", palette.route)}" stroke-width="7" stroke-linecap="round"${dash} />`,
    );
  }
  return parts.join("");
}

function legDash(leg: string): string {
  switch (leg) {
    case "":
    case "drive":
      return "";
    case "hike":
      return ` stroke-dasharray="2 14"`;
    default:
      return ` stroke-dasharray="10 10"`;
  }
}

function stopMarkup(location: Location, number: number, layout: JourneyLayout, palette: Palette): string {
  const point = finitePoint(layout.projection([location.lng, location.lat]));
  if (!point) return "";
  const [x, y] = point;
  const label = placeLabel(location, x, y, 28);
  return `<g class="journey-stop" data-location-id="${escapeXml(location.id)}">
<circle cx="${round(x)}" cy="${round(y)}" r="18" fill="${paint("--map-ink", palette.ink)}" stroke="${paint("--map-ground", palette.ring)}" stroke-width="5" />
<text x="${round(x)}" y="${round(y + 1)}" text-anchor="middle" dominant-baseline="middle" font-family="Helvetica, Arial, sans-serif" font-size="18" font-weight="700" fill="${paint("--map-ground", palette.ring)}">${number}</text>
<text class="journey-label" x="${round(label.x)}" y="${round(label.y)}" text-anchor="${label.anchor}" dominant-baseline="${label.baseline}" font-size="32" fill="${paint("--map-ink", palette.ink)}" stroke="${paint("--map-land", palette.land)}" stroke-width="6" paint-order="stroke fill">${escapeXml(location.name)}</text>
</g>`;
}

function landmarkMarkup(location: Location, layout: JourneyLayout, palette: Palette): string {
  const point = finitePoint(layout.projection([location.lng, location.lat]));
  if (!point) return "";
  const [x, y] = point;
  const label = placeLabel(location, x, y, 22);
  return `<g class="journey-landmark" data-location-id="${escapeXml(location.id)}">
<circle cx="${round(x)}" cy="${round(y)}" r="8" fill="none" stroke="${paint("--map-ink", palette.ink)}" stroke-width="3.5" />
<text class="journey-label" x="${round(label.x)}" y="${round(label.y)}" text-anchor="${label.anchor}" dominant-baseline="${label.baseline}" font-size="24" fill="${paint("--map-ink", palette.ink)}" stroke="${paint("--map-land", palette.land)}" stroke-width="5" paint-order="stroke fill">${escapeXml(location.name)}</text>
</g>`;
}

function placeLabel(
  location: Location,
  x: number,
  y: number,
  gap: number,
): { x: number; y: number; anchor: "start" | "middle" | "end"; baseline: "middle" | "auto" | "hanging" } {
  const nudgeX = location.nudge?.x ?? 0;
  const nudgeY = location.nudge?.y ?? 0;
  switch (location.labelAnchor) {
    case "e":
      return { x: x + gap + nudgeX, y: y + nudgeY, anchor: "start", baseline: "middle" };
    case "w":
      return { x: x - gap + nudgeX, y: y + nudgeY, anchor: "end", baseline: "middle" };
    case "n":
      return { x: x + nudgeX, y: y - gap + nudgeY, anchor: middleAnchor(), baseline: "auto" };
    case "s":
      return { x: x + nudgeX, y: y + gap + nudgeY, anchor: middleAnchor(), baseline: "hanging" };
    default: {
      const unknown: never = location.labelAnchor;
      throw new Error(`Unknown label side: ${String(unknown)}`);
    }
  }
}

function middleAnchor(): "middle" {
  return "middle";
}

function locatorMarkup(
  doc: MapDocument,
  geography: Geography,
  palette: Palette,
): string {
  const locator = geography.locator;
  if (!locator) return "";
  const cx = 820;
  const cy = 860;
  const radius = 168;
  const projection = geoMercator();
  projection.rotate([98, 0]);
  const focusName = doc.locatorRegion?.trim() || "Wyoming";
  projection.fitExtent(
    [
      [cx - radius + 22, cy - radius + 28],
      [cx + radius - 22, cy + radius - 22],
    ],
    {
      type: "MultiPoint",
      coordinates: [
        [-124.7, 48.4],
        [-124.2, 32.6],
        [-66.9, 44.8],
        [-80.2, 25.2],
        [-97, 49],
        [-104.1, 41],
      ],
    },
  );
  const path = geoPath(projection);
  path.digits(1);
  const states = locator.features
    .filter((feature) => {
      const name = feature.properties?.name;
      return typeof name === "string" && name !== "United States of America" && name !== "Alaska" && name !== "Hawaii";
    })
    .map((feature) => {
      const d = path(smallSphere(feature));
      if (!d) return "";
      const fill =
        feature.properties?.name === focusName
          ? paint("--map-locator-focus", palette.locatorFocus)
          : paint("--map-locator-land", palette.locatorLand);
      return `<path d="${d}" fill="${fill}" stroke="${paint("--map-ink", palette.ink)}" stroke-width="0.9" />`;
    })
    .join("");
  const stops = doc.locations.filter((location) => location.role !== "landmark" && usable(location));
  const pin =
    stops.length > 0
      ? projection([
          stops.reduce((sum, location) => sum + location.lng, 0) / stops.length,
          stops.reduce((sum, location) => sum + location.lat, 0) / stops.length,
        ])
      : null;
  const pinMarkup =
    pin && Number.isFinite(pin[0]) && Number.isFinite(pin[1])
      ? `<circle cx="${round(pin[0])}" cy="${round(pin[1])}" r="6.5" fill="${paint("--map-ink", palette.ink)}" stroke="${paint("--map-ground", palette.ground)}" stroke-width="2.5" />`
      : "";
  return `<g class="journey-locator">
<circle cx="${cx}" cy="${cy}" r="${radius}" fill="${paint("--map-ground", palette.ground)}" stroke="${paint("--map-ink", palette.ink)}" stroke-width="3" />
<clipPath id="journey-locator-clip"><circle cx="${cx}" cy="${cy}" r="${radius - 4}" /></clipPath>
<g clip-path="url(#journey-locator-clip)">
${states}
${pinMarkup}
</g>
</g>`;
}

function cardMarkup(doc: MapDocument, palette: Palette): string {
  const x = 48;
  const y = 1048;
  const width = 984;
  const height = 236;
  const badge = badgeMarkup(doc.badge ?? "", x + 28, y + 36, 92, palette);
  const titleX = badge ? x + 140 : x + 36;
  const note = doc.routeNote?.trim();
  const metrics = doc.metrics.slice(0, 6);
  const metricMarkup = metrics
    .map((metric, index) => {
      const col = index % 3;
      const row = Math.floor(index / 3);
      const mx = titleX + col * 270;
      const my = y + 118 + row * 58;
      return `<text class="journey-metric-value" x="${mx}" y="${my}" font-size="30" fill="${palette.cardInk}">${escapeXml(metric.value)}</text>
<text class="journey-metric-label" x="${mx}" y="${my + 26}" font-size="20" fill="${palette.cardMuted}">${escapeXml(metric.label.toUpperCase())}</text>`;
    })
    .join("");
  return `<g class="journey-card">
<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="28" fill="${paint("--map-card", palette.card)}" />
${badge}
<text class="journey-card-title" x="${titleX}" y="${y + 52}" font-size="34" fill="${palette.cardInk}">${escapeXml(doc.title)}</text>
${note ? `<text x="${titleX}" y="${y + 84}" font-family="Helvetica, Arial, sans-serif" font-size="20" fill="${palette.cardMuted}">${escapeXml(note)}</text>` : ""}
${metricMarkup}
</g>`;
}

function badgeMarkup(id: string, x: number, y: number, size: number, palette: Palette): string {
  switch (id) {
    case "":
      return "";
    case "teton-skyline":
      return tetonSkyline(x, y, size, palette.cardInk);
    default:
      return "";
  }
}

function tetonSkyline(x: number, y: number, size: number, ink: string): string {
  const s = size / 92;
  return `<g class="journey-badge" data-badge="teton-skyline" transform="translate(${x} ${y}) scale(${s})">
<rect x="0" y="0" width="92" height="92" rx="16" fill="none" stroke="${ink}" stroke-width="3" />
<path d="M10 70 L24 46 L32 56 L46 22 L58 48 L66 38 L82 70 Z" fill="${ink}" />
<path d="M10 74 H82" stroke="${ink}" stroke-width="3" stroke-linecap="round" />
</g>`;
}

function featureMarkup(
  collection: FeatureCollection,
  path: ReturnType<typeof geoPath>,
  className: string,
): string {
  return collection.features
    .map((feature) => {
      const d = path(oriented(feature));
      if (!d) return "";
      return `<path class="${className}" d="${d}" fill-rule="evenodd" />`;
    })
    .join("");
}

function landClip(geography: Geography, path: ReturnType<typeof geoPath>): string {
  const collections = [geography.land, geography.shoreLand, geography.park].filter(
    (collection): collection is FeatureCollection => Boolean(collection),
  );
  return collections
    .flatMap((collection) => collection.features)
    .map((feature) => {
      const d = path(oriented(feature));
      return d ? `<path d="${d}" fill-rule="evenodd" />` : "";
    })
    .join("");
}

function smallSphere(feature: Feature): Feature {
  if (!feature.geometry) return feature;
  if (geoArea(feature) <= Math.PI * 2) return feature;
  return oriented(feature);
}

function oriented(feature: Feature): Feature {
  if (!feature.geometry) return feature;
  return { type: "Feature", properties: feature.properties, geometry: reverseGeometry(feature.geometry) };
}

function reverseGeometry(geometry: Geometry): Geometry {
  switch (geometry.type) {
    case "Polygon":
      return { type: "Polygon", coordinates: geometry.coordinates.map((ring) => ring.slice().reverse()) };
    case "MultiPolygon":
      return {
        type: "MultiPolygon",
        coordinates: geometry.coordinates.map((polygon) => polygon.map((ring) => ring.slice().reverse())),
      };
    case "Point":
    case "MultiPoint":
    case "LineString":
    case "MultiLineString":
      return geometry;
    case "GeometryCollection":
      return { type: "GeometryCollection", geometries: geometry.geometries.map(reverseGeometry) };
    default: {
      const unknown: never = geometry;
      throw new Error(`Unknown geometry: ${String(unknown)}`);
    }
  }
}

function emptyJourney(
  width: number,
  height: number,
  title: string,
  slugAttr: string,
  palette: Palette,
): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" class="map-journey" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img"${slugAttr}>
<title>${title}</title>
<rect width="${width}" height="${height}" fill="${palette.ground}" />
</svg>
`;
}

function usable(location: Location): boolean {
  return (
    Number.isFinite(location.lat) &&
    Number.isFinite(location.lng) &&
    location.lat >= -90 &&
    location.lat <= 90 &&
    location.lng >= -180 &&
    location.lng <= 180
  );
}

function finitePoint(point: [number, number] | null): [number, number] | null {
  if (!point || !Number.isFinite(point[0]) || !Number.isFinite(point[1])) return null;
  return point;
}

function paint(variable: string, fallback: string): string {
  return `var(${variable}, ${fallback})`;
}

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function round(value: number): string {
  return String(Math.round(value * 10) / 10);
}
