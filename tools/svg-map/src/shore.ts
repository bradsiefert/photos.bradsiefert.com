import { frameInUnitedStates } from "./terrain";
import type { Feature, FeatureCollection, Geometry, Position } from "./types";

const NHD = "https://hydro.nationalmap.gov/arcgis/rest/services/nhd/MapServer";

export type DetailedShore = {
  water: FeatureCollection;
  land: FeatureCollection;
};

export async function loadDetailedShore(
  west: number,
  south: number,
  east: number,
  north: number,
): Promise<DetailedShore | null> {
  if (!(east > west) || !(north > south)) return null;
  if (!frameInUnitedStates(west, south, east, north)) return null;
  const offset = Math.max(0.00008, Math.min(0.0004, Math.max(east - west, north - south) / 1400));
  const lakes = await queryLayer(
    12,
    "AREASQKM>=0.45 AND FTYPE IN (390,436)",
    west,
    south,
    east,
    north,
    offset,
  );
  const ocean = await queryLayer(9, "FTYPE=445", west, south, east, north, offset);
  if (!lakes && !ocean) return null;
  const waterFeatures = [
    ...(lakes ?? []).map((feature) => withKind(feature, "lake")),
    ...(ocean ?? []).map((feature) => withKind(feature, "ocean")),
  ];
  const landFeatures: Feature[] = [];
  for (const feature of ocean ?? []) {
    for (const ring of holeRings(feature.geometry)) {
      if (ring.length < 16) continue;
      landFeatures.push({
        type: "Feature",
        properties: null,
        geometry: { type: "Polygon", coordinates: [ring] },
      });
    }
  }
  return {
    water: { type: "FeatureCollection", features: waterFeatures },
    land: { type: "FeatureCollection", features: landFeatures },
  };
}

async function queryLayer(
  layer: number,
  where: string,
  west: number,
  south: number,
  east: number,
  north: number,
  offset: number,
): Promise<Feature[] | null> {
  const features: Feature[] = [];
  let start = 0;
  for (let page = 0; page < 6; page++) {
    const params = new URLSearchParams({
      where,
      geometry: `${west},${south},${east},${north}`,
      geometryType: "esriGeometryEnvelope",
      inSR: "4326",
      spatialRel: "esriSpatialRelIntersects",
      outFields: "GNIS_NAME,AREASQKM,FTYPE",
      returnGeometry: "true",
      outSR: "4326",
      maxAllowableOffset: String(offset),
      geometryPrecision: "5",
      resultOffset: String(start),
      resultRecordCount: "400",
      f: "geojson",
    });
    let response: Response | null = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        response = await fetch(`${NHD}/${layer}/query?${params.toString()}`, {
          signal: AbortSignal.timeout(45000),
        });
        if (response.ok) break;
      } catch {
        response = null;
      }
    }
    if (!response?.ok) return features.length > 0 ? features : null;
    const parsed: unknown = await response.json();
    const pageFeatures = readFeatures(parsed);
    features.push(...pageFeatures);
    if (pageFeatures.length < 400) break;
    start += pageFeatures.length;
  }
  return features;
}

function withKind(feature: Feature, kind: "lake" | "ocean"): Feature {
  return {
    ...feature,
    properties: { ...(feature.properties ?? {}), kind, FTYPE: kind === "ocean" ? 445 : feature.properties?.FTYPE },
  };
}

function readFeatures(value: unknown): Feature[] {
  if (!value || typeof value !== "object") return [];
  const record = value as { features?: unknown };
  if (!Array.isArray(record.features)) return [];
  const features: Feature[] = [];
  for (const item of record.features) {
    if (!item || typeof item !== "object") continue;
    const feature = item as { geometry?: unknown; properties?: unknown };
    const geometry = readGeometry(feature.geometry);
    if (!geometry) continue;
    features.push({
      type: "Feature",
      properties:
        feature.properties && typeof feature.properties === "object"
          ? (feature.properties as Record<string, unknown>)
          : null,
      geometry,
    });
  }
  return features;
}

function readGeometry(value: unknown): Geometry | null {
  if (!value || typeof value !== "object") return null;
  const record = value as { type?: unknown; coordinates?: unknown };
  if (record.type === "Polygon" && Array.isArray(record.coordinates)) {
    const rings = readRings(record.coordinates);
    return rings ? { type: "Polygon", coordinates: rings } : null;
  }
  if (record.type === "MultiPolygon" && Array.isArray(record.coordinates)) {
    const polygons: Position[][][] = [];
    for (const polygon of record.coordinates) {
      if (!Array.isArray(polygon)) continue;
      const rings = readRings(polygon);
      if (rings) polygons.push(rings);
    }
    return polygons.length > 0 ? { type: "MultiPolygon", coordinates: polygons } : null;
  }
  return null;
}

function readRings(value: unknown[]): Position[][] | null {
  const rings: Position[][] = [];
  for (const ring of value) {
    if (!Array.isArray(ring) || ring.length < 4) continue;
    const points: Position[] = [];
    for (const point of ring) {
      if (!Array.isArray(point) || typeof point[0] !== "number" || typeof point[1] !== "number") continue;
      points.push([point[0], point[1]]);
    }
    if (points.length >= 4) rings.push(points);
  }
  return rings.length > 0 ? rings : null;
}

function holeRings(geometry: Geometry | null): Position[][] {
  if (!geometry) return [];
  if (geometry.type === "Polygon") return geometry.coordinates.slice(1);
  if (geometry.type === "MultiPolygon") {
    return geometry.coordinates.flatMap((polygon) => polygon.slice(1));
  }
  return [];
}
