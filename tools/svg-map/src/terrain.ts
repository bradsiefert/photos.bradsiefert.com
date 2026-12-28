import type { TerrainContours, TerrainLine } from "./types";

const USGS_EXPORT =
  "https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage";

export type ElevationGrid = {
  west: number;
  south: number;
  east: number;
  north: number;
  originLng: number;
  originLat: number;
  scaleX: number;
  scaleY: number;
  width: number;
  height: number;
  values: Float32Array;
};

type Segment = {
  a: string;
  b: string;
  ax: number;
  ay: number;
  bx: number;
  by: number;
};

export function frameInUnitedStates(west: number, south: number, east: number, north: number): boolean {
  return south >= 24 && north <= 50 && west >= -125 && east <= -66;
}

export async function loadTerrainContours(
  west: number,
  south: number,
  east: number,
  north: number,
  viewWidth: number,
  viewHeight: number,
  detail: "standard" | "fine" = "standard",
): Promise<TerrainContours | null> {
  if (!(east > west) || !(north > south)) return null;
  if (!frameInUnitedStates(west, south, east, north)) return null;

  const grid = await loadElevationGrid(west, south, east, north, viewWidth, viewHeight, detail);
  if (!grid || !gridCoversBounds(grid, west, south, east, north)) return null;
  const interval = detail === "fine" ? 40 : chooseInterval(grid, viewWidth, viewHeight);
  const traced = traceContours(grid, interval);
  const lines = detail === "fine" ? thinSteepContours(traced, grid, interval, viewWidth, viewHeight) : traced;
  if (lines.length === 0) return null;
  return { interval, lines, detail };
}

export function contourPath(
  line: TerrainLine,
  project: (lng: number, lat: number) => [number, number] | null,
): string | null {
  const projected: Array<[number, number]> = [];
  for (const [lng, lat] of line.points) {
    const point = project(lng, lat);
    if (!point) {
      if (projected.length >= 2) break;
      projected.length = 0;
      continue;
    }
    projected.push(point);
  }
  if (projected.length < 2) return null;
  const smoothed = chaikin(projected, 3);
  const simplified = simplify(smoothed, 0.55);
  if (simplified.length < 2) return null;
  if (tooSmall(simplified)) return null;
  return polylinePath(simplified);
}

function chooseInterval(grid: ElevationGrid, viewWidth: number, viewHeight: number): number {
  const samples: number[] = [];
  for (const value of grid.values) {
    if (Number.isFinite(value) && value > -500) samples.push(value);
  }
  samples.sort((a, b) => a - b);
  const low = samples[Math.floor(samples.length * 0.08)] ?? 0;
  const high = samples[Math.floor(samples.length * 0.96)] ?? low + 100;
  const relief = Math.max(40, high - low);
  const candidates = [20, 40, 50, 80, 100, 200, 250, 400, 500, 1000];
  const target = relief / 13;
  let interval = candidates[0];
  let best = Infinity;
  for (const candidate of candidates) {
    const score = Math.abs(candidate - target);
    if (score < best) {
      best = score;
      interval = candidate;
    }
  }

  const midLat = ((grid.south + grid.north) / 2) * (Math.PI / 180);
  const metersX = ((grid.east - grid.west) * 111320 * Math.cos(midLat)) / Math.max(1, grid.width - 1);
  const metersY = ((grid.north - grid.south) * 110540) / Math.max(1, grid.height - 1);
  const pxX = viewWidth / Math.max(1, grid.width - 1);
  const pxY = viewHeight / Math.max(1, grid.height - 1);
  const spacings: number[] = [];
  for (let y = 1; y < grid.height - 1; y += 2) {
    for (let x = 1; x < grid.width - 1; x += 2) {
      const z = grid.values[y * grid.width + x];
      const zr = grid.values[y * grid.width + x + 1];
      const zd = grid.values[(y + 1) * grid.width + x];
      if (![z, zr, zd].every((value) => Number.isFinite(value) && value > -500)) continue;
      const slope = Math.hypot((zr - z) / metersX, (zd - z) / metersY);
      if (slope < 0.04) continue;
      const spacingM = interval / slope;
      const spacingPx = spacingM / Math.max(metersX / pxX, metersY / pxY);
      spacings.push(spacingPx);
    }
  }
  spacings.sort((a, b) => a - b);
  const tight = spacings[Math.floor(spacings.length * 0.18)];
  if (tight !== undefined && tight < 8) {
    const next = candidates.find((candidate) => candidate > interval);
    if (next) interval = next;
  }
  if (tight !== undefined && tight < 5) {
    const next = candidates.find((candidate) => candidate > interval);
    if (next) interval = next;
  }
  return interval;
}

