import { geoArea, geoContains, geoMercator, geoPath } from "d3-geo";
import { roadRoute, simplifyRoad } from "./roads";
import type { GeoProjection } from "d3-geo";
import { journeyFontFaces } from "./journey-font";
import { contourPath } from "./terrain";
import { defaultAnimation, defaultLook } from "./document";
import type {
  Feature,
  FeatureCollection,
  Geography,
  Geometry,
  LabelAnchor,
  Location,
  MapAnimation,
  MapDocument,
  MapLook,
  Metric,
  Position,
  RoadLeg,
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
  cardBorder: string;
  ring: string;
  locatorLand: string;
  locatorFocus: string;
};

export type JourneyLayout = {
  width: number;
  height: number;
  projection: GeoProjection;
  mapCx: number;
  mapCy: number;
  mapR: number;
  locatorCx: number;
  locatorCy: number;
  locatorR: number;
  cardX: number;
  cardY: number;
  cardW: number;
  cardH: number;
  margin: number;
};

type LabelBox = {
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
};

const LIGHT: Palette = {
  ground: "#ffffff",
  land: "#edeeef",
  park: "#d5d7db",
  water: "#d7e0e6",
  waterEdge: "#b7bcc3",
  contour: "#818791",
  ink: "#121212",
  muted: "#818791",
  route: "#121212",
  card: "#ffffff",
  cardInk: "#121212",
  cardMuted: "#6b7280",
  cardBorder: "#b7bcc3",
  ring: "#ffffff",
  locatorLand: "#d5d7db",
  locatorFocus: "#4f5562",
};

const DARK: Palette = {
  ground: "#121212",
  land: "#191b22",
  park: "#242831",
  water: "#10141a",
  waterEdge: "#343944",
  contour: "#818791",
  ink: "#ffffff",
  muted: "#818791",
  route: "#ffffff",
  card: "#191b22",
  cardInk: "#ffffff",
  cardMuted: "#b7bcc3",
  cardBorder: "#343944",
  ring: "#121212",
  locatorLand: "#242831",
  locatorFocus: "#d5d7db",
};

const JOURNEY_FONT = "'JetBrains Mono', monospace";
const SITE_FONT = "SFM, 'JetBrains Mono', monospace";
let activeTheme: ThemeKind = "light";
let activeLook: MapLook = defaultLook();
let activeAnimation: MapAnimation = defaultAnimation();
let animateJourney = false;
let animateLegCount = 1;

const MARGIN = 48;
const MAP_R = 392;
const LOCATOR_R = 126;
const CARD_PAD = 32;

