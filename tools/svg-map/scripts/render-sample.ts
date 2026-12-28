import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { normalizeDocument } from "../src/document.ts";
import { parseGeoJsonPoints, parsePlaceLines } from "../src/parse.ts";
import {
  frameLatitudeSpan,
  invertMapPoint,
  projectMapPoint,
  renderMap,
} from "../src/render.ts";
import { journeyContourCoverageIssues, journeyLayoutIssues } from "../src/journey-layout.ts";
import { journeyRoadRouteIssues, journeyVisibleBounds, renderJourney } from "../src/journey.ts";
import { loadDetailedShore } from "../src/shore.ts";
import { elevationGridFromTiff, gridCoordinate, gridCoversBounds, loadTerrainContours, sampleGridElevation } from "../src/terrain.ts";
import type { FeatureCollection, Geography, MapDocument } from "../src/types.ts";

const root = resolve(import.meta.dirname, "..");

function loadCollection(name: string): FeatureCollection {
  const parsed: unknown = JSON.parse(readFileSync(resolve(root, "data", name), "utf8"));
  if (!parsed || typeof parsed !== "object") throw new Error(`${name} is empty`);
  const record = parsed as FeatureCollection;
  if (record.type !== "FeatureCollection" || !Array.isArray(record.features)) {
    throw new Error(`${name} is not a FeatureCollection`);
  }
  return record;
}

const geography: Geography = {
  land: loadCollection("land.geojson"),
  lakes: loadCollection("lakes.geojson"),
  countries: loadCollection("countries.geojson"),
};

const failures: string[] = [];

function check(label: string, condition: boolean): void {
  if (!condition) failures.push(label);
}

const sample = normalizeDocument(
  JSON.parse(readFileSync(resolve(root, "maps", "grand-cayman.json"), "utf8")),
);
const svg = renderMap(sample, geography);
const landPaths = pathsWithClass(svg, "map-land");
const dots = svg.match(/class="map-mark map-mark-dot"/g) ?? [];
const pins = svg.match(/class="map-mark map-mark-pin"/g) ?? [];

check("viewBox is 1080 by 720", svg.includes('viewBox="0 0 1080 720"'));
check("land path is present", landPaths.length >= 1 && landPaths[0].length > 200);
check("four dots", dots.length === 4);
check("no pin", pins.length === 0);
check("region name", svg.includes(">GRAND CAYMAN<"));
check("italic place labels", svg.includes('font-style="italic"'));
check("white ground", svg.includes('fill="#ffffff"'));
check("no shore stroke", !svg.includes("stroke="));
for (const name of ["George Town", "Seven Mile Beach", "Rum Point", "Stingray City"]) {
  check(`label ${name}`, svg.includes(`>${name}<`));
}
check("cayman stays a coast map", !svg.includes('class="map-contour"'));
check("journal slug is stored as a string attribute", svg.includes('data-journal-slug="sample/grand-cayman"'));

const projected = projectMapPoint(sample, -81.380778, 19.295355, geography);
const inverted = projected ? invertMapPoint(sample, projected[0], projected[1], geography) : null;
check(
  "project and invert agree",
  inverted !== null &&
    projected !== null &&
    Math.abs(inverted[0] + 81.380778) < 0.02 &&
    Math.abs(inverted[1] - 19.295355) < 0.02 &&
    projected[0] > 0 &&
    projected[0] < 1080 &&
    projected[1] > 0 &&
    projected[1] < 720,
);

const lines = parsePlaceLines("George Town, Cayman, 19.2, -81.3\nnope\nRum Point, 19.36, -81.282\n");
check("line parser keeps a comma inside the name", lines.places[0]?.name === "George Town, Cayman");
check("line parser reads two places", lines.places.length === 2);
check("line parser reports the bad line", lines.errors.length === 1);