function traceContours(grid: ElevationGrid, interval: number): TerrainLine[] {
  const lines: TerrainLine[] = [];
  let min = Infinity;
  let max = -Infinity;
  for (const value of grid.values) {
    if (!Number.isFinite(value) || value < -500) continue;
    if (value < min) min = value;
    if (value > max) max = value;
  }
  if (!(max > min)) return lines;
  const start = Math.max(interval, Math.ceil(min / interval) * interval);
  const indexStep = interval * 5;
  let levels = 0;
  for (let elevation = start; elevation <= max && levels < 48; elevation += interval) {
    levels += 1;
    const segments = marchingSquares(grid, elevation);
    for (const points of stitch(segments)) {
      if (points.length < 2) continue;
      lines.push({
        elevation,
        index: Math.abs(elevation / indexStep - Math.round(elevation / indexStep)) < 1e-6,
        points,
      });
    }
  }
  return lines;
}

function thinSteepContours(
  lines: TerrainLine[],
  grid: ElevationGrid,
  interval: number,
  viewWidth: number,
  viewHeight: number,
): TerrainLine[] {
  const midLat = ((grid.south + grid.north) / 2) * (Math.PI / 180);
  const metersX = ((grid.east - grid.west) * 111320 * Math.cos(midLat)) / Math.max(1, grid.width - 1);
  const metersY = ((grid.north - grid.south) * 110540) / Math.max(1, grid.height - 1);
  const pxPerMeter = Math.max(
    viewWidth / Math.max(1, (grid.east - grid.west) * 111320 * Math.cos(midLat)),
    viewHeight / Math.max(1, (grid.north - grid.south) * 110540),
  );
  return lines.filter((line) => {
    if (line.index || line.points.length < 3) return true;
    const closed =
      Math.hypot(line.points[0][0] - line.points[line.points.length - 1][0], line.points[0][1] - line.points[line.points.length - 1][1]) <
      0.0008;
    if (closed) return true;
    let tight = 0;
    let samples = 0;
    const step = Math.max(1, Math.floor(line.points.length / 24));
    for (let i = 0; i < line.points.length; i += step) {
      const [lng, lat] = line.points[i];
      const slope = slopeAt(grid, lng, lat, metersX, metersY);
      if (slope == null) continue;
      samples += 1;
      const spacingPx = (interval / Math.max(slope, 0.001)) * pxPerMeter;
      if (spacingPx < 3.4) tight += 1;
    }
    return samples === 0 || tight / samples < 0.55;
  });
}

function slopeAt(
  grid: ElevationGrid,
  lng: number,
  lat: number,
  metersX: number,
  metersY: number,
): number | null {
  const gx = Math.round((lng - grid.originLng) / grid.scaleX - 0.5);
  const gy = Math.round((grid.originLat - lat) / grid.scaleY - 0.5);
  if (gx <= 0 || gy <= 0 || gx >= grid.width - 1 || gy >= grid.height - 1) return null;
  const left = sample(grid, gx - 1, gy);
  const right = sample(grid, gx + 1, gy);
  const up = sample(grid, gx, gy - 1);
  const down = sample(grid, gx, gy + 1);
  if (left == null || right == null || up == null || down == null) return null;
  return Math.hypot((right - left) / (2 * metersX), (down - up) / (2 * metersY));
}

