import type { TerrainShade } from "./types";

const USGS_EXPORT =
  "https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage";

type ElevationGrid = {
  west: number;
  south: number;
  east: number;
  north: number;
  width: number;
  height: number;
  values: Float32Array;
};

export async function loadTerrainShade(
  west: number,
  south: number,
  east: number,
  north: number,
  viewWidth: number,
  viewHeight: number,
  invert: (x: number, y: number) => [number, number] | null,
): Promise<TerrainShade | null> {
  if (!(east > west) || !(north > south)) return null;
  if (south < 24 || north > 50 || west < -125 || east > -66) return null;

  const padLng = (east - west) * 0.04;
  const padLat = (north - south) * 0.04;
  const request = {
    west: west - padLng,
    south: south - padLat,
    east: east + padLng,
    north: north + padLat,
  };
  const sampleW = clampSize(Math.round(viewWidth * 0.4), 180, 320);
  const sampleH = clampSize(Math.round(viewHeight * 0.4), 180, 320);
  const grid = await fetchElevation(request, sampleW, sampleH);
  if (!grid) return null;
  const shade = hillshade(grid);
  const warped = warpShade(grid, shade, viewWidth, viewHeight, invert);
  return { href: pngDataUrl(warped, viewWidth, viewHeight) };
}

function warpShade(
  grid: ElevationGrid,
  shade: Uint8Array,
  viewWidth: number,
  viewHeight: number,
  invert: (x: number, y: number) => [number, number] | null,
): Uint8Array {
  const out = new Uint8Array(viewWidth * viewHeight);
  const lngSpan = grid.east - grid.west;
  const latSpan = grid.north - grid.south;
  for (let y = 0; y < viewHeight; y++) {
    for (let x = 0; x < viewWidth; x++) {
      const point = invert(x + 0.5, y + 0.5);
      if (!point) {
        out[y * viewWidth + x] = 230;
        continue;
      }
      const gx = ((point[0] - grid.west) / lngSpan) * (grid.width - 1);
      const gy = ((grid.north - point[1]) / latSpan) * (grid.height - 1);
      out[y * viewWidth + x] = sampleShade(shade, grid.width, grid.height, gx, gy);
    }
  }
  return out;
}

function sampleShade(shade: Uint8Array, width: number, height: number, x: number, y: number): number {
  if (x < 0 || y < 0 || x > width - 1 || y > height - 1) return 230;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const x1 = Math.min(width - 1, x0 + 1);
  const y1 = Math.min(height - 1, y0 + 1);
  const tx = x - x0;
  const ty = y - y0;
  const a = shade[y0 * width + x0];
  const b = shade[y0 * width + x1];
  const c = shade[y1 * width + x0];
  const d = shade[y1 * width + x1];
  return Math.round(a * (1 - tx) * (1 - ty) + b * tx * (1 - ty) + c * (1 - tx) * ty + d * tx * ty);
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
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      response = await fetch(`${USGS_EXPORT}?${params.toString()}`, { signal: AbortSignal.timeout(45000) });
      if (response.ok) break;
    } catch {
      response = null;
    }
  }
  if (!response?.ok) return null;
  const buffer = await response.arrayBuffer();
  const values = readFloatTiff(buffer, width, height);
  if (!values) return null;
  let usable = 0;
  for (const value of values) {
    if (Number.isFinite(value) && value > -500) usable += 1;
  }
  if (usable < values.length * 0.6) return null;
  return { ...bounds, width, height, values };
}