export function renderJourney(
  doc: MapDocument,
  geography: Geography,
  theme: ThemeKind = doc.theme,
  options: { animate?: boolean } = {},
): string {
  activeTheme = theme;
  activeLook = doc.look ?? defaultLook();
  activeAnimation = doc.animation ?? defaultAnimation();
  animateJourney = Boolean(options.animate);
  const layout = journeyLayout(doc);
  const palette = tunePalette(theme === "dark" ? DARK : LIGHT, activeLook);
  const width = layout?.width ?? 1080;
  const height = layout?.height ?? 1080;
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

  const coastal = isCoastal(geography);
  const land = coastal ? "" : featureMarkup(geography.land, path, "journey-land");
  const shoreLand = geography.shoreLand ? shoreLandMarkup(geography.shoreLand, path) : "";
  const park = geography.park ? featureMarkup(geography.park, path, "journey-park") : "";
  const contours =
    doc.showTerrain !== false && geography.terrain
      ? geography.terrain.lines
          .map((line) => {
            const d = contourPath(line, (lng, lat) => finitePoint(layout.projection([lng, lat])));
            if (!d) return "";
            return `<path class="journey-contour" d="${d}" fill="none" stroke="${paint("--map-contour", palette.contour)}" stroke-width="${activeLook.contourWidth}" />`;
          })
          .join("")
      : "";
  const lakes = doc.showLakes !== false ? featureMarkup(geography.lakes, path, "journey-water") : "";
  const water =
    doc.showLakes !== false && geography.water
      ? coastal
        ? oceanMarkup(geography.water, path)
        : featureMarkup(geography.water, path, "journey-water")
      : "";

  const stops = doc.locations.filter((location) => location.role !== "landmark" && usable(location));
  const landmarks = doc.locations.filter((location) => location.role === "landmark" && usable(location));
  animateLegCount = Math.max(1, stops.length - 1);
  const numbered = doc.showRoute;
  const route = doc.showRoute ? routeMarkup(stops, layout, palette, geography, doc) : "";
  const placed = placeMarks(stops, landmarks, layout, geography);
  const marks = [
    ...stops.map((location, index) =>
      stopMarkup(location, numbered ? index + 1 : null, layout, palette, placed, geography, index, stops.length),
    ),
    ...landmarks.map((location) => landmarkMarkup(location, layout, palette, placed, geography)),
  ].join("");
  const traveler = animateJourney && activeAnimation.movingDot && doc.showRoute ? travelerMarkup(stops, layout, palette, geography, doc) : "";

  const locator = activeLook.showLocator ? locatorMarkup(doc, geography, palette, layout) : "";
  const card = activeLook.showCard ? cardMarkup(doc, palette, layout) : "";

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" class="map-journey" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" overflow="hidden"${slugAttr}${coastal ? ` data-coast="ocean" data-corner-water="${cornerWater(layout, geography)}"` : ""}>
<title>${title}</title>
<style>
${journeyStyle(theme, palette)}
</style>
<rect class="journey-ground" width="${width}" height="${height}" fill="${paint("--map-ground", palette.ground)}" />
<defs>
<clipPath id="journey-map-clip"><circle cx="${layout.mapCx}" cy="${layout.mapCy}" r="${layout.mapR}" /></clipPath>
</defs>
<circle class="journey-map-disk" cx="${layout.mapCx}" cy="${layout.mapCy}" r="${layout.mapR}" fill="${coastal ? paint("--map-water", palette.water) : paint("--map-land", palette.land)}" />
<g clip-path="url(#journey-map-clip)">
${land}${shoreLand}${park}
${contours}
${lakes}${water}
${route}
${traveler}
${marks}
</g>
<circle cx="${layout.mapCx}" cy="${layout.mapCy}" r="${layout.mapR}" fill="none" stroke="${paint("--map-muted", palette.muted)}" stroke-width="1" />
${card}
${locator}
</svg>
`;
}

export function journeyLayout(doc: MapDocument): JourneyLayout | null {
  const locations = doc.locations.filter(usable);
  if (locations.length === 0) return null;
  const width = 1080;
  const mapCx = 500 + (doc.mapDx ?? 0);
  const mapCy = MARGIN + MAP_R + (doc.mapDy ?? 0);
  const mapR = MAP_R;
  const zoom = doc.look?.zoom ?? 1;
  const pad = doc.inset ?? Math.round(118 / zoom);
  const projection = geoMercator();
  const fit = fitCoordinates(doc, locations);
  const centerLng = fit.reduce((sum, point) => sum + point[0], 0) / fit.length;
  projection.rotate([-centerLng, 0]);
  projection.fitExtent(
    [
      [mapCx - mapR + pad, mapCy - mapR + pad],
      [mapCx + mapR - pad, mapCy + mapR - pad],
    ],
    {
      type: "MultiPoint",
      coordinates: fit,
    },
  );
  const card = cardSize(doc);
  const locatorR = LOCATOR_R;
  const locatorCx = width - MARGIN - locatorR;
  const cardY = mapCy + mapR - 56;
  const locatorCy = cardY - locatorR - 18;
  const height = cardY + card.height + MARGIN;
  return {
    width,
    height,
    projection,
    mapCx,
    mapCy,
    mapR,
    locatorCx,
    locatorCy,
    locatorR,
    cardX: MARGIN,
    cardY,
    cardW: width - MARGIN * 2,
    cardH: card.height,
    margin: MARGIN,
  };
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

function fitCoordinates(doc: MapDocument, locations: Location[]): Array<[number, number]> {
  if (doc.extent) {
    const [west, south, east, north] = doc.extent;
    return [
      [west, south],
      [west, north],
      [east, south],
      [east, north],
    ];
  }
  return locations.map((location) => [location.lng, location.lat]);
}

function cardSize(doc: MapDocument): { height: number } {
  const dates = dateMetric(doc);
  const metrics = rowMetrics(doc);
  const header = dates ? 78 : 64;
  const metricBlock = metrics.length > 0 ? 58 : 0;
  return { height: CARD_PAD + header + metricBlock + CARD_PAD };
}

function routeMarkup(
  stops: Location[],
  layout: JourneyLayout,
  palette: Palette,
  geography: Geography,
  doc: MapDocument,
): string {
  if (stops.length < 2) return "";
  const parts: string[] = [];
  const legs = routeLegs(stops, layout, geography, doc);
  const timing = legTiming(legs.length);
  for (const [index, leg] of legs.entries()) {
    const draw = animateJourney ? routeDraw(index, timing) : "";
    parts.push(
      `<path class="journey-route" data-leg="${escapeXml(leg.kind)}" data-route="${leg.road ? "road" : "curve"}" d="${leg.d}" fill="none" stroke="${paint("--map-route", palette.route)}" stroke-width="${activeLook.routeWidth}" stroke-linecap="round" stroke-linejoin="round"${legDash(leg.kind)}${draw} />`,
    );
  }
  return parts.join("");
}

function routeLegs(
  stops: Location[],
  layout: JourneyLayout,
  geography: Geography,
  doc: MapDocument,
): Array<{ d: string; kind: string; road: boolean }> {
  const legs: Array<{ d: string; kind: string; road: boolean }> = [];
  const followRoads = (doc.look?.routeMode ?? "roads") !== "curve";
  for (let i = 1; i < stops.length; i++) {
    const kind = stops[i].leg?.trim() ?? "";
    const road = followRoads && kind === "drive" ? roadPointsForLeg(stops[i - 1], stops[i], geography, doc) : null;
    const projected = road ? projectLine(road, layout) : null;
    const usableRoad = Boolean(projected && projected.length >= 2 && road);
    const d = usableRoad && projected ? smoothLine(projected) : curveLeg(stops[i - 1], stops[i], layout);
    if (!d) continue;
    legs.push({ d, kind, road: usableRoad });
  }
  return legs;
}

export function driveStops(doc: MapDocument): Location[] {
  return doc.locations.filter((location) => location.role !== "landmark");
}

export function roadPointsForLeg(
  from: Location,
  to: Location,
  geography: Geography,
  doc: MapDocument,
): Position[] | null {
  const live = geography.roads ? roadRoute(geography.roads, [from.lng, from.lat], [to.lng, to.lat]) : null;
  const cached = cachedRoadPoints(doc, from, to);
  const candidate = live ?? cached;
  if (!candidate || candidate.length < 2 || crossesWater(candidate, geography)) return null;
  return candidate;
}

export function collectRoadLegs(doc: MapDocument, geography: Geography): RoadLeg[] {
  const stops = driveStops(doc);
  const legs: RoadLeg[] = [];
  for (let i = 1; i < stops.length; i++) {
    if ((stops[i].leg?.trim() ?? "") !== "drive") continue;
    const points = roadPointsForLeg(stops[i - 1], stops[i], geography, doc);
    if (!points) continue;
    legs.push({
      from: [stops[i - 1].lng, stops[i - 1].lat],
      to: [stops[i].lng, stops[i].lat],
      points: simplifyRoad(points),
    });
  }
  return legs;
}

export function missingDriveRoads(doc: MapDocument, geography: Geography): Array<{ from: string; to: string }> {
  if (!doc.showRoute || (doc.look?.routeMode ?? "roads") === "curve") return [];
  const stops = driveStops(doc);
  const missing: Array<{ from: string; to: string }> = [];
  for (let i = 1; i < stops.length; i++) {
    if ((stops[i].leg?.trim() ?? "") !== "drive") continue;
    if (!roadPointsForLeg(stops[i - 1], stops[i], geography, doc)) {
      missing.push({ from: stops[i - 1].name, to: stops[i].name });
    }
  }
  return missing;
}

export function cachedRoadLegsCover(doc: MapDocument, geography: Geography): boolean {
  if (driveRoadCount(doc) === 0) return true;
  return missingDriveRoads(doc, { ...geography, roads: null }).length === 0;
}

export function journeyRoadRouteIssues(doc: MapDocument, geography: Geography, svg: string): string[] {
  const issues: string[] = [];
  if (!doc.showRoute || (doc.look?.routeMode ?? "roads") === "curve") return issues;
  const expected = driveRoadCount(doc);
  const roadLegs = svg.match(/data-leg="drive" data-route="road"/g) ?? [];
  if (roadLegs.length < expected) issues.push("a drive leg does not follow a road");
  const stops = driveStops(doc);
  for (let i = 1; i < stops.length; i++) {
    if ((stops[i].leg?.trim() ?? "") !== "drive") continue;
    const points = roadPointsForLeg(stops[i - 1], stops[i], geography, doc);
    if (points && crossesWater(points, geography)) {
      issues.push(`${stops[i - 1].name} to ${stops[i].name} crosses water`);
    }
  }
  return issues;
}

function driveRoadCount(doc: MapDocument): number {
  const stops = driveStops(doc);
  let count = 0;
  for (let i = 1; i < stops.length; i++) {
    if ((stops[i].leg?.trim() ?? "") === "drive") count += 1;
  }
  return count;
}

function cachedRoadPoints(doc: MapDocument, from: Location, to: Location): Position[] | null {
  const match = (doc.roadLegs ?? []).find(
    (leg) => samePoint(leg.from, [from.lng, from.lat]) && samePoint(leg.to, [to.lng, to.lat]),
  );
  return match && match.points.length >= 2 ? match.points : null;
}

function samePoint(left: Position, right: Position): boolean {
  return Math.abs(left[0] - right[0]) < 1e-5 && Math.abs(left[1] - right[1]) < 1e-5;
}

function curveLeg(fromStop: Location, toStop: Location, layout: JourneyLayout): string | null {
  const from = finitePoint(layout.projection([fromStop.lng, fromStop.lat]));
  const to = finitePoint(layout.projection([toStop.lng, toStop.lat]));
  if (!from || !to) return null;
  const midX = (from[0] + to[0]) / 2;
  const midY = (from[1] + to[1]) / 2;
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const length = Math.hypot(dx, dy) || 1;
  const curve = Math.min(36, length * 0.12);
  const cx = midX - (dy / length) * curve;
  const cy = midY + (dx / length) * curve;
  return `M${round(from[0])} ${round(from[1])} Q${round(cx)} ${round(cy)} ${round(to[0])} ${round(to[1])}`;
}

function projectLine(points: Array<[number, number]>, layout: JourneyLayout): Array<[number, number]> | null {
  const projected: Array<[number, number]> = [];
  for (const point of points) {
    const next = finitePoint(layout.projection(point));
    if (!next) return null;
    projected.push(next);
  }
  return projected;
}

function smoothLine(points: Array<[number, number]>): string {
  const simplified = simplifyLine(points, 3.6);
  const smoothed = chaikin(simplified, 3);
  return curvePath(smoothed);
}

function curvePath(points: Array<[number, number]>): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M${round(points[0][0])} ${round(points[0][1])}`;
  if (points.length === 2) {
    return `M${round(points[0][0])} ${round(points[0][1])} L${round(points[1][0])} ${round(points[1][1])}`;
  }
  let d = `M${round(points[0][0])} ${round(points[0][1])}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i === 0 ? 0 : i - 1];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C${round(c1x)} ${round(c1y)} ${round(c2x)} ${round(c2y)} ${round(p2[0])} ${round(p2[1])}`;
  }
  return d;
}