function marchingSquares(grid: ElevationGrid, elevation: number): Segment[] {
  const segments: Segment[] = [];
  const { width, height } = grid;
  for (let y = 0; y < height - 1; y++) {
    for (let x = 0; x < width - 1; x++) {
      const z0 = sample(grid, x, y);
      const z1 = sample(grid, x + 1, y);
      const z2 = sample(grid, x + 1, y + 1);
      const z3 = sample(grid, x, y + 1);
      if (z0 == null || z1 == null || z2 == null || z3 == null) continue;
      let code = 0;
      if (z0 >= elevation) code |= 1;
      if (z1 >= elevation) code |= 2;
      if (z2 >= elevation) code |= 4;
      if (z3 >= elevation) code |= 8;
      if (code === 0 || code === 15) continue;
      const bottom = lerpEdge(grid, x, y, x + 1, y, z0, z1, elevation);
      const right = lerpEdge(grid, x + 1, y, x + 1, y + 1, z1, z2, elevation);
      const top = lerpEdge(grid, x, y + 1, x + 1, y + 1, z3, z2, elevation);
      const left = lerpEdge(grid, x, y, x, y + 1, z0, z3, elevation);
      const edges = caseEdges(code, z0, z1, z2, z3, elevation);
      for (const [from, to] of edges) {
        const start = edgePoint(from, bottom, right, top, left);
        const end = edgePoint(to, bottom, right, top, left);
        segments.push({
          a: edgeKey(from, x, y),
          b: edgeKey(to, x, y),
          ax: start[0],
          ay: start[1],
          bx: end[0],
          by: end[1],
        });
      }
    }
  }
  return segments;
}

function caseEdges(
  code: number,
  z0: number,
  z1: number,
  z2: number,
  z3: number,
  elevation: number,
): Array<[number, number]> {
  switch (code) {
    case 1:
    case 14:
      return [[3, 0]];
    case 2:
    case 13:
      return [[0, 1]];
    case 3:
    case 12:
      return [[3, 1]];
    case 4:
    case 11:
      return [[1, 2]];
    case 6:
    case 9:
      return [[0, 2]];
    case 7:
    case 8:
      return [[3, 2]];
    case 5: {
      const center = (z0 + z1 + z2 + z3) / 4;
      return center >= elevation ? [[3, 2], [0, 1]] : [[3, 0], [1, 2]];
    }
    case 10: {
      const center = (z0 + z1 + z2 + z3) / 4;
      return center >= elevation ? [[3, 0], [1, 2]] : [[0, 1], [3, 2]];
    }
    default:
      return [];
  }
}

function edgePoint(
  edge: number,
  bottom: [number, number],
  right: [number, number],
  top: [number, number],
  left: [number, number],
): [number, number] {
  switch (edge) {
    case 0:
      return bottom;
    case 1:
      return right;
    case 2:
      return top;
    case 3:
      return left;
    default:
      return bottom;
  }
}

function edgeKey(edge: number, x: number, y: number): string {
  switch (edge) {
    case 0:
      return `h:${x}:${y}`;
    case 1:
      return `v:${x + 1}:${y}`;
    case 2:
      return `h:${x}:${y + 1}`;
    case 3:
      return `v:${x}:${y}`;
    default:
      return `h:${x}:${y}`;
  }
}

function lerpEdge(
  grid: ElevationGrid,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  z0: number,
  z1: number,
  elevation: number,
): [number, number] {
  const span = z1 - z0;
  const t = span === 0 ? 0.5 : (elevation - z0) / span;
  const clamped = Math.max(0, Math.min(1, t));
  const gx = x0 + (x1 - x0) * clamped;
  const gy = y0 + (y1 - y0) * clamped;
  return gridCoordinate(grid, gx, gy);
}

