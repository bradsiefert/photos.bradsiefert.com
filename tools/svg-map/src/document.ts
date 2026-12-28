import type {
  CompositionKind,
  FrameKind,
  LabelAnchor,
  Location,
  MapAnimation,
  MapDocument,
  MapLook,
  Mark,
  Metric,
  MotionKind,
  Nudge,
  PlaceRole,
  Position,
  ProjectionKind,
  RoadLeg,
  RouteMode,
  ThemeKind,
} from "./types";

export function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function uniqueId(name: string, used: Set<string>): string {
  const base = slugify(name) || "place";
  if (!used.has(base)) return base;
  let count = 2;
  while (used.has(`${base}-${count}`)) count += 1;
  return `${base}-${count}`;
}

export function createDocument(): MapDocument {
  return {
    id: "map",
    name: "Untitled map",
    title: "Untitled map",
    width: 1080,
    height: 420,
    projection: "mercator",
    padding: 0.08,
    minSpan: 0.12,
    crop: 0.1,
    frame: "places",
    composition: "locator",
    theme: "light",
    motion: "static",
    showRoute: true,
    look: defaultLook(),
    animation: defaultAnimation(),
    metrics: [],
    showLand: true,
    showLakes: true,
    showTerrain: true,
    locations: [],
  };
}

export function defaultLook(): MapLook {
  return {
    zoom: 1,
    contourWidth: 0.85,
    landTone: 0,
    waterTone: 0,
    dotScale: 1,
    labelScale: 1,
    routeWidth: 7,
    routeMode: "roads",
    showLocator: true,
    locatorZoom: 1,
    showCard: true,
    showBadge: true,
  };
}

export function defaultAnimation(): MapAnimation {
  return {
    duration: 6,
    pause: 0.45,
    loop: false,
    movingDot: true,
    reveal: true,
  };
}

export function serializeDocument(doc: MapDocument): string {
  const journalSlug = doc.journalSlug?.trim();
  const regionName = doc.regionName?.trim();
  const regionPlaced =
    regionName &&
    Number.isFinite(doc.regionLat) &&
    Number.isFinite(doc.regionLng);
  const name = doc.name.trim() || doc.title;
  return JSON.stringify(
    {
      id: mapIdOr(doc.id, doc.title),
      name,
      title: doc.title,
      motion: doc.motion === "animated" ? "animated" : "static",
      ...(doc.updatedAt ? { updatedAt: doc.updatedAt } : {}),
      ...(journalSlug ? { journalSlug } : {}),
      width: doc.width,
      height: doc.height,
      projection: doc.projection,
      padding: doc.padding,
      minSpan: doc.minSpan,
      crop: doc.crop,
      frame: doc.frame,
      composition: doc.composition,
      theme: doc.theme,
      showRoute: doc.showRoute,
      ...(doc.routeNote ? { routeNote: doc.routeNote } : {}),
      ...(doc.badge ? { badge: doc.badge } : {}),
      ...(doc.boundary ? { boundary: doc.boundary } : {}),
      ...(doc.locatorRegion ? { locatorRegion: doc.locatorRegion } : {}),
      ...(doc.extent ? { extent: doc.extent } : {}),
      ...(doc.inset != null ? { inset: doc.inset } : {}),
      ...(doc.mapDx != null ? { mapDx: doc.mapDx } : {}),
      ...(doc.mapDy != null ? { mapDy: doc.mapDy } : {}),
      ...(doc.terrainDetail === "fine" ? { terrainDetail: "fine" } : {}),
      look: doc.look,
      animation: doc.animation,
      metrics: doc.metrics,
      ...(regionName ? { regionName } : {}),
      ...(regionPlaced ? { regionLat: doc.regionLat, regionLng: doc.regionLng } : {}),
      showLand: doc.showLand,
      showLakes: doc.showLakes,
      showTerrain: doc.showTerrain,
      locations: doc.locations.map((location) => {
        const nudge = location.nudge;
        const hasNudge = nudge && (nudge.x !== 0 || nudge.y !== 0);
        return {
          id: location.id,
          name: location.name,
          lat: roundDegree(location.lat),
          lng: roundDegree(location.lng),
          mark: location.mark,
          labelAnchor: location.labelAnchor,
          role: location.role,
          ...(location.leg ? { leg: location.leg } : {}),
          ...(hasNudge ? { nudge: { x: nudge.x, y: nudge.y } } : {}),
        };
      }),
      ...(doc.roadLegs && doc.roadLegs.length > 0
        ? {
            roadLegs: doc.roadLegs.map((leg) => ({
              from: [roundDegree(leg.from[0]), roundDegree(leg.from[1])],
              to: [roundDegree(leg.to[0]), roundDegree(leg.to[1])],
              points: leg.points.map((point) => [roundDegree(point[0]), roundDegree(point[1])]),
            })),
          }
        : {}),
    },
    null,
    2,
  );
}