const geojson = parseGeoJsonPoints(
  JSON.stringify({
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        properties: { name: "Bodden Town" },
        geometry: { type: "Point", coordinates: [-81.25, 19.28] },
      },
    ],
  }),
);
check("geojson parser reads a named point", geojson.places[0]?.name === "Bodden Town" && geojson.places[0]?.lng === -81.25);

const wide: MapDocument = {
  ...sample,
  locations: [
    { id: "south", name: "South", lat: 5, lng: 0, mark: "dot", labelAnchor: "e" },
    { id: "north", name: "North", lat: 40, lng: 3, mark: "dot", labelAnchor: "w" },
  ],
};
const span = frameLatitudeSpan(wide);
check("wide latitude span is flagged by the threshold", span !== null && span > 20);

const georef = elevationGridFromTiff(catalinaGeorefFixture());
const corner = georef ? gridCoordinate(georef, 0, 0) : null;
const sampled = georef ? sampleGridElevation(georef, -118.495, 33.495) : null;
check("catalina contours use the GeoTIFF extent", corner !== null && Math.abs(corner[0] + 118.495) < 1e-9 && Math.abs(corner[1] - 33.495) < 1e-9);
check("request bbox is not the contour transform", georef !== null && Math.abs(georef.north - 33.42) > 0.05);
check("georeferenced sample reads the marked cell", sampled !== null && Math.abs(sampled - 42) < 0.01);
const shifted = elevationGridFromTiff(shiftedExtentFixture());
const shiftedSample = shifted ? sampleGridElevation(shifted, -111.78, 34.82) : null;
const requestSample = shifted
  ? sampleGridElevation(
      {
        ...shifted,
        originLng: -111.82,
        originLat: 34.89,
        scaleX: 0.0225,
        scaleY: 0.025,
        west: -111.82,
        east: -111.73,
        south: 34.79,
        north: 34.89,
      },
      -111.78,
      34.82,
    )
  : null;
check("returned extent places the summit on the marked cell", shiftedSample !== null && Math.abs(shiftedSample - 1492) < 0.01);
check("requested bbox is the wrong contour transform", requestSample === null || Math.abs(requestSample - 1492) > 1);

const teton = normalizeDocument(
  JSON.parse(readFileSync(resolve(root, "maps", "grand-teton-journey.json"), "utf8")),
);
const tetonGeography: Geography = {
  ...geography,
  locator: loadCollection("us-locator.geojson"),
  park: loadCollection("grand-teton-boundary.geojson"),
};
const tetonSvg = renderMap(teton, tetonGeography);
check("journey artwork omits the sample-order note", !tetonSvg.includes("Sample order"));
check("journey json keeps the sample-order note", (teton.routeNote ?? "").includes("Sample order"));
check("journey route joins the stops", tetonSvg.includes('class="journey-route"'));
const tetonWithoutRoads = { ...teton, roadLegs: undefined };
const tetonCurveSvg = renderMap(tetonWithoutRoads, tetonGeography);
check("journey falls back to a curve when roads are absent", tetonCurveSvg.includes('data-route="curve"'));
check("grand teton sample keeps cached road legs", (teton.roadLegs?.length ?? 0) >= 3);
for (const issue of journeyRoadRouteIssues(teton, tetonGeography, tetonSvg)) {
  check(`grand teton roads: ${issue}`, false);
}
check("grand teton roads stay on roads", tetonSvg.includes('data-leg="drive" data-route="road"') && !tetonSvg.includes('data-leg="drive" data-route="curve"'));
check("journey numbers the first stop", tetonSvg.includes(">1</text>"));
check("journey keeps the summit as a landmark", tetonSvg.includes('class="journey-landmark"'));
check("journey draws the skyline badge", tetonSvg.includes('data-badge="teton-skyline"'));
check("journey card shows the journal dates", tetonSvg.includes("MAY 18-21 2025"));
check("journey card keeps dates as a subtitle", tetonSvg.includes('class="journey-card-dates"'));
for (const issue of journeyLayoutIssues(tetonSvg)) check(`grand teton layout: ${issue}`, false);
const tetonDark = renderMap({ ...teton, theme: "dark" }, tetonGeography);
check("dark journey uses the dark ground", tetonDark.includes("#121212"));
check("journey embeds a subset font", tetonSvg.includes("@font-face") && tetonSvg.includes("JetBrains Mono"));
check("saved teton map still opens with the locator", teton.look.locatorZoom === 1 && tetonSvg.includes('class="journey-locator"'));
const hiddenLocator = renderMap({ ...teton, look: { ...teton.look, showLocator: false } }, tetonGeography);
check("locator hide removes the country circle", !hiddenLocator.includes('class="journey-locator"'));
  const zoomedLocator = renderMap({ ...teton, look: { ...teton.look, locatorZoom: 4 } }, tetonGeography);