function chaikin(points: Array<[number, number]>, rounds: number): Array<[number, number]> {
  let current = points;
  for (let roundIndex = 0; roundIndex < rounds; roundIndex++) {
    if (current.length < 3) return current;
    const next: Array<[number, number]> = [current[0]];
    for (let i = 0; i < current.length - 1; i++) {
      const start = current[i];
      const end = current[i + 1];
      next.push([start[0] * 0.75 + end[0] * 0.25, start[1] * 0.75 + end[1] * 0.25]);
      next.push([start[0] * 0.25 + end[0] * 0.75, start[1] * 0.25 + end[1] * 0.75]);
    }
    next.push(current[current.length - 1]);
    current = next;
  }
  return current;
}

function simplifyLine(points: Array<[number, number]>, epsilon: number): Array<[number, number]> {
  if (points.length <= 2) return points;
  let farthest = 0;
  let index = 0;
  const start = points[0];
  const end = points[points.length - 1];
  for (let i = 1; i < points.length - 1; i++) {
    const distance = pointLineDistance(points[i], start, end);
    if (distance > farthest) {
      farthest = distance;
      index = i;
    }
  }
  if (farthest <= epsilon) return [start, end];
  const left = simplifyLine(points.slice(0, index + 1), epsilon);
  const right = simplifyLine(points.slice(index), epsilon);
  return left.slice(0, -1).concat(right);
}

function pointLineDistance(
  point: [number, number],
  start: [number, number],
  end: [number, number],
): number {
  const dx = end[0] - start[0];
  const dy = end[1] - start[1];
  const length = Math.hypot(dx, dy);
  if (length === 0) return Math.hypot(point[0] - start[0], point[1] - start[1]);
  return Math.abs(dy * point[0] - dx * point[1] + end[0] * start[1] - end[1] * start[0]) / length;
}