function stitch(segments: Segment[]): Array<Array<[number, number]>> {
  const unused = new Set(segments.map((_, index) => index));
  const byEdge = new Map<string, number[]>();
  segments.forEach((segment, index) => {
    for (const key of [segment.a, segment.b]) {
      const list = byEdge.get(key);
      if (list) list.push(index);
      else byEdge.set(key, [index]);
    }
  });
  const lines: Array<Array<[number, number]>> = [];
  while (unused.size > 0) {
    const startIndex = unused.values().next().value;
    if (startIndex === undefined) break;
    unused.delete(startIndex);
    const start = segments[startIndex];
    const points: Array<[number, number]> = [
      [start.ax, start.ay],
      [start.bx, start.by],
    ];
    let head = start.a;
    let tail = start.b;
    let grew = true;
    while (grew) {
      grew = false;
      const nextTail = nextSegment(byEdge, unused, tail);
      if (nextTail !== null) {
        const segment = segments[nextTail];
        unused.delete(nextTail);
        if (segment.a === tail) {
          points.push([segment.bx, segment.by]);
          tail = segment.b;
        } else {
          points.push([segment.ax, segment.ay]);
          tail = segment.a;
        }
        grew = true;
      }
      const nextHead = nextSegment(byEdge, unused, head);
      if (nextHead !== null) {
        const segment = segments[nextHead];
        unused.delete(nextHead);
        if (segment.a === head) {
          points.unshift([segment.bx, segment.by]);
          head = segment.b;
        } else {
          points.unshift([segment.ax, segment.ay]);
          head = segment.a;
        }
        grew = true;
      }
    }
    lines.push(points);
  }
  return lines;
}

function nextSegment(byEdge: Map<string, number[]>, unused: Set<number>, key: string): number | null {
  const list = byEdge.get(key);
  if (!list) return null;
  for (const index of list) {
    if (unused.has(index)) return index;
  }
  return null;
}

