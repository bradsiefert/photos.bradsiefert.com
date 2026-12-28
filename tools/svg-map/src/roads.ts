import type { Feature, FeatureCollection, Geometry, Position } from "./types";
import { frameInUnitedStates } from "./terrain";

const TIGER =
  "https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/Transportation/MapServer";

export async function loadRoads(
  west: number,
  south: number,
  east: number,
  north: number,
): Promise<FeatureCollection | null> {
  if (!(east > west) || !(north > south)) return null;
  if (!frameInUnitedStates(west, south, east, north)) return null;
  const layers = await Promise.all([
    queryRoads(2, west, south, east, north),
    queryRoads(6, west, south, east, north),
    queryRoads(8, west, south, east, north),
  ]);
  const features = layers.flatMap((layer) => layer ?? []);
  if (features.length === 0) return null;
  return { type: "FeatureCollection", features };
}

export function roadRoute(
  roads: FeatureCollection,
  from: Position,
  to: Position,
): Position[] | null {
  const graph = buildGraph(roads);
  if (graph.nodes.size === 0) return null;
  const start = nearestNode(graph, from);
  const end = nearestNode(graph, to);
  if (!start || !end) return null;
  const path = shortestPath(graph, start, end);
  if (!path || path.length < 2) return null;
  return [from, ...path, to];
}

type Graph = {
  nodes: Map<string, Position>;
  edges: Map<string, Array<{ to: string; cost: number }>>;
};

function buildGraph(roads: FeatureCollection): Graph {
  const nodes = new Map<string, Position>();
  const edges = new Map<string, Array<{ to: string; cost: number }>>();
  for (const feature of roads.features) {
    for (const line of linesOf(feature.geometry)) {
      for (let i = 1; i < line.length; i++) {
        const a = line[i - 1];
        const b = line[i];
        const ka = keyOf(a);
        const kb = keyOf(b);
        nodes.set(ka, a);
        nodes.set(kb, b);
        const cost = Math.hypot(a[0] - b[0], a[1] - b[1]);
        link(edges, ka, kb, cost);
        link(edges, kb, ka, cost);
      }
    }
  }
  return { nodes, edges };
}

function shortestPath(graph: Graph, start: string, end: string): Position[] | null {
  const dist = new Map<string, number>([[start, 0]]);
  const prev = new Map<string, string>();
  const open = new Set<string>([start]);
  while (open.size > 0) {
    let current = "";
    let best = Infinity;
    for (const id of open) {
      const score = dist.get(id) ?? Infinity;
      if (score < best) {
        best = score;
        current = id;
      }
    }
    open.delete(current);
    if (current === end) break;
    for (const edge of graph.edges.get(current) ?? []) {
      const next = best + edge.cost;
      if (next < (dist.get(edge.to) ?? Infinity)) {
        dist.set(edge.to, next);
        prev.set(edge.to, current);
        open.add(edge.to);
      }
    }
  }
  if (!prev.has(end) && start !== end) return null;
  const keys = [end];
  let cursor = end;
  while (cursor !== start) {
    const parent = prev.get(cursor);
    if (!parent) return null;
    keys.push(parent);
    cursor = parent;
  }
  keys.reverse();
  return keys.flatMap((id) => {
    const point = graph.nodes.get(id);
    return point ? [point] : [];
  });
}

function nearestNode(graph: Graph, point: Position): string | null {
  let best: string | null = null;
  let bestDist = 0.035;
  for (const [id, node] of graph.nodes) {
    const dist = Math.hypot(node[0] - point[0], node[1] - point[1]);
    if (dist < bestDist) {
      bestDist = dist;
      best = id;
    }
  }
  return best;
}

async function queryRoads(
  layer: number,
  west: number,
  south: number,
  east: number,
  north: number,
): Promise<Feature[] | null> {
  const features: Feature[] = [];
  for (let offset = 0; offset < 8000; offset += 1000) {
    const params = new URLSearchParams({
      where: "1=1",
      geometry: `${west},${south},${east},${north}`,
      geometryType: "esriGeometryEnvelope",
      inSR: "4326",
      spatialRel: "esriSpatialRelIntersects",
      outFields: "NAME,MTFCC",
      returnGeometry: "true",
      outSR: "4326",
      resultOffset: String(offset),
      resultRecordCount: "1000",
      f: "geojson",
    });
    let page: FeatureCollection | null = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const response = await fetch(`${TIGER}/${layer}/query?${params.toString()}`, {
          signal: AbortSignal.timeout(30000),
        });
        if (!response.ok) continue;
        const parsed: unknown = await response.json();
        if (parsed && typeof parsed === "object" && (parsed as FeatureCollection).type === "FeatureCollection") {
          page = parsed as FeatureCollection;
          break;
        }
      } catch {
        page = null;
      }
    }
    if (!page) return features.length > 0 ? features : null;
    features.push(...page.features.filter((feature) => linesOf(feature.geometry).length > 0));
    if (page.features.length < 1000) break;
  }
  return features;
}

function linesOf(geometry: Geometry | null): Position[][] {
  if (!geometry) return [];
  switch (geometry.type) {
    case "LineString":
      return [geometry.coordinates];
    case "MultiLineString":
      return geometry.coordinates;
    case "Point":
    case "MultiPoint":
    case "Polygon":
    case "MultiPolygon":
    case "GeometryCollection":
      return [];
    default: {
      const unknown: never = geometry;
      throw new Error(`Unknown geometry: ${String(unknown)}`);
    }
  }
}

export function simplifyRoad(points: Position[], tolerance = 0.00035): Position[] {
  if (points.length <= 2) return points;
  const keep = new Array<boolean>(points.length).fill(false);
  keep[0] = true;
  keep[points.length - 1] = true;
  const stack: Array<[number, number]> = [[0, points.length - 1]];
  while (stack.length > 0) {
    const [start, end] = stack.pop() ?? [0, 0];
    let farthest = 0;
    let index = start;
    for (let i = start + 1; i < end; i++) {
      const dist = pointLineDistance(points[i], points[start], points[end]);
      if (dist > farthest) {
        farthest = dist;
        index = i;
      }
    }
    if (farthest > tolerance) {
      keep[index] = true;
      stack.push([start, index], [index, end]);
    }
  }
  return points.filter((_, index) => keep[index]);
}

function pointLineDistance(point: Position, start: Position, end: Position): number {
  const dx = end[0] - start[0];
  const dy = end[1] - start[1];
  const length = Math.hypot(dx, dy);
  if (length === 0) return Math.hypot(point[0] - start[0], point[1] - start[1]);
  return Math.abs(dy * point[0] - dx * point[1] + end[0] * start[1] - end[1] * start[0]) / length;
}

function keyOf(point: Position): string {
  return `${point[0].toFixed(5)},${point[1].toFixed(5)}`;
}

function link(edges: Map<string, Array<{ to: string; cost: number }>>, from: string, to: string, cost: number): void {
  const list = edges.get(from) ?? [];
  list.push({ to, cost });
  edges.set(from, list);
}