function crossesWater(points: Array<[number, number]>, geography: Geography): boolean {
  const waters = [geography.water, geography.lakes].filter((collection): collection is FeatureCollection =>
    Boolean(collection),
  );
  if (waters.length === 0 || points.length < 2) return false;
  const start = points[0];
  const end = points[points.length - 1];
  let run = 0;
  for (let i = 1; i < points.length; i++) {
    const mid: [number, number] = [(points[i - 1][0] + points[i][0]) / 2, (points[i - 1][1] + points[i][1]) / 2];
    const nearStop = distance(mid, start) < 0.014 || distance(mid, end) < 0.014;
    if (!nearStop && pointInWater(mid, waters)) {
      run += 1;
      if (run >= 10) return true;
    } else {
      run = 0;
    }
  }
  return false;
}

function pointInWater(point: [number, number], waters: FeatureCollection[]): boolean {
  for (const collection of waters) {
    for (const feature of collection.features) {
      if (feature.geometry && geoContains(oriented(feature), point)) return true;
    }
  }
  return false;
}

function distance(a: [number, number], b: [number, number]): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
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

function placeMarks(
  stops: Location[],
  landmarks: Location[],
  layout: JourneyLayout,
  geography: Geography,
): Map<string, ReturnType<typeof placeLabel>> {
  const placed = new Map<string, ReturnType<typeof placeLabel>>();
  const boxes: LabelBox[] = [];
  const dots = [...stops, ...landmarks]
    .map((location) => {
      const point = finitePoint(layout.projection([location.lng, location.lat]));
      return point ? { id: location.id, x: point[0], y: point[1], r: location.role === "landmark" ? 8 : 16 } : null;
    })
    .filter((dot): dot is { id: string; x: number; y: number; r: number } => Boolean(dot));

  for (const location of [...stops, ...landmarks]) {
    const point = finitePoint(layout.projection([location.lng, location.lat]));
    if (!point) continue;
    const gap = location.role === "landmark" ? 20 : 26;
    const fontSize = location.role === "landmark" ? 22 : 28;
    const label = chooseLabel(location, point[0], point[1], gap, fontSize, layout, boxes, dots, geography);
    placed.set(location.id, label);
    boxes.push(labelBox(location.name, label, fontSize));
  }
  return placed;
}

function nearerOtherDot(
  box: LabelBox,
  x: number,
  y: number,
  id: string,
  dots: Array<{ id: string; x: number; y: number; r: number }>,
): boolean {
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  const own = Math.hypot(cx - x, cy - y);
  return dots.some((dot) => dot.id !== id && Math.hypot(cx - dot.x, cy - dot.y) + 8 < own);
}

function chooseLabel(
  location: Location,
  x: number,
  y: number,
  gap: number,
  fontSize: number,
  layout: JourneyLayout,
  boxes: LabelBox[],
  dots: Array<{ id: string; x: number; y: number; r: number }>,
  geography: Geography,
): ReturnType<typeof placeLabel> {
  const sides: LabelAnchor[] = [location.labelAnchor, "e", "w", "n", "s"];
  const seen = new Set<LabelAnchor>();
  let fallback = placeLabel(location, x, y, gap, location.labelAnchor);
  let mixed: ReturnType<typeof placeLabel> | null = null;
  for (const side of sides) {
    if (seen.has(side)) continue;
    seen.add(side);
    const candidate = placeLabel(location, x, y, gap, side);
    const box = labelBox(location.name, candidate, fontSize);
    if (!labelInsideCircle(box, layout)) continue;
    if (boxes.some((other) => boxesOverlap(box, other))) continue;
    if (dots.some((dot) => dot.id !== location.id && boxHitsCircle(box, dot.x, dot.y, dot.r + 4))) continue;
    if (nearerOtherDot(box, x, y, location.id, dots)) continue;
    const surface = labelSurface(box, layout, geography);
    if (surface === "mixed") {
      mixed ??= candidate;
      continue;
    }
    return candidate;
  }
  return mixed ?? fallback;
}

function stopMarkup(
  location: Location,
  number: number | null,
  layout: JourneyLayout,
  palette: Palette,
  placed: Map<string, ReturnType<typeof placeLabel>>,
  geography: Geography,
  index = 0,
  stopCount = 1,
): string {
  const point = finitePoint(layout.projection([location.lng, location.lat]));
  if (!point) return "";
  const [x, y] = point;
  const label = placed.get(location.id) ?? placeLabel(location, x, y, 26, location.labelAnchor);
  const fontSize = (number === null ? 26 : 28) * activeLook.labelScale;
  const halo = labelHalo(labelBox(location.name, label, fontSize), layout, geography, palette);
  const radius = (number === null ? 11 : 18) * activeLook.dotScale;
  const reveal = revealStyle(index, stopCount);
  const mark =
    number === null
      ? `<circle cx="${round(x)}" cy="${round(y)}" r="${radius}" fill="${paint("--map-ink", palette.ink)}" stroke="${paint("--map-ground", palette.ring)}" stroke-width="4" />`
      : `<circle cx="${round(x)}" cy="${round(y)}" r="${radius}" fill="${paint("--map-ink", palette.ink)}" stroke="${paint("--map-ground", palette.ring)}" stroke-width="5" />
<text x="${round(x)}" y="${round(y + 1)}" text-anchor="middle" dominant-baseline="middle" font-family="${journeyFont()}" font-size="16" font-weight="700" letter-spacing="-0.25" fill="${paint("--map-ground", palette.ring)}">${number}</text>`;
  return `<g class="journey-stop" data-location-id="${escapeXml(location.id)}"${reveal}>
${mark}
<text class="journey-label" data-halo="${halo.kind}" x="${round(label.x)}" y="${round(label.y)}" text-anchor="${label.anchor}" dominant-baseline="${label.baseline}" font-size="${round(fontSize)}" fill="${paint("--map-ink", palette.ink)}" stroke="${halo.stroke}" stroke-width="6" paint-order="stroke fill">${escapeXml(location.name)}</text>
</g>`;
}