function chaikin(points: Array<[number, number]>, iterations: number): Array<[number, number]> {
  let current = points;
  const closed =
    points.length > 3 &&
    Math.hypot(points[0][0] - points[points.length - 1][0], points[0][1] - points[points.length - 1][1]) < 0.8;
  for (let step = 0; step < iterations; step++) {
    if (current.length < 3) break;
    const next: Array<[number, number]> = [];
    const last = closed ? current.length : current.length - 1;
    if (!closed) next.push(current[0]);
    for (let i = 0; i < last; i++) {
      const a = current[i];
      const b = current[(i + 1) % current.length];
      next.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25]);
      next.push([a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    if (!closed) next.push(current[current.length - 1]);
    else next.push(next[0]);
    current = next;
  }
  return current;
}

function simplify(points: Array<[number, number]>, epsilon: number): Array<[number, number]> {
  if (points.length <= 2) return points;
  const closed =
    points.length > 3 &&
    Math.hypot(points[0][0] - points[points.length - 1][0], points[0][1] - points[points.length - 1][1]) < 0.8;
  if (closed) {
    const open = simplifyOpen(points.slice(0, -1), epsilon);
    if (open.length < 3) return points.slice(0, 3);
    return [...open, open[0]];
  }
  return simplifyOpen(points, epsilon);
}

function simplifyOpen(points: Array<[number, number]>, epsilon: number): Array<[number, number]> {
  if (points.length <= 2) return points;
  const keep = new Uint8Array(points.length);
  keep[0] = 1;
  keep[points.length - 1] = 1;
  const stack: Array<[number, number]> = [[0, points.length - 1]];
  while (stack.length > 0) {
    const span = stack.pop();
    if (!span) break;
    const [start, end] = span;
    let farthest = 0;
    let index = start;
    const ax = points[start][0];
    const ay = points[start][1];
    const bx = points[end][0];
    const by = points[end][1];
    const dx = bx - ax;
    const dy = by - ay;
    const length = Math.hypot(dx, dy) || 1;
    for (let i = start + 1; i < end; i++) {
      const distance = Math.abs(dy * points[i][0] - dx * points[i][1] + bx * ay - by * ax) / length;
      if (distance > farthest) {
        farthest = distance;
        index = i;
      }
    }
    if (farthest > epsilon) {
      keep[index] = 1;
      stack.push([start, index], [index, end]);
    }
  }
  return points.filter((_, index) => keep[index] === 1);
}

function tooSmall(points: Array<[number, number]>): boolean {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let length = 0;
  for (let i = 0; i < points.length; i++) {
    const [x, y] = points[i];
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
    if (i > 0) length += Math.hypot(x - points[i - 1][0], y - points[i - 1][1]);
  }
  const closed = Math.hypot(points[0][0] - points[points.length - 1][0], points[0][1] - points[points.length - 1][1]) < 1.2;
  if (closed && (length < 42 || Math.hypot(maxX - minX, maxY - minY) < 16)) return true;
  return length < 10;
}

function polylinePath(points: Array<[number, number]>): string {
  return points
    .map((point, index) => `${index === 0 ? "M" : "L"}${round(point[0])} ${round(point[1])}`)
    .join("");
}

function round(value: number): string {
  return String(Math.round(value * 10) / 10);
}

async function fetchElevation(
  bounds: { west: number; south: number; east: number; north: number },
  width: number,
  height: number,
): Promise<ElevationGrid | null> {
  const params = new URLSearchParams({
    bbox: `${bounds.west},${bounds.south},${bounds.east},${bounds.north}`,
    bboxSR: "4326",
    imageSR: "4326",
    size: `${width},${height}`,
    format: "tiff",
    pixelType: "F32",
    interpolation: "RSP_BilinearInterpolation",
    f: "image",
  });
  let response: Response | null = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      response = await fetch(`${USGS_EXPORT}?${params.toString()}`, { signal: AbortSignal.timeout(45000) });
      if (response.ok) break;
    } catch {
      response = null;
    }
  }
  if (!response?.ok) return null;
  const buffer = await response.arrayBuffer();
  const grid = elevationGridFromTiff(buffer, width, height);
  if (!grid) return null;
  let usable = 0;
  for (const value of grid.values) {
    if (Number.isFinite(value) && value > -500) usable += 1;
  }
  if (usable < grid.values.length * 0.45) return null;
  return grid;
}

export async function loadElevationGrid(
  west: number,
  south: number,
  east: number,
  north: number,
  viewWidth: number,
  viewHeight: number,
  detail: "standard" | "fine" = "standard",
): Promise<ElevationGrid | null> {
  if (!(east > west) || !(north > south)) return null;
  if (!frameInUnitedStates(west, south, east, north)) return null;
  const padLng = (east - west) * 0.04;
  const padLat = (north - south) * 0.04;
  const request = {
    west: west - padLng,
    south: south - padLat,
    east: east + padLng,
    north: north + padLat,
  };
  // Multiples of the 128px tile size. Other sizes have come back with empty tiles.
  const sampleSize = detail === "fine" ? 768 : viewWidth >= 700 || viewHeight >= 700 ? 384 : 128;
  const sizes = [sampleSize];
  if (sampleSize === 768) sizes.push(512, 384);
  else if (sampleSize === 384) sizes.push(256);
  for (const size of sizes) {
    const grid = await fetchElevation(request, size, size);
    if (grid && gridCoversBounds(grid, west, south, east, north)) return grid;
  }
  return null;
}

export function gridCoversBounds(
  grid: ElevationGrid,
  west: number,
  south: number,
  east: number,
  north: number,
): boolean {
  const lngSlack = Math.max(1e-4, (east - west) * 0.01);
  const latSlack = Math.max(1e-4, (north - south) * 0.01);
  return (
    grid.west <= west + lngSlack &&
    grid.east >= east - lngSlack &&
    grid.south <= south + latSlack &&
    grid.north >= north - latSlack
  );
}