check("locator zoom keeps the marker", zoomedLocator.includes('class="journey-locator-pin"') && zoomedLocator.includes('data-zoom="4"') && zoomedLocator.includes('r="3.4"'));

for (const name of ["sedona-journey.json", "catalina-island-journey.json"]) {
  const journey = normalizeDocument(JSON.parse(readFileSync(resolve(root, "maps", name), "utf8")));
  const journeySvg = renderMap(journey, tetonGeography);
  check(`${name} omits a route`, !journeySvg.includes('class="journey-route"'));
  check(`${name} uses unnumbered dots`, !journeySvg.includes(">1</text>"));
  check(`${name} omits placeholder counts`, !journeySvg.includes("???"));
  check(`${name} locator pin stays small`, journeySvg.includes('class="journey-locator-pin"') && journeySvg.includes('r="3.4"'));
  for (const issue of journeyLayoutIssues(journeySvg)) check(`${name} layout: ${issue}`, false);
}

const coastalIssues = journeyLayoutIssues(
  `<svg viewBox="0 0 1080 1024" data-coast="ocean"><circle class="journey-map-disk" cx="500" cy="440" r="392" fill="var(--map-land, #ddd9d2)" /><g class="journey-locator" data-cx="900" data-cy="700" data-r="126"></g><rect class="journey-card-surface" x="48" y="832" width="984" height="144" /><path class="journey-ocean" d="M0 0L10 0" stroke="#8d99a1" /></svg>`,
);
check("coastal check flags land fill on a water frame", coastalIssues.includes("coastal frame leaves non-land as land fill"));
check("coastal check flags a stroked ocean edge", coastalIssues.includes("ocean outline follows a data-extent edge"));
check("coastal check flags land in a corner region", coastalIssues.includes("coastal corner region is not water"));

const lakesDoc: MapDocument = {
  id: "lake-michigan",
  name: "Lake Michigan",
  title: "Lake Michigan",
  motion: "static",
  width: 1080,
  height: 420,
  projection: "mercator",
  padding: 0.12,
  minSpan: 1,
  crop: 0.04,
  frame: "places",
  showLand: true,
  showLakes: true,
  locations: [
    { id: "milwaukee", name: "Milwaukee", lat: 43.04, lng: -87.91, mark: "dot", labelAnchor: "w" },
    { id: "muskegon", name: "Muskegon", lat: 43.23, lng: -86.25, mark: "dot", labelAnchor: "e" },
  ],
};
const lakeSvg = renderMap(lakesDoc, geography);
check("lakes draw on a Great Lakes frame", pathsWithClass(lakeSvg, "map-lake").length > 0);