function landmarkMarkup(
  location: Location,
  layout: JourneyLayout,
  palette: Palette,
  placed: Map<string, ReturnType<typeof placeLabel>>,
  geography: Geography,
): string {
  const point = finitePoint(layout.projection([location.lng, location.lat]));
  if (!point) return "";
  const [x, y] = point;
  const label = placed.get(location.id) ?? placeLabel(location, x, y, 20, location.labelAnchor);
  const fontSize = 22 * activeLook.labelScale;
  const halo = labelHalo(labelBox(location.name, label, fontSize), layout, geography, palette);
  return `<g class="journey-landmark" data-location-id="${escapeXml(location.id)}">
<circle cx="${round(x)}" cy="${round(y)}" r="${round(8 * activeLook.dotScale)}" fill="none" stroke="${paint("--map-ink", palette.ink)}" stroke-width="3.5" />
<text class="journey-label" data-halo="${halo.kind}" x="${round(label.x)}" y="${round(label.y)}" text-anchor="${label.anchor}" dominant-baseline="${label.baseline}" font-size="${round(fontSize)}" fill="${paint("--map-ink", palette.ink)}" stroke="${halo.stroke}" stroke-width="5" paint-order="stroke fill">${escapeXml(location.name)}</text>
</g>`;
}

function placeLabel(
  location: Location,
  x: number,
  y: number,
  gap: number,
  anchorSide: LabelAnchor,
): { x: number; y: number; anchor: "start" | "middle" | "end"; baseline: "middle" | "auto" | "hanging" } {
  const nudgeX = location.nudge?.x ?? 0;
  const nudgeY = location.nudge?.y ?? 0;
  switch (anchorSide) {
    case "e":
      return { x: x + gap + nudgeX, y: y + nudgeY, anchor: "start", baseline: "middle" };
    case "w":
      return { x: x - gap + nudgeX, y: y + nudgeY, anchor: "end", baseline: "middle" };
    case "n":
      return { x: x + nudgeX, y: y - gap + nudgeY, anchor: middleAnchor(), baseline: "auto" };
    case "s":
      return { x: x + nudgeX, y: y + gap + nudgeY, anchor: middleAnchor(), baseline: "hanging" };
    default: {
      const unknown: never = anchorSide;
      throw new Error(`Unknown label side: ${String(unknown)}`);
    }
  }
}

function labelBox(
  name: string,
  label: ReturnType<typeof placeLabel>,
  fontSize: number,
): LabelBox {
  const width = Math.max(fontSize, name.length * fontSize * 0.64);
  const height = fontSize * 1.15;
  let x = label.x;
  if (label.anchor === "end") x -= width;
  if (label.anchor === "middle") x -= width / 2;
  let y = label.y - height / 2;
  if (label.baseline === "auto") y = label.y - height;
  if (label.baseline === "hanging") y = label.y;
  return { name, x, y, width, height };
}

function labelInsideCircle(box: LabelBox, layout: JourneyLayout): boolean {
  const corners: Array<[number, number]> = [
    [box.x, box.y],
    [box.x + box.width, box.y],
    [box.x, box.y + box.height],
    [box.x + box.width, box.y + box.height],
  ];
  const limit = (layout.mapR - 10) * (layout.mapR - 10);
  return corners.every(([x, y]) => {
    const dx = x - layout.mapCx;
    const dy = y - layout.mapCy;
    return dx * dx + dy * dy <= limit;
  });
}