export function normalizeDocument(value: unknown): MapDocument {
  const fallback = createDocument();
  if (!value || typeof value !== "object") return fallback;
  const record = value as Record<string, unknown>;
  const title = stringOr(record.title, fallback.title);
  const name = stringOr(record.name, "").trim() || title;
  const journalSlug = stringOr(record.journalSlug, "").trim();
  const updatedAt = stringOr(record.updatedAt, "").trim();
  const regionName = stringOr(record.regionName, "").trim();
  const regionLat = numberOr(record.regionLat, Number.NaN);
  const regionLng = numberOr(record.regionLng, Number.NaN);
  const locations = Array.isArray(record.locations)
    ? record.locations.flatMap((item) => normalizeLocation(item))
    : [];
  const used = new Set<string>();
  const uniqueLocations = locations.map((location) => {
    const id = location.id && !used.has(location.id) ? location.id : uniqueId(location.name, used);
    used.add(id);
    return { ...location, id };
  });
  const roadLegs = roadLegsOf(record.roadLegs);
  return {
    id: mapIdOr(stringOr(record.id, ""), title),
    name,
    title,
    motion: motionOr(record.motion, record.showRoute !== false),
    ...(updatedAt ? { updatedAt } : {}),
    ...(journalSlug ? { journalSlug } : {}),
    width: numberOr(record.width, fallback.width),
    height: numberOr(record.height, fallback.height),
    projection: projectionOr(record.projection),
    padding: numberOr(record.padding, fallback.padding),
    minSpan: numberOr(record.minSpan, fallback.minSpan),
    crop: numberOr(record.crop, fallback.crop),
    frame: frameOr(record.frame),
    composition: compositionOr(record.composition),
    theme: themeOr(record.theme),
    showRoute: record.showRoute !== false,
    ...(stringOr(record.routeNote, "").trim() ? { routeNote: stringOr(record.routeNote, "").trim() } : {}),
    ...(stringOr(record.badge, "").trim() ? { badge: stringOr(record.badge, "").trim() } : {}),
    ...(stringOr(record.boundary, "").trim() ? { boundary: stringOr(record.boundary, "").trim() } : {}),
    ...(stringOr(record.locatorRegion, "").trim()
      ? { locatorRegion: stringOr(record.locatorRegion, "").trim() }
      : {}),
    ...(extentOf(record.extent) ? { extent: extentOf(record.extent) } : {}),
    ...(insetOf(record.inset) != null ? { inset: insetOf(record.inset) } : {}),
    ...(mapDxOf(record.mapDx) != null ? { mapDx: mapDxOf(record.mapDx) } : {}),
    ...(mapDxOf(record.mapDy) != null ? { mapDy: mapDxOf(record.mapDy) } : {}),
    ...(record.terrainDetail === "fine" ? { terrainDetail: "fine" as const } : {}),
    look: lookOf(record.look),
    animation: animationOf(record.animation),
    metrics: metricsOf(record.metrics),
    ...(regionName ? { regionName } : {}),
    ...(regionName && Number.isFinite(regionLat) && Number.isFinite(regionLng)
      ? { regionLat, regionLng }
      : {}),
    showLand: record.showLand !== false,
    showLakes: record.showLakes !== false,
    showTerrain: record.showTerrain !== false,
    locations: uniqueLocations,
    ...(roadLegs ? { roadLegs } : {}),
  };
}

function normalizeLocation(value: unknown): Location[] {
  if (!value || typeof value !== "object") return [];
  const record = value as Record<string, unknown>;
  const lat = numberOr(record.lat, Number.NaN);
  const lng = numberOr(record.lng, Number.NaN);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return [];
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return [];
  const name = stringOr(record.name, "Place").trim() || "Place";
  return [
    {
      id: stringOr(record.id, ""),
      name,
      lat,
      lng,
      mark: markOr(record.mark),
      labelAnchor: anchorOr(record.labelAnchor),
      role: roleOr(record.role),
      ...(stringOr(record.leg, "").trim() ? { leg: stringOr(record.leg, "").trim() } : {}),
      ...nudgeOf(record.nudge),
    },
  ];
}

function nudgeOf(value: unknown): { nudge?: Nudge } {
  if (!value || typeof value !== "object") return {};
  const record = value as Record<string, unknown>;
  const x = numberOr(record.x, 0);
  const y = numberOr(record.y, 0);
  if (!Number.isFinite(x) || !Number.isFinite(y) || (x === 0 && y === 0)) return {};
  return { nudge: { x, y } };
}

function projectionOr(value: unknown): ProjectionKind {
  return value === "equirectangular" ? "equirectangular" : "mercator";
}

function frameOr(value: unknown): FrameKind {
  return value === "country" ? "country" : "places";
}

function compositionOr(value: unknown): CompositionKind {
  return value === "journey" ? "journey" : "locator";
}

function themeOr(value: unknown): ThemeKind {
  if (value === "dark" || value === "variables") return value;
  return "light";
}

function roleOr(value: unknown): PlaceRole {
  return value === "landmark" ? "landmark" : "stop";
}