function readFloatTiff(buffer: ArrayBuffer, expectW: number, expectH: number): Float32Array | null {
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
  if (width !== expectW || height !== expectH || bits !== 32 || compression !== 1 || sampleFormat !== 3) {
    return null;
  }
  const values = new Float32Array(width * height);
  const tileWidth = tagNumber(tags, 322, little);
  const tileHeight = tagNumber(tags, 323, little);
  if (tileWidth && tileHeight) {
    const offsets = tagNumbers(view, tags, 324, little);
    const tilesX = Math.ceil(width / tileWidth);
    if (!offsets) return null;
    for (let i = 0; i < offsets.length; i++) {
      const originX = (i % tilesX) * tileWidth;
      const originY = Math.floor(i / tilesX) * tileHeight;
      for (let row = 0; row < tileHeight; row++) {
        const y = originY + row;
        if (y >= height) break;
        for (let col = 0; col < tileWidth; col++) {
          const x = originX + col;
          if (x >= width) break;
          const at = offsets[i] + (row * tileWidth + col) * 4;
          if (at + 4 > view.byteLength) return null;
          values[y * width + x] = view.getFloat32(at, little);
        }
      }
    }
    return values;
  }
  const stripOffset = tagNumber(tags, 273, little);
  if (stripOffset == null) return null;
  for (let i = 0; i < values.length; i++) {
    const at = stripOffset + i * 4;
    if (at + 4 > view.byteLength) return null;
    values[i] = view.getFloat32(at, little);
  }
  return values;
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

function hillshade(grid: ElevationGrid): Uint8Array {
  const { width, height, values, west, east, south, north } = grid;
  const out = new Uint8Array(width * height);
  const midLat = ((south + north) / 2) * (Math.PI / 180);
  const dx = (((east - west) / Math.max(1, width - 1)) * 111320 * Math.cos(midLat));
  const dy = ((north - south) / Math.max(1, height - 1)) * 110540;
  const azimuth = (315 * Math.PI) / 180;
  const altitude = (42 * Math.PI) / 180;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const z = sample(values, width, height, x, y);
      if (z == null) {
        out[y * width + x] = 230;
        continue;
      }
      const zl = sample(values, width, height, x - 1, y) ?? z;
      const zr = sample(values, width, height, x + 1, y) ?? z;
      const zu = sample(values, width, height, x, y - 1) ?? z;
      const zd = sample(values, width, height, x, y + 1) ?? z;
      const dzdx = (zr - zl) / (2 * dx);
      const dzdy = (zu - zd) / (2 * dy);
      const slope = Math.atan(Math.hypot(dzdx, dzdy));
      const aspect = Math.atan2(dzdy, -dzdx);
      const lit =
        Math.sin(altitude) * Math.cos(slope) +
        Math.cos(altitude) * Math.sin(slope) * Math.cos(azimuth - aspect);
      const shade = Math.max(0, Math.min(1, lit));
      out[y * width + x] = Math.round(196 + shade * 42);
    }
  }
  return out;
}

function sample(values: Float32Array, width: number, height: number, x: number, y: number): number | null {
  const xx = Math.max(0, Math.min(width - 1, x));
  const yy = Math.max(0, Math.min(height - 1, y));
  const value = values[yy * width + xx];
  if (!Number.isFinite(value) || value < -500) return null;
  return value;
}

function pngDataUrl(gray: Uint8Array, width: number, height: number): string {
  const raw = new Uint8Array((width + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width + 1)] = 0;
    raw.set(gray.subarray(y * width, y * width + width), y * (width + 1) + 1);
  }
  const png = encodePng(raw, width, height);
  return `data:image/png;base64,${base64(png)}`;
}

function encodePng(raw: Uint8Array, width: number, height: number): Uint8Array {
  const signature = Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10);
  const ihdr = new Uint8Array(13);
  const ihdrView = new DataView(ihdr.buffer);
  ihdrView.setUint32(0, width);
  ihdrView.setUint32(4, height);
  ihdr[8] = 8;
  ihdr[9] = 0;
  const idat = zlibStore(raw);
  const parts = [signature, chunk("IHDR", ihdr), chunk("IDAT", idat), chunk("IEND", new Uint8Array())];
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  out[4] = type.charCodeAt(0);
  out[5] = type.charCodeAt(1);
  out[6] = type.charCodeAt(2);
  out[7] = type.charCodeAt(3);
  out.set(data, 8);
  view.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}

function zlibStore(data: Uint8Array): Uint8Array {
  const blocks: Uint8Array[] = [Uint8Array.of(0x78, 0x01)];
  let offset = 0;
  while (offset < data.length) {
    const size = Math.min(65535, data.length - offset);
    const last = offset + size >= data.length;
    const block = new Uint8Array(5 + size);
    block[0] = last ? 1 : 0;
    block[1] = size & 0xff;
    block[2] = size >>> 8;
    const nlen = ~size & 0xffff;
    block[3] = nlen & 0xff;
    block[4] = nlen >>> 8;
    block.set(data.subarray(offset, offset + size), 5);
    blocks.push(block);
    offset += size;
  }
  const adler = adler32(data);
  const tail = new Uint8Array(4);
  new DataView(tail.buffer).setUint32(0, adler);
  blocks.push(tail);
  const total = blocks.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(total);
  let cursor = 0;
  for (const part of blocks) {
    out.set(part, cursor);
    cursor += part.length;
  }
  return out;
}

function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of data) {
    crc ^= byte;
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function adler32(data: Uint8Array): number {
  let a = 1;
  let b = 0;
  for (const byte of data) {
    a = (a + byte) % 65521;
    b = (b + a) % 65521;
  }
  return ((b << 16) | a) >>> 0;
}

function base64(data: Uint8Array): string {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  let out = "";
  for (let i = 0; i < data.length; i += 3) {
    const a = data[i];
    const b = i + 1 < data.length ? data[i + 1] : 0;
    const c = i + 2 < data.length ? data[i + 2] : 0;
    const triple = (a << 16) | (b << 8) | c;
    out += alphabet[(triple >> 18) & 63];
    out += alphabet[(triple >> 12) & 63];
    out += i + 1 < data.length ? alphabet[(triple >> 6) & 63] : "=";
    out += i + 2 < data.length ? alphabet[triple & 63] : "=";
  }
  return out;
}

function clampSize(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