function boxesOverlap(a: LabelBox, b: LabelBox): boolean {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

function boxHitsCircle(box: LabelBox, cx: number, cy: number, r: number): boolean {
  const nearestX = Math.max(box.x, Math.min(cx, box.x + box.width));
  const nearestY = Math.max(box.y, Math.min(cy, box.y + box.height));
  const dx = cx - nearestX;
  const dy = cy - nearestY;
  return dx * dx + dy * dy < r * r;
}

function middleAnchor(): "middle" {
  return "middle";
}

function locatorMarkup(
  doc: MapDocument,
  geography: Geography,
  palette: Palette,
  layout: JourneyLayout,
): string {
  const locator = geography.locator;
  if (!locator) return "";
  const cx = layout.locatorCx;
  const cy = layout.locatorCy;
  const radius = layout.locatorR;
  const projection = geoMercator();
  projection.rotate([98, 0]);
  const focusName = doc.locatorRegion?.trim() || "Wyoming";
  projection.fitExtent(
    [
      [cx - radius + 18, cy - radius + 22],
      [cx + radius - 18, cy + radius - 18],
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
  const zoom = Math.min(8, Math.max(1, activeLook.locatorZoom || 1));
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
      return `<path d="${d}" fill="${fill}" stroke="${paint("--map-muted", palette.muted)}" stroke-width="${round(0.35 / zoom)}" />`;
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
  const pinReady = Boolean(pin && Number.isFinite(pin[0]) && Number.isFinite(pin[1]));
  const pinAt = zoom > 1 && pinReady ? [cx, cy] : pin;
  const pinMarkup =
    pinAt && pinReady
      ? `<circle class="journey-locator-pin" cx="${round(pinAt[0])}" cy="${round(pinAt[1])}" r="3.4" fill="${paint("--map-ink", palette.ink)}" stroke="${paint("--map-ground", palette.ground)}" stroke-width="1.4" />`
      : "";
  const focus = pinReady && pin ? pin : [cx, cy];
  const zoomed =
    zoom > 1
      ? `<g transform="translate(${round(cx)} ${round(cy)}) scale(${round(zoom)}) translate(${round(-focus[0])} ${round(-focus[1])})">
${states}
</g>
${pinMarkup}`
      : `${states}
${pinMarkup}`;
  return `<g class="journey-locator" data-cx="${cx}" data-cy="${cy}" data-r="${radius}" data-zoom="${round(zoom)}">
<circle cx="${cx}" cy="${cy}" r="${radius}" fill="${paint("--map-ground", palette.ground)}" stroke="${paint("--map-muted", palette.muted)}" stroke-width="1" />
<clipPath id="journey-locator-clip"><circle cx="${cx}" cy="${cy}" r="${radius - 4}" /></clipPath>
<g clip-path="url(#journey-locator-clip)">
${zoomed}
</g>
</g>`;
}

function cardMarkup(doc: MapDocument, palette: Palette, layout: JourneyLayout): string {
  const x = layout.cardX;
  const y = layout.cardY;
  const width = layout.cardW;
  const height = layout.cardH;
  const badge = activeLook.showBadge ? badgeMarkup(doc.badge ?? "", x + CARD_PAD, y + CARD_PAD, 72, palette) : "";
  const titleX = badge ? x + CARD_PAD + 88 : x + CARD_PAD;
  const dates = dateMetric(doc);
  const metrics = rowMetrics(doc);
  const titleY = y + CARD_PAD + 32;
  const datesY = titleY + 28;
  const metricY = y + height - CARD_PAD - 28;
  const metricSize = metrics.some((metric) => metric.value.length > 12) ? 16 : 18;
  const metricMarkup =
    metrics.length === 0
      ? ""
      : metrics
          .map((metric, index) => {
            const mx = x + CARD_PAD + (index * (width - CARD_PAD * 2)) / metrics.length;
            return `<text class="journey-metric-label" x="${mx}" y="${metricY}" font-size="12" fill="${paint("--map-card-ink", palette.cardInk)}">${escapeXml(metric.label.toUpperCase())}</text>
<text class="journey-metric-value" x="${mx}" y="${metricY + 22}" font-size="${metricSize}" fill="${paint("--map-card-ink", palette.cardInk)}">${escapeXml(metric.value.toUpperCase())}</text>`;
          })
          .join("");
  const datesMarkup = dates
    ? `<text class="journey-card-dates" x="${titleX}" y="${datesY}" font-size="14" fill="${paint("--map-card-ink", palette.cardInk)}">${escapeXml(dates.value.toUpperCase())}</text>`
    : "";
  return `<g class="journey-card">
<rect class="journey-card-surface" x="${x}" y="${y}" width="${width}" height="${height}" rx="8" fill="${paint("--map-card", palette.card)}" stroke="${paint("--map-card-border", palette.cardBorder)}" stroke-width="1" />
${badge}
<text class="journey-card-title" x="${titleX}" y="${titleY}" font-size="28" fill="${paint("--map-card-ink", palette.cardInk)}">${escapeXml(doc.title)}</text>
${datesMarkup}
${metricMarkup}
</g>`;
}

function dateMetric(doc: MapDocument): Metric | null {
  return doc.metrics.find((metric) => metric.label.trim().toLowerCase() === "dates" && usableMetric(metric)) ?? null;
}

function rowMetrics(doc: MapDocument): Metric[] {
  return doc.metrics.filter((metric) => metric.label.trim().toLowerCase() !== "dates" && usableMetric(metric));
}

function usableMetric(metric: Metric): boolean {
  const value = metric.value.trim();
  if (!value) return false;
  if (/^\?+$/.test(value)) return false;
  if (value.toLowerCase() === "n/a" || value.toLowerCase() === "tbd") return false;
  return true;
}

function badgeMarkup(id: string, x: number, y: number, size: number, palette: Palette): string {
  switch (id) {
    case "":
      return "";
    case "teton-skyline":
      return tetonSkyline(x, y, size, paint("--map-card-ink", palette.cardInk));
    case "sedona-rocks":
      return sedonaRocks(x, y, size, paint("--map-card-ink", palette.cardInk));
    case "catalina-island":
      return catalinaIsland(x, y, size, paint("--map-card-ink", palette.cardInk));
    default:
      return "";
  }
}

function tetonSkyline(x: number, y: number, size: number, ink: string): string {
  const s = size / 96;
  return `<g class="journey-badge" data-badge="teton-skyline" transform="translate(${x} ${y}) scale(${s})">
<rect x="1.5" y="1.5" width="93" height="93" rx="8" fill="none" stroke="${ink}" stroke-width="1.2" />
<path d="M12 76 L20 68 L26 58 L32 66 L38 60 L44 52 L50 10 L56 40 L62 48 L68 36 L74 50 L80 62 L86 76 Z" fill="${ink}" />
<path d="M14 80 H82" stroke="${ink}" stroke-width="1.2" stroke-linecap="round" />
</g>`;
}

function sedonaRocks(x: number, y: number, size: number, ink: string): string {
  const s = size / 96;
  return `<g class="journey-badge" data-badge="sedona-rocks" transform="translate(${x} ${y}) scale(${s})">
<rect x="1.5" y="1.5" width="93" height="93" rx="8" fill="none" stroke="${ink}" stroke-width="1.2" />
<path d="M14 74 L22 74 L26 52 L34 46 L40 58 L48 34 L58 34 L64 50 L72 42 L80 58 L84 74 Z" fill="${ink}" />
<path d="M16 80 H82" stroke="${ink}" stroke-width="1.2" stroke-linecap="round" />
</g>`;
}

function catalinaIsland(x: number, y: number, size: number, ink: string): string {
  const s = size / 96;
  return `<g class="journey-badge" data-badge="catalina-island" transform="translate(${x} ${y}) scale(${s})">
<rect x="1.5" y="1.5" width="93" height="93" rx="8" fill="none" stroke="${ink}" stroke-width="1.2" />
<path d="M18 62 C28 48 40 44 52 50 C64 56 74 50 82 58 C74 70 58 74 44 70 C32 67 22 68 18 62 Z" fill="${ink}" />
<path d="M22 78 H76" stroke="${ink}" stroke-width="1.2" stroke-linecap="round" />
</g>`;
}

function isCoastal(geography: Geography): boolean {
  return Boolean(geography.shoreLand && geography.shoreLand.features.length > 0);
}

function cornerWater(layout: JourneyLayout, geography: Geography): string {
  const inset = layout.mapR * 0.72;
  const corners: Array<[number, number]> = [
    [layout.mapCx - inset, layout.mapCy - inset],
    [layout.mapCx + inset, layout.mapCy - inset],
    [layout.mapCx - inset, layout.mapCy + inset],
    [layout.mapCx + inset, layout.mapCy + inset],
  ];
  return corners
    .map(([x, y]) => {
      const inverted = layout.projection.invert?.([x, y]);
      if (!inverted || !Number.isFinite(inverted[0]) || !Number.isFinite(inverted[1])) return "0";
      return pointOnLand(inverted, geography) ? "0" : "1";
    })
    .join("");
}

function oceanMarkup(collection: FeatureCollection, path: ReturnType<typeof geoPath>): string {
  return collection.features
    .map((feature) => {
      const ocean =
        feature.properties?.kind === "ocean" || feature.properties?.FTYPE === 445 || feature.properties?.ftype === 445;
      const d = path(oriented(feature));
      if (!d) return "";
      return `<path class="${ocean ? "journey-ocean" : "journey-water"}" d="${d}" fill-rule="evenodd" />`;
    })
    .join("");
}

function labelHalo(
  box: LabelBox,
  layout: JourneyLayout,
  geography: Geography,
  palette: Palette,
): { kind: "land" | "water"; stroke: string } {
  const surface = labelSurface(box, layout, geography);
  if (surface === "water") return { kind: "water", stroke: paint("--map-water", palette.water) };
  return { kind: "land", stroke: paint("--map-land", palette.land) };
}

function labelSurface(
  box: LabelBox,
  layout: JourneyLayout,
  geography: Geography,
): "land" | "water" | "mixed" {
  if (!isCoastal(geography) || typeof layout.projection.invert !== "function") return "land";
  const samples: Array<[number, number]> = [
    [box.x + box.width * 0.15, box.y + box.height * 0.5],
    [box.x + box.width * 0.5, box.y + box.height * 0.5],
    [box.x + box.width * 0.85, box.y + box.height * 0.5],
    [box.x + box.width * 0.5, box.y + box.height * 0.2],
    [box.x + box.width * 0.5, box.y + box.height * 0.8],
  ];
  let water = 0;
  let land = 0;
  for (const [x, y] of samples) {
    const inverted = layout.projection.invert([x, y]);
    if (!inverted || !Number.isFinite(inverted[0]) || !Number.isFinite(inverted[1])) continue;
    if (pointOnLand(inverted, geography)) land += 1;
    else water += 1;
  }
  if (water > 0 && land > 0) return "mixed";
  if (water > 0) return "water";
  return "land";
}

function pointOnLand(point: [number, number], geography: Geography): boolean {
  const collections = [geography.shoreLand, isCoastal(geography) ? null : geography.land].filter(
    (collection): collection is FeatureCollection => Boolean(collection),
  );
  for (const collection of collections) {
    for (const feature of collection.features) {
      if (feature.geometry && geoContains(smallSphere(feature), point)) return true;
    }
  }
  return false;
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

function shoreLandMarkup(collection: FeatureCollection, path: ReturnType<typeof geoPath>): string {
  return collection.features
    .map((feature) => {
      const d = path(smallSphere(feature));
      if (!d) return "";
      return `<path class="journey-land" d="${d}" fill-rule="evenodd" />`;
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

function tunePalette(base: Palette, look: MapLook): Palette {
  return {
    ...base,
    land: toneColor(base.land, look.landTone),
    park: toneColor(base.park, look.landTone),
    water: toneColor(base.water, look.waterTone),
  };
}

function toneColor(hex: string, tone: number): string {
  const value = hex.replace("#", "");
  if (value.length !== 6 || tone === 0) return hex;
  const channels = [0, 2, 4].map((offset) => Number.parseInt(value.slice(offset, offset + 2), 16));
  const target = tone > 0 ? 0 : 255;
  const amount = Math.min(1, Math.abs(tone) / 40);
  const mixed = channels.map((channel) => Math.round(channel + (target - channel) * amount));
  return `#${mixed.map((channel) => channel.toString(16).padStart(2, "0")).join("")}`;
}

function legTiming(legCount: number): {
  leg: number;
  start: (index: number) => number;
  repeat: string;
  cycle: number;
} {
  const legs = Math.max(1, legCount);
  const leg = activeAnimation.duration / legs;
  const pause = activeAnimation.pause;
  return {
    leg,
    start: (index) => index * (leg + pause),
    repeat: activeAnimation.loop ? "infinite" : "1",
    cycle: legs * leg + Math.max(0, legs - 1) * pause,
  };
}

function revealStyle(index: number, stopCount: number): string {
  if (!animateJourney || !activeAnimation.reveal) return "";
  const timing = legTiming(Math.max(1, stopCount - 1));
  const delay = index === 0 ? 0 : timing.start(index - 1) + timing.leg;
  if (!activeAnimation.loop) {
    return ` style="opacity:0;animation: journey-reveal 0.01s linear ${delay}s 1 forwards"`;
  }
  return ` style="opacity:0;animation: journey-reveal-${index} ${timing.cycle}s linear 0s infinite"`;
}

function routeDraw(
  index: number,
  timing: { leg: number; start: (index: number) => number; cycle: number },
): string {
  if (!activeAnimation.loop) {
    return ` pathLength="1" stroke-dasharray="1" stroke-dashoffset="1" style="animation: journey-draw ${timing.leg}s linear ${timing.start(index)}s 1 forwards"`;
  }
  return ` pathLength="1" stroke-dasharray="1" stroke-dashoffset="1" style="animation: journey-draw-${index} ${timing.cycle}s linear 0s infinite"`;
}

function travelerMarkup(
  stops: Location[],
  layout: JourneyLayout,
  palette: Palette,
  geography: Geography,
  doc: MapDocument,
): string {
  const legs = routeLegs(stops, layout, geography, doc);
  if (legs.length === 0) return "";
  const timing = legTiming(legs.length);
  const clock = activeAnimation.loop
    ? `<animate id="journey-cycle" attributeName="opacity" begin="0s;journey-cycle.end" dur="${timing.cycle}s" values="0;0" />`
    : "";
  const travelers = legs
    .map((leg, index) => {
      const begin = timing.start(index);
      const start = activeAnimation.loop ? `${begin}s;journey-cycle.begin+${begin}s` : `${begin}s`;
      return `<circle class="journey-traveler" r="${round(7 * activeLook.dotScale)}" fill="${paint("--map-route", palette.route)}" opacity="0">
<animate attributeName="opacity" begin="${start}" dur="${timing.leg}s" values="1;1" fill="freeze" />
<animateMotion begin="${start}" dur="${timing.leg}s" fill="freeze" path="${leg.d}" />
</circle>`;
    })
    .join("");
  return `${clock}${travelers}`;
}

function animationCss(): string {
  const reduced = `@media (prefers-reduced-motion: reduce) {
  .journey-route { stroke-dashoffset: 0 !important; animation: none !important; }
  .journey-stop, .journey-landmark { opacity: 1 !important; animation: none !important; }
  .journey-traveler { display: none; }
}`;
  if (!activeAnimation.loop) {
    return `@keyframes journey-draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
@keyframes journey-reveal { from { opacity: 0; } to { opacity: 1; } }
.journey-traveler { pointer-events: none; }
${reduced}`;
  }
  return `${loopKeyframes()}
.journey-traveler { pointer-events: none; }
${reduced}`;
}

function loopKeyframes(): string {
  const legs = Math.max(1, animateLegCount);
  const timing = legTiming(legs);
  const rules: string[] = [];
  for (let index = 0; index < legs; index++) {
    const start = pct(timing.start(index), timing.cycle);
    const end = pct(timing.start(index) + timing.leg, timing.cycle);
    rules.push(
      `@keyframes journey-draw-${index} { 0%, ${start}% { stroke-dashoffset: 1; } ${end}%, 100% { stroke-dashoffset: 0; } }`,
    );
  }
  for (let index = 0; index < legs + 1; index++) {
    const delay = index === 0 ? 0 : timing.start(index - 1) + timing.leg;
    const appear = pct(delay, timing.cycle);
    const shown = Math.min(100, appear + 0.2);
    rules.push(`@keyframes journey-reveal-${index} { 0%, ${appear}% { opacity: 0; } ${shown}%, 100% { opacity: 1; } }`);
  }
  return rules.join("\n");
}

function pct(value: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((value / total) * 1000) / 10;
}

function journeyFont(): string {
  return activeTheme === "variables" ? SITE_FONT : JOURNEY_FONT;
}

function journeyStyle(theme: ThemeKind, palette: Palette): string {
  const font = theme === "variables" ? SITE_FONT : JOURNEY_FONT;
  const faces = journeyFontFaces();
  const type = `.journey-label { font-family: ${font}; font-weight: 700; letter-spacing: -0.25px; }
.journey-card-title { font-family: ${font}; font-weight: 700; letter-spacing: -0.25px; }
.journey-card-dates { font-family: ${font}; font-weight: 400; letter-spacing: -0.25px; }
.journey-metric-label { font-family: ${font}; font-weight: 700; letter-spacing: -0.25px; }
.journey-metric-value { font-family: ${font}; font-weight: 400; letter-spacing: -0.25px; }
${animateJourney ? animationCss() : ""}`;
  if (theme !== "variables") {
    return `${faces}
.journey-land { fill: ${palette.land}; }
.journey-park { fill: ${palette.park}; }
.journey-water { fill: ${palette.water}; stroke: ${palette.waterEdge}; stroke-width: 1; }
.journey-ocean { fill: ${palette.water}; stroke: none; }
${type}`;
  }
  return `${faces}
.map-journey { --color-neutral-200: #edeeef; --color-neutral-300: #d5d7db; --color-neutral-400: #b7bcc3; --color-neutral-500: #818791; --color-neutral-700: #4f5562; --color-neutral-800: #343944; --color-neutral-900: #242831; --color-neutral-1000: #191b22; --color-neutral-darkest: #121212; --color-neutral-lightest: #ffffff; --journey-water: ${LIGHT.water}; --journey-water-edge: ${LIGHT.waterEdge}; }
body[dark-mode] .map-journey { --color-neutral-200: #191b22; --color-neutral-300: #242831; --color-neutral-400: #343944; --color-neutral-500: #818791; --color-neutral-700: #d5d7db; --color-neutral-800: #343944; --color-neutral-900: #242831; --color-neutral-1000: #191b22; --color-neutral-darkest: #ffffff; --color-neutral-lightest: #121212; --journey-water: ${DARK.water}; --journey-water-edge: ${DARK.waterEdge}; }
.journey-land { fill: var(--color-neutral-200, ${LIGHT.land}); }
.journey-park { fill: var(--color-neutral-300, ${LIGHT.park}); }
.journey-water { fill: var(--journey-water, ${LIGHT.water}); stroke: var(--journey-water-edge, ${LIGHT.waterEdge}); stroke-width: 1; }
.journey-ocean { fill: var(--journey-water, ${LIGHT.water}); stroke: none; }
${type}`;
}

function paint(variable: string, fallback: string): string {
  if (activeTheme !== "variables") return fallback;
  switch (variable) {
    case "--map-ground":
      return `var(--color-neutral-lightest, ${fallback})`;
    case "--map-ink":
    case "--map-route":
    case "--map-card-ink":
      return `var(--color-neutral-darkest, ${fallback})`;
    case "--map-land":
      return `var(--color-neutral-200, ${fallback})`;
    case "--map-park":
    case "--map-locator-land":
      return `var(--color-neutral-300, ${fallback})`;
    case "--map-card-border":
      return `var(--color-neutral-400, ${fallback})`;
    case "--map-contour":
    case "--map-muted":
      return `var(--color-neutral-500, ${fallback})`;
    case "--map-locator-focus":
      return `var(--color-neutral-700, ${fallback})`;
    case "--map-card":
      return `var(--color-neutral-lightest, ${fallback})`;
    case "--map-water":
      return `var(--journey-water, ${fallback})`;
    default:
      return `var(${variable}, ${fallback})`;
  }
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