export function gridCoordinate(grid: ElevationGrid, gx: number, gy: number): [number, number] {
  return [grid.originLng + (gx + 0.5) * grid.scaleX, grid.originLat - (gy + 0.5) * grid.scaleY];
}

export function sampleGridElevation(grid: ElevationGrid, lng: number, lat: number): number | null {
  const gx = (lng - grid.originLng) / grid.scaleX - 0.5;
  const gy = (grid.originLat - lat) / grid.scaleY - 0.5;
  if (gx < -1e-6 || gy < -1e-6 || gx > grid.width - 1 + 1e-6 || gy > grid.height - 1 + 1e-6) return null;
  const clampedX = Math.min(grid.width - 1, Math.max(0, gx));
  const clampedY = Math.min(grid.height - 1, Math.max(0, gy));
  const x0 = Math.floor(clampedX);
  const y0 = Math.floor(clampedY);
  const x1 = Math.min(grid.width - 1, x0 + 1);
  const y1 = Math.min(grid.height - 1, y0 + 1);
  const tx = clampedX - x0;
  const ty = clampedY - y0;
  const z00 = sample(grid, x0, y0);
  const z10 = sample(grid, x1, y0);
  const z01 = sample(grid, x0, y1);
  const z11 = sample(grid, x1, y1);
  if (z00 == null || z10 == null || z01 == null || z11 == null) return null;
  return z00 * (1 - tx) * (1 - ty) + z10 * tx * (1 - ty) + z01 * (1 - tx) * ty + z11 * tx * ty;
}

export function elevationGridFromTiff(
  buffer: ArrayBuffer,
  expectW?: number,
  expectH?: number,
): ElevationGrid | null {
  const parsed = readFloatTiff(buffer, expectW, expectH);
  if (!parsed) return null;
  const { width, height, values, originLng, originLat, scaleX, scaleY } = parsed;
  if (!(scaleX > 0) || !(scaleY > 0)) return null;
  const west = originLng + 0.5 * scaleX;
  const north = originLat - 0.5 * scaleY;
  const east = originLng + (width - 0.5) * scaleX;
  const south = originLat - (height - 0.5) * scaleY;
  return { west, south, east, north, originLng, originLat, scaleX, scaleY, width, height, values };
}