const clippedContours = `<svg viewBox="0 0 1080 1024"><circle class="journey-map-disk" cx="500" cy="440" r="392" /><path class="journey-contour" d="M420 360L660 360L660 520L420 520L420 360" /></svg>`;
check("clipped contours fail the circle coverage check", journeyContourCoverageIssues(clippedContours).length > 0);
const coveringPoints = Array.from({ length: 36 }, (_, index) => {
  const angle = (index / 36) * Math.PI * 2;
  return `${index === 0 ? "M" : "L"}${(500 + Math.cos(angle) * 370).toFixed(1)} ${(440 + Math.sin(angle) * 370).toFixed(1)}`;
}).join("");
const coveringContours = `<svg viewBox="0 0 1080 1024"><circle class="journey-map-disk" cx="500" cy="440" r="392" /><path class="journey-contour" d="${coveringPoints}" /></svg>`;
check("edge-to-edge contours pass the circle coverage check", journeyContourCoverageIssues(coveringContours).length === 0);
check(
  "a short elevation grid does not cover the visible frame",
  !gridCoversBounds(
    {
      west: -111.1,
      south: 43.5,
      east: -110.6,
      north: 43.9,
      originLng: -111.1,
      originLat: 43.9,
      scaleX: 0.01,
      scaleY: 0.01,
      width: 4,
      height: 4,
      values: new Float32Array(16),
    },
    -111.34,
    43.29,
    -110.16,
    44.15,
  ),
);

await checkLandContours("grand-teton-journey.json", tetonGeography);
await checkLandContours("sedona-journey.json", tetonGeography);
await checkLandContours("catalina-island-journey.json", tetonGeography);

const outPath = "/tmp/grand-cayman.svg";
writeFileSync(outPath, svg);

const labels = [...svg.matchAll(/<text\b([^>]*)>([^<]*)<\/text>/g)].map((match) => {
  const x = match[1].match(/\bx="([^"]+)"/)?.[1];
  const y = match[1].match(/\by="([^"]+)"/)?.[1];
  return `${match[2]} @ ${x},${y}`;
});

if (failures.length > 0) {
  console.error(failures.join("\n"));
  process.exit(1);
}

console.log(
  `grand cayman: ${landPaths.length} land, ${dots.length} dots, ${pins.length} pins, ${svg.length} bytes`,
);
console.log(labels.join("\n"));
console.log(`lakes: ${pathsWithClass(lakeSvg, "map-lake").length} shapes`);
console.log(`wrote ${outPath}`);

function catalinaGeorefFixture(): ArrayBuffer {
  const width = 4;
  const height = 4;
  const values = new Float32Array(width * height);
  values[0] = 42;
  values[1] = 42;
  values[width] = 42;
  values[width + 1] = 42;
  const pixelBytes = values.byteLength;
  const scaleOffset = 8 + 2 + 12 * 10 + 4;
  const tieOffset = scaleOffset + 24;
  const pixelOffset = tieOffset + 48;
  const bytes = new ArrayBuffer(pixelOffset + pixelBytes);
  const view = new DataView(bytes);
  view.setUint16(0, 0x4949, true);
  view.setUint16(2, 42, true);
  view.setUint32(4, 8, true);
  view.setUint16(8, 10, true);
  const entries: Array<[number, number, number, number]> = [
    [256, 3, 1, width],
    [257, 3, 1, height],
    [258, 3, 1, 32],
    [259, 3, 1, 1],
    [273, 4, 1, pixelOffset],
    [277, 3, 1, 1],
    [278, 3, 1, height],
    [339, 3, 1, 3],
    [33550, 12, 3, scaleOffset],
    [33922, 12, 6, tieOffset],
  ];
  entries.forEach((entry, index) => {
    const at = 10 + index * 12;
    view.setUint16(at, entry[0], true);
    view.setUint16(at + 2, entry[1], true);
    view.setUint32(at + 4, entry[2], true);
    if (entry[1] === 3) view.setUint16(at + 8, entry[3], true);
    else view.setUint32(at + 8, entry[3], true);
  });
  view.setFloat64(scaleOffset, 0.01, true);
  view.setFloat64(scaleOffset + 8, 0.01, true);
  view.setFloat64(scaleOffset + 16, 0, true);
  const tie = [0, 0, 0, -118.5, 33.5, 0];
  tie.forEach((value, index) => view.setFloat64(tieOffset + index * 8, value, true));
  values.forEach((value, index) => view.setFloat32(pixelOffset + index * 4, value, true));
  return bytes;
}