function extentOf(value: unknown): [number, number, number, number] | undefined {
  if (!Array.isArray(value) || value.length !== 4) return undefined;
  const west = numberOr(value[0], Number.NaN);
  const south = numberOr(value[1], Number.NaN);
  const east = numberOr(value[2], Number.NaN);
  const north = numberOr(value[3], Number.NaN);
  if (![west, south, east, north].every(Number.isFinite) || !(east > west) || !(north > south)) {
    return undefined;
  }
  return [west, south, east, north];
}

function insetOf(value: unknown): number | undefined {
  const inset = numberOr(value, Number.NaN);
  if (!Number.isFinite(inset) || inset < 24 || inset > 180) return undefined;
  return inset;
}

function mapDxOf(value: unknown): number | undefined {
  const dx = numberOr(value, Number.NaN);
  if (!Number.isFinite(dx) || dx === 0 || Math.abs(dx) > 160) return undefined;
  return dx;
}

function lookOf(value: unknown): MapLook {
  const fallback = defaultLook();
  if (!value || typeof value !== "object") return fallback;
  const record = value as Record<string, unknown>;
  return {
    zoom: clampNumber(record.zoom, fallback.zoom, 0.6, 1.8),
    contourWidth: clampNumber(record.contourWidth, fallback.contourWidth, 0.3, 2.4),
    landTone: clampNumber(record.landTone, fallback.landTone, -40, 40),
    waterTone: clampNumber(record.waterTone, fallback.waterTone, -40, 40),
    dotScale: clampNumber(record.dotScale, fallback.dotScale, 0.6, 1.8),
    labelScale: clampNumber(record.labelScale, fallback.labelScale, 0.7, 1.6),
    routeWidth: clampNumber(record.routeWidth, fallback.routeWidth, 2, 14),
    routeMode: routeModeOr(record.routeMode),
    showLocator: record.showLocator !== false,
    locatorZoom: clampNumber(record.locatorZoom, fallback.locatorZoom, 1, 8),
    showCard: record.showCard !== false,
    showBadge: record.showBadge !== false,
  };
}

function motionOr(value: unknown, routeShown: boolean): MotionKind {
  if (value === "static" || value === "animated") return value;
  return routeShown ? "animated" : "static";
}

export function mapIdOr(value: string, title: string): string {
  const cleaned = slugify(value);
  if (cleaned) return cleaned;
  return slugify(title) || "map";
}

export function freshMapId(used: Set<string>): string {
  let id = `map-${Date.now().toString(36)}`;
  let count = 2;
  while (used.has(id)) {
    id = `map-${Date.now().toString(36)}-${count}`;
    count += 1;
  }
  return id;
}

function animationOf(value: unknown): MapAnimation {
  const fallback = defaultAnimation();
  if (!value || typeof value !== "object") return fallback;
  const record = value as Record<string, unknown>;
  return {
    duration: clampNumber(record.duration, fallback.duration, 2, 20),
    pause: clampNumber(record.pause, fallback.pause, 0, 2),
    loop: record.loop === true,
    movingDot: record.movingDot !== false,
    reveal: record.reveal !== false,
  };
}

function routeModeOr(value: unknown): RouteMode {
  return value === "curve" ? "curve" : "roads";
}

function clampNumber(value: unknown, fallback: number, min: number, max: number): number {
  const next = numberOr(value, fallback);
  if (!Number.isFinite(next)) return fallback;
  return Math.min(max, Math.max(min, next));
}

function metricsOf(value: unknown): Metric[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const record = item as Record<string, unknown>;
    const label = stringOr(record.label, "").trim();
    const metricValue = stringOr(record.value, "").trim();
    if (!label || !metricValue) return [];
    return [{ label, value: metricValue }];
  });
}

function markOr(value: unknown): Mark {
  return value === "pin" ? "pin" : "dot";
}

function anchorOr(value: unknown): LabelAnchor {
  switch (value) {
    case "n":
    case "e":
    case "s":
    case "w":
      return value;
    default:
      return "e";
  }
}

function roadLegsOf(value: unknown): RoadLeg[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const legs = value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const record = item as Record<string, unknown>;
    const from = positionOf(record.from);
    const to = positionOf(record.to);
    const points = Array.isArray(record.points)
      ? record.points.flatMap((point) => {
          const next = positionOf(point);
          return next ? [next] : [];
        })
      : [];
    if (!from || !to || points.length < 2) return [];
    return [{ from, to, points }];
  });
  return legs.length > 0 ? legs : undefined;
}

function positionOf(value: unknown): Position | null {
  if (!Array.isArray(value) || value.length < 2) return null;
  const lng = numberOr(value[0], Number.NaN);
  const lat = numberOr(value[1], Number.NaN);
  if (!Number.isFinite(lng) || !Number.isFinite(lat)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return [lng, lat];
}

function stringOr(value: unknown, fallback: string): string {
  return typeof value === "string" ? value : fallback;
}

function numberOr(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function roundDegree(value: number): number {
  return Math.round(value * 1e6) / 1e6;
}