function readFloatTiff(
  buffer: ArrayBuffer,
  expectW?: number,
  expectH?: number,
): {
  width: number;
  height: number;
  values: Float32Array;
  originLng: number;
  originLat: number;
  scaleX: number;
  scaleY: number;
} | null {
  const view = new DataView(buffer);
  if (view.byteLength < 8) return null;
  const little = view.getUint16(0, false) === 0x4949;
  if (!little && view.getUint16(0, false) !== 0x4d4d) return null;
  const ifd = view.getUint32(4, little);
  if (ifd + 2 > view.byteLength) return null;
  const count = view.getUint16(ifd, little);
  const tags = new Map<number, { type: number; count: number; value: number }>();
  for (let i = 0; i < count; i++) {
    const entry = ifd + 2 + i * 12;
    if (entry + 12 > view.byteLength) return null;
    tags.set(view.getUint16(entry, little), {
      type: view.getUint16(entry + 2, little),
      count: view.getUint32(entry + 4, little),
      value: view.getUint32(entry + 8, little),
    });
  }
  const width = tagNumber(tags, 256, little);
  const height = tagNumber(tags, 257, little);
  const bits = tagNumber(tags, 258, little);
  const compression = tagNumber(tags, 259, little);
  const sampleFormat = tagNumber(tags, 339, little) ?? 1;
  if (width == null || height == null || bits !== 32 || compression !== 1 || sampleFormat !== 3) {
    return null;
  }
  if ((expectW != null && width !== expectW) || (expectH != null && height !== expectH)) {
    return null;
  }
  const scale = tagDoubles(view, tags, 33550, little);
  const tie = tagDoubles(view, tags, 33922, little);
  if (!scale || scale.length < 2 || !tie || tie.length < 6) return null;
  const originLng = tie[3];
  const originLat = tie[4];
  const scaleX = scale[0];
  const scaleY = scale[1];
  const values = new Float32Array(width * height);
  values.fill(Number.NaN);
  const tileWidth = tagNumber(tags, 322, little);
  const tileHeight = tagNumber(tags, 323, little);
  if (tileWidth && tileHeight) {
    const offsets = tagNumbers(view, tags, 324, little);
    const byteCounts = tagNumbers(view, tags, 325, little);
    const tilesX = Math.ceil(width / tileWidth);
    if (!offsets) return null;
    for (let i = 0; i < offsets.length; i++) {
      const offset = offsets[i];
      const byteCount = byteCounts?.[i] ?? tileWidth * tileHeight * 4;
      if (!offset || byteCount < tileWidth * tileHeight * 4) continue;
      const originX = (i % tilesX) * tileWidth;
      const originY = Math.floor(i / tilesX) * tileHeight;
      for (let row = 0; row < tileHeight; row++) {
        const y = originY + row;
        if (y >= height) break;
        for (let col = 0; col < tileWidth; col++) {
          const x = originX + col;
          if (x >= width) break;
          const at = offset + (row * tileWidth + col) * 4;
          if (at + 4 > view.byteLength) return null;
          values[y * width + x] = saneElevation(view.getFloat32(at, little));
        }
      }
    }
    return { width, height, values, originLng, originLat, scaleX, scaleY };
  }
  const stripOffset = tagNumber(tags, 273, little);
  if (stripOffset == null) return null;
  for (let i = 0; i < values.length; i++) {
    const at = stripOffset + i * 4;
    if (at + 4 > view.byteLength) return null;
    values[i] = saneElevation(view.getFloat32(at, little));
  }
  return { width, height, values, originLng, originLat, scaleX, scaleY };
}

function tagDoubles(
  view: DataView,
  tags: Map<number, { type: number; count: number; value: number }>,
  tag: number,
  little: boolean,
): number[] | null {
  const entry = tags.get(tag);
  if (!entry || entry.type !== 12 || entry.count < 1) return null;
  const out: number[] = [];
  for (let i = 0; i < entry.count; i++) {
    const at = entry.value + i * 8;
    if (at + 8 > view.byteLength) return null;
    out.push(view.getFloat64(at, little));
  }
  return out;
}

function tagNumber(
  tags: Map<number, { type: number; count: number; value: number }>,
  tag: number,
  little: boolean,
): number | null {
  const entry = tags.get(tag);
  if (!entry || entry.count !== 1) return null;
  if (entry.type === 3) return little ? entry.value & 0xffff : entry.value >>> 16;
  return entry.value;
}

function tagNumbers(
  view: DataView,
  tags: Map<number, { type: number; count: number; value: number }>,
  tag: number,
  little: boolean,
): number[] | null {
  const entry = tags.get(tag);
  if (!entry) return null;
  if (entry.count === 1) return [entry.value];
  const size = entry.type === 3 ? 2 : 4;
  const out: number[] = [];
  for (let i = 0; i < entry.count; i++) {
    const at = entry.value + i * size;
    if (at + size > view.byteLength) return null;
    out.push(size === 2 ? view.getUint16(at, little) : view.getUint32(at, little));
  }
  return out;
}

function sample(grid: ElevationGrid, x: number, y: number): number | null {
  const value = grid.values[y * grid.width + x];
  if (!Number.isFinite(value) || value < -500 || value > 9000) return null;
  return value;
}

function saneElevation(value: number): number {
  if (!Number.isFinite(value) || value < -500 || value > 9000) return Number.NaN;
  return value;
}