function shiftedExtentFixture(): ArrayBuffer {
  const width = 4;
  const height = 4;
  const values = new Float32Array(width * height);
  values[2 * width + 1] = 1492;
  const pixelBytes = values.byteLength;
  const scaleOffset = 8 + 2 + 12 * 10 + 4;
  const tieOffset = scaleOffset + 24;
  const pixelOffset = tieOffset + 48;
  const bytes = new ArrayBuffer(pixelOffset + pixelBytes);
  const view = new DataView(bytes);
  view.setUint16(0, 0x4949, true);
  view.setUint16(2, 42, true);
  view.setUint32(4, 8, true);
  view.setUint16(8, 10, true);
  const entries: Array<[number, number, number, number]> = [
    [256, 3, 1, width],
    [257, 3, 1, height],
    [258, 3, 1, 32],
    [259, 3, 1, 1],
    [273, 4, 1, pixelOffset],
    [277, 3, 1, 1],
    [278, 3, 1, height],
    [339, 3, 1, 3],
    [33550, 12, 3, scaleOffset],
    [33922, 12, 6, tieOffset],
  ];
  entries.forEach((entry, index) => {
    const at = 10 + index * 12;
    view.setUint16(at, entry[0], true);
    view.setUint16(at + 2, entry[1], true);
    view.setUint32(at + 4, entry[2], true);
    if (entry[1] === 3) view.setUint16(at + 8, entry[3], true);
    else view.setUint32(at + 8, entry[3], true);
  });
  view.setFloat64(scaleOffset, 0.04, true);
  view.setFloat64(scaleOffset + 8, 0.04, true);
  view.setFloat64(scaleOffset + 16, 0, true);
  const tie = [0, 0, 0, -111.84, 34.92, 0];
  tie.forEach((value, index) => view.setFloat64(tieOffset + index * 8, value, true));
  values.forEach((value, index) => view.setFloat32(pixelOffset + index * 4, value, true));
  return bytes;
}

async function checkLandContours(name: string, base: Geography): Promise<void> {
  const journey = normalizeDocument(JSON.parse(readFileSync(resolve(root, "maps", name), "utf8")));
  const bounds = journeyVisibleBounds(journey);
  check(`${name} has visible bounds`, bounds !== null);
  if (!bounds) return;
  const terrain = await loadTerrainContours(
    bounds[0],
    bounds[1],
    bounds[2],
    bounds[3],
    1080,
    1080,
    journey.terrainDetail === "fine" ? "fine" : "standard",
  );
  let shore = await loadDetailedShore(bounds[0], bounds[1], bounds[2], bounds[3]);
  for (let attempt = 0; attempt < 2 && !shore; attempt++) {
    shore = await loadDetailedShore(bounds[0], bounds[1], bounds[2], bounds[3]);
  }
  check(`${name} loads contours for the visible frame`, terrain !== null && terrain.lines.length > 0);
  if (name === "catalina-island-journey.json") check("catalina loads a coastal shore", shore !== null);
  const svg = renderJourney(
    journey,
    { ...base, terrain, water: shore?.water ?? null, shoreLand: shore?.land ?? null },
    "light",
  );
  for (const issue of journeyContourCoverageIssues(svg)) check(`${name} contour coverage: ${issue}`, false);
}

function pathsWithClass(source: string, className: string): string[] {
  const found: string[] = [];
  for (const match of source.matchAll(/<path\b([^>]*)>/g)) {
    const attrs = match[1];
    if (!attrs.includes(`class="${className}"`)) continue;
    const d = attrs.match(/\bd="([^"]*)"/);
    if (d) found.push(d[1]);
  }
  return found;
}
