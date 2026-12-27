import sampleDocument from "../maps/grand-cayman.json";
import tetonDocument from "../maps/grand-teton-journey.json";
import sedonaDocument from "../maps/sedona-journey.json";
import catalinaDocument from "../maps/catalina-island-journey.json";
import locatorRaw from "../data/us-locator.geojson?raw";
import parkRaw from "../data/grand-teton-boundary.geojson?raw";
import landRaw from "../data/land.geojson?raw";
import lakesRaw from "../data/lakes.geojson?raw";
import countriesRaw from "../data/countries.geojson?raw";
import { createDocument, normalizeDocument, serializeDocument, slugify, uniqueId } from "./document";
import { parseGeoJsonPoints, parsePlaceLines } from "./parse";
import { renderJourney } from "./journey";
import { frameLatitudeSpan, invertMapPoint, projectMapPoint, renderMap, visibleBounds } from "./render";
import { loadRoads } from "./roads";
import { loadDetailedShore } from "./shore";
import { frameInUnitedStates, loadTerrainContours } from "./terrain";
import "./style.css";
import type {
  FeatureCollection,
  Geography,
  LabelAnchor,
  MapDocument,
  PlaceDraft,
  ThemeKind,
} from "./types";

const locator = loadCollection(locatorRaw);
const grandTetonBoundary = loadCollection(parkRaw);
const geography: Geography = {
  land: loadCollection(landRaw),
  lakes: loadCollection(lakesRaw),
  countries: loadCollection(countriesRaw),
  locator,
};

let doc: MapDocument = createDocument();
let selectedId: string | null = null;
let terrainToken = 0;
let terrainKey = "";

const titleInput = requiredInput("map-title");
const slugInput = requiredInput("journal-slug");
const widthInput = requiredInput("map-width");
const heightInput = requiredInput("map-height");
const projectionInput = requiredSelect("map-projection");
const paddingInput = requiredInput("map-padding");
const minSpanInput = requiredInput("map-min-span");
const cropInput = requiredInput("map-crop");
const frameInput = requiredSelect("map-frame");
const compositionInput = requiredSelect("map-composition");
const themeInput = requiredSelect("map-theme");
const regionInput = requiredInput("region-name");
const routeNoteInput = requiredInput("route-note");
const badgeInput = requiredInput("map-badge");
const boundaryInput = requiredInput("map-boundary");
const locatorRegionInput = requiredInput("locator-region");
const metricsInput = requiredTextArea("map-metrics");
const showLandInput = requiredCheckbox("show-land");
const showLakesInput = requiredCheckbox("show-lakes");
const showTerrainInput = requiredCheckbox("show-terrain");
const showRouteInput = requiredCheckbox("show-route");
const linesInput = requiredTextArea("paste-lines");
const geoJsonInput = requiredTextArea("paste-geojson");
const locationList = requiredElement("location-list");
const locationColumns = requiredElement("location-columns");
const status = requiredElement("map-status");
const spanWarning = requiredElement("span-warning");
const spanWarningText = requiredElement("span-warning-text");
const preview = requiredElement("map-preview");

requiredElement("add-lines").addEventListener("click", () => {
  const result = parsePlaceLines(linesInput.value);
  if (result.places.length === 0) {
    setStatus(result.errors[0] ?? "Add a line of Name, latitude, longitude.");
    return;
  }
  addPlaces(result.places, false);
  linesInput.value = "";
  setStatus(addedMessage(result.places.length, result.errors));
});

requiredElement("add-geojson").addEventListener("click", () => {
  const result = parseGeoJsonPoints(geoJsonInput.value);
  if (result.places.length === 0) {
    setStatus(result.errors[0] ?? "No GeoJSON points in that text.");
    return;
  }
  addPlaces(result.places, false);
  geoJsonInput.value = "";
  setStatus(addedMessage(result.places.length, result.errors));
});

requiredElement("download-svg").addEventListener("click", () => {
  download(`${fileBase()}.svg`, renderMap(doc, geography), "image/svg+xml");
});

requiredElement("download-light").addEventListener("click", () => {
  download(`${fileBase()}-light.svg`, themedSvg("light"), "image/svg+xml");
});

requiredElement("download-dark").addEventListener("click", () => {
  download(`${fileBase()}-dark.svg`, themedSvg("dark"), "image/svg+xml");
});

requiredElement("download-json").addEventListener("click", () => {
  download(`${fileBase()}.json`, `${serializeDocument(doc)}\n`, "application/json");
});

requiredElement("load-sample").addEventListener("click", () => {
  loadDocument(sampleDocument, "Loaded the Grand Cayman sample.");
});

requiredElement("load-teton").addEventListener("click", () => {
  loadDocument(tetonDocument, "Loaded the Grand Teton journey sample. The route order is a sample.");
});

requiredElement("load-sedona").addEventListener("click", () => {
  loadDocument(sedonaDocument, "Loaded the Sedona journey sample. Stop order is not numbered.");
});

requiredElement("load-catalina").addEventListener("click", () => {
  loadDocument(catalinaDocument, "Loaded the Catalina Island journey sample. Stop order is not numbered.");
});

requiredElement("use-equirectangular").addEventListener("click", () => {
  doc.projection = "equirectangular";
  projectionInput.value = "equirectangular";
  renderPreview();
  setStatus("Projection set to equirectangular.");
});

titleInput.addEventListener("input", () => {
  doc.title = titleInput.value;
  doc.id = slugify(doc.title) || "map";
  renderPreview();
});

slugInput.addEventListener("input", () => {
  const slug = slugInput.value.trim();
  if (slug) doc.journalSlug = slug;
  else delete doc.journalSlug;
  renderPreview();
});

bindNumber(widthInput, (value) => {
  doc.width = value;
});
bindNumber(heightInput, (value) => {
  doc.height = value;
});
bindNumber(paddingInput, (value) => {
  doc.padding = value;
});
bindNumber(minSpanInput, (value) => {
  doc.minSpan = value;
});
bindNumber(cropInput, (value) => {
  doc.crop = value;
});

frameInput.addEventListener("change", () => {
  doc.frame = frameInput.value === "country" ? "country" : "places";
  renderPreview();
});

compositionInput.addEventListener("change", () => {
  doc.composition = compositionInput.value === "journey" ? "journey" : "locator";
  renderPreview();
});

themeInput.addEventListener("change", () => {
  doc.theme = themeValue(themeInput.value);
  renderPreview();
});

routeNoteInput.addEventListener("input", () => {
  const note = routeNoteInput.value.trim();
  if (note) doc.routeNote = note;
  else delete doc.routeNote;
  renderPreview();
});

badgeInput.addEventListener("input", () => {
  const badge = badgeInput.value.trim();
  if (badge) doc.badge = badge;
  else delete doc.badge;
  renderPreview();
});

boundaryInput.addEventListener("input", () => {
  const boundary = boundaryInput.value.trim();
  if (boundary) doc.boundary = boundary;
  else delete doc.boundary;
  applyBoundary();
  renderPreview();
});

locatorRegionInput.addEventListener("input", () => {
  const region = locatorRegionInput.value.trim();
  if (region) doc.locatorRegion = region;
  else delete doc.locatorRegion;
  renderPreview();
});

metricsInput.addEventListener("input", () => {
  doc.metrics = parseMetrics(metricsInput.value);
  renderPreview();
});

showRouteInput.addEventListener("change", () => {
  doc.showRoute = showRouteInput.checked;
  renderPreview();
});

regionInput.addEventListener("input", () => {
  const name = regionInput.value.trim();
  if (name) doc.regionName = name;
  else delete doc.regionName;
  renderPreview();
});

projectionInput.addEventListener("change", () => {
  doc.projection = projectionInput.value === "equirectangular" ? "equirectangular" : "mercator";
  renderPreview();
});

showLandInput.addEventListener("change", () => {
  doc.showLand = showLandInput.checked;
  renderPreview();
});

showLakesInput.addEventListener("change", () => {
  doc.showLakes = showLakesInput.checked;
  renderPreview();
});

showTerrainInput.addEventListener("change", () => {
  doc.showTerrain = showTerrainInput.checked;
  renderPreview();
});

locationList.addEventListener("input", (event) => {
  const row = eventTargetRow(event);
  if (!row) return;
  readRow(row);
  renderPreview();
});

locationList.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const move = target.closest<HTMLElement>(".location-move");
  if (move) {
    const row = move.closest<HTMLElement>(".location-row");
    const id = row?.dataset.locationId;
    if (!id) return;
    moveLocation(id, move.dataset.direction === "up" ? -1 : 1);
    return;
  }
  const remove = target.closest(".location-remove");
  if (remove) {
    const row = remove.closest<HTMLElement>(".location-row");
    const id = row?.dataset.locationId;
    if (!id) return;
    doc.locations = doc.locations.filter((location) => location.id !== id);
    if (selectedId === id) selectedId = null;
    paintLocations();
    renderPreview();
    setStatus("Removed a place.");
    return;
  }
  const row = target.closest<HTMLElement>(".location-row");
  if (row?.dataset.locationId) markSelected(row.dataset.locationId);
});

writeSettings();
paintLocations();
renderPreview();

function addPlaces(places: PlaceDraft[], focus: boolean): void {
  const used = new Set(doc.locations.map((location) => location.id));
  let lastId = "";
  for (const place of places) {
    const id = uniqueId(place.name, used);
    used.add(id);
    doc.locations.push({
      id,
      name: place.name,
      lat: place.lat,
      lng: place.lng,
      mark: "dot",
      labelAnchor: "e",
      role: "stop",
    });
    lastId = id;
  }
  selectedId = lastId;
  paintLocations();
  if (focus && lastId) {
    const input = document.querySelector<HTMLInputElement>(
      `.location-row[data-location-id="${CSS.escape(lastId)}"] .location-name`,
    );
    input?.focus();
    input?.select();
  }
  renderPreview();
}

function paintLocations(): void {
  locationColumns.hidden = doc.locations.length === 0;
  locationList.replaceChildren();
  if (doc.locations.length === 0) {
    const empty = document.createElement("p");
    empty.className = "location-empty";
    empty.textContent = "No places yet.";
    locationList.append(empty);
    return;
  }
  for (const location of doc.locations) locationList.append(createRow(location));
}

function createRow(location: MapDocument["locations"][number]): HTMLElement {
  const row = document.createElement("div");
  row.className = "location-row";
  if (location.id === selectedId) row.classList.add("location-row-selected");
  row.dataset.locationId = location.id;
  row.append(
    textControl("location-name", location.name, "Place name"),
    numberControl("location-lat", location.lat, "Latitude", "0.000001"),
    numberControl("location-lng", location.lng, "Longitude", "0.000001"),
    choiceControl(
      "location-role",
      "Role",
      [
        ["stop", "Stop"],
        ["landmark", "Landmark"],
      ],
      location.role,
    ),
    textControl("location-leg", location.leg ?? "", "Leg into this stop"),
    choiceControl(
      "location-anchor",
      "Label side",
      [
        ["n", "North"],
        ["e", "East"],
        ["s", "South"],
        ["w", "West"],
      ],
      location.labelAnchor,
    ),
    numberControl("location-nudge-x", location.nudge?.x ?? 0, "Nudge x", "1"),
    numberControl("location-nudge-y", location.nudge?.y ?? 0, "Nudge y", "1"),
  );
  const up = document.createElement("button");
  up.type = "button";
  up.className = "location-move button-secondary";
  up.dataset.direction = "up";
  up.textContent = "Up";
  up.setAttribute("aria-label", `Move ${location.name} earlier`);
  const down = document.createElement("button");
  down.type = "button";
  down.className = "location-move button-secondary";
  down.dataset.direction = "down";
  down.textContent = "Down";
  down.setAttribute("aria-label", `Move ${location.name} later`);
  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "location-remove button-secondary";
  remove.textContent = "Remove";
  remove.setAttribute("aria-label", `Remove ${location.name}`);
  row.append(up, down, remove);
  return row;
}

function readRow(row: HTMLElement): void {
  const location = doc.locations.find((item) => item.id === row.dataset.locationId);
  if (!location) return;
  const name = controlValue(row, ".location-name");
  if (name !== null) location.name = name;
  const lat = numberControlValue(row, ".location-lat");
  const lng = numberControlValue(row, ".location-lng");
  if (lat !== null && lat >= -90 && lat <= 90) location.lat = lat;
  if (lng !== null && lng >= -180 && lng <= 180) location.lng = lng;
  location.mark = "dot";
  const role = controlValue(row, ".location-role");
  location.role = role === "landmark" ? "landmark" : "stop";
  const leg = controlValue(row, ".location-leg")?.trim() ?? "";
  if (leg) location.leg = leg;
  else delete location.leg;
  const anchor = controlValue(row, ".location-anchor");
  if (isAnchor(anchor)) location.labelAnchor = anchor;
  const x = numberControlValue(row, ".location-nudge-x") ?? 0;
  const y = numberControlValue(row, ".location-nudge-y") ?? 0;
  if (x === 0 && y === 0) delete location.nudge;
  else location.nudge = { x, y };
}

function renderPreview(): void {
  paintPreview();
  void refreshTerrain();
}

function paintPreview(): void {
  const svg = renderMap(doc, geography);
  const parsed = new DOMParser().parseFromString(svg, "image/svg+xml");
  if (parsed.getElementsByTagName("parsererror").length > 0) {
    setStatus("The map SVG could not be parsed.");
    return;
  }
  preview.replaceChildren(document.importNode(parsed.documentElement, true));
  preview.querySelector("svg")?.addEventListener("click", onPreviewClick);
  const span = frameLatitudeSpan(doc);
  const show = doc.projection === "mercator" && span !== null && span > 20;
  spanWarning.hidden = !show;
  if (show && span !== null) {
    spanWarningText.textContent = `This frame spans ${span.toFixed(1)}° of latitude. Mercator stretches a span that tall.`;
  }
}

async function refreshTerrain(): Promise<void> {
  const token = ++terrainToken;
  const bounds = visibleBounds(doc, geography);
  if (!bounds || !frameInUnitedStates(bounds[0], bounds[1], bounds[2], bounds[3])) {
    if (geography.terrain || geography.water || geography.shoreLand) {
      geography.terrain = null;
      geography.water = null;
      geography.shoreLand = null;
      terrainKey = "";
      paintPreview();
    }
    return;
  }
  const key = `${bounds.map((value) => value.toFixed(4)).join(",")}|${doc.width}x${doc.height}|${doc.projection}|${doc.showTerrain ? "contours" : "shore"}|${doc.terrainDetail ?? "standard"}`;
  if (key === terrainKey && (geography.water || geography.terrain)) return;
  const shore = await loadDetailedShore(bounds[0], bounds[1], bounds[2], bounds[3]);
  const roads = doc.composition === "journey" ? await loadRoads(bounds[0], bounds[1], bounds[2], bounds[3]) : null;
  const contours = doc.showTerrain
    ? await loadTerrainContours(
        bounds[0],
        bounds[1],
        bounds[2],
        bounds[3],
        Math.round(doc.width),
        Math.round(doc.height),
        doc.terrainDetail === "fine" ? "fine" : "standard",
      )
    : null;
  if (token !== terrainToken) return;
  geography.water = shore?.water ?? null;
  geography.shoreLand = shore?.land ?? null;
  geography.terrain = contours;
  geography.roads = roads;
  terrainKey = shore || contours ? key : "";
  paintPreview();
}

function onPreviewClick(event: MouseEvent): void {
  const svg = event.currentTarget;
  if (!(svg instanceof SVGSVGElement)) return;
  const point = svgPoint(svg, event);
  if (!point) return;
  const target = event.target;
  if (target instanceof Element) {
    const id = target.closest("[data-location-id]")?.getAttribute("data-location-id");
    if (id && doc.locations.some((location) => location.id === id)) {
      markSelected(id);
      return;
    }
  }
  const nearest = nearestLocation(point.x, point.y);
  if (nearest) {
    markSelected(nearest);
    return;
  }
  const inverted = invertMapPoint(doc, point.x, point.y, geography);
  if (!inverted) {
    setStatus("Add a place from coordinates, then click the map to drop more.");
    return;
  }
  addPlaces([{ name: "Place", lat: round6(inverted[1]), lng: round6(inverted[0]) }], true);
  setStatus("Added a place. Rename it in the list.");
}

function nearestLocation(x: number, y: number): string | null {
  let best: { id: string; distance: number } | null = null;
  for (const location of doc.locations) {
    const point = projectMapPoint(doc, location.lng, location.lat, geography);
    if (!point) continue;
    const distance = Math.hypot(point[0] - x, point[1] - y);
    if (distance <= 14 && (!best || distance < best.distance)) {
      best = { id: location.id, distance };
    }
  }
  return best?.id ?? null;
}

function markSelected(id: string): void {
  selectedId = id;
  for (const row of locationList.querySelectorAll<HTMLElement>(".location-row")) {
    row.classList.toggle("location-row-selected", row.dataset.locationId === id);
  }
  document
    .querySelector(`.location-row[data-location-id="${CSS.escape(id)}"]`)
    ?.scrollIntoView({ block: "nearest" });
}

function writeSettings(): void {
  titleInput.value = doc.title;
  slugInput.value = doc.journalSlug ?? "";
  widthInput.value = String(doc.width);
  heightInput.value = String(doc.height);
  projectionInput.value = doc.projection;
  paddingInput.value = String(doc.padding);
  minSpanInput.value = String(doc.minSpan);
  cropInput.value = String(doc.crop);
  frameInput.value = doc.frame;
  compositionInput.value = doc.composition;
  themeInput.value = doc.theme;
  regionInput.value = doc.regionName ?? "";
  routeNoteInput.value = doc.routeNote ?? "";
  badgeInput.value = doc.badge ?? "";
  boundaryInput.value = doc.boundary ?? "";
  locatorRegionInput.value = doc.locatorRegion ?? "";
  metricsInput.value = doc.metrics.map((metric) => `${metric.label} | ${metric.value}`).join("\n");
  showLandInput.checked = doc.showLand;
  showLakesInput.checked = doc.showLakes;
  showTerrainInput.checked = doc.showTerrain;
  showRouteInput.checked = doc.showRoute;
  applyBoundary();
}

function bindNumber(input: HTMLInputElement, apply: (value: number) => void): void {
  input.addEventListener("input", () => {
    const value = Number(input.value);
    if (!Number.isFinite(value)) return;
    apply(value);
    renderPreview();
  });
}

function loadDocument(value: unknown, message: string): void {
  doc = normalizeDocument(value);
  selectedId = null;
  writeSettings();
  paintLocations();
  renderPreview();
  setStatus(message);
}

function themedSvg(theme: ThemeKind): string {
  applyBoundary();
  if (doc.composition === "journey") return renderJourney(doc, geography, theme);
  return renderMap({ ...doc, theme }, geography);
}

function applyBoundary(): void {
  geography.locator = locator;
  geography.park = doc.boundary === "grand-teton" ? grandTetonBoundary : null;
}

function moveLocation(id: string, direction: -1 | 1): void {
  const index = doc.locations.findIndex((location) => location.id === id);
  const next = index + direction;
  if (index < 0 || next < 0 || next >= doc.locations.length) return;
  const copy = doc.locations.slice();
  const [item] = copy.splice(index, 1);
  copy.splice(next, 0, item);
  doc.locations = copy;
  paintLocations();
  renderPreview();
}

function parseMetrics(value: string): MapDocument["metrics"] {
  return value.split("\n").flatMap((line) => {
    const split = line.indexOf("|");
    if (split < 0) return [];
    const label = line.slice(0, split).trim();
    const metricValue = line.slice(split + 1).trim();
    if (!label || !metricValue) return [];
    return [{ label, value: metricValue }];
  });
}

function themeValue(value: string): ThemeKind {
  if (value === "dark" || value === "variables") return value;
  return "light";
}

function fileBase(): string {
  const fromSlug = doc.journalSlug?.split("/").filter(Boolean).pop();
  return slugify(fromSlug || doc.title) || "map";
}

function addedMessage(count: number, errors: string[]): string {
  const noun = count === 1 ? "place" : "places";
  const added = `Added ${count} ${noun}.`;
  return errors.length > 0 ? `${added} ${errors.join(" ")}` : added;
}

function setStatus(message: string): void {
  status.textContent = message;
}

function eventTargetRow(event: Event): HTMLElement | null {
  const target = event.target;
  if (!(target instanceof Element)) return null;
  return target.closest<HTMLElement>(".location-row");
}

function textControl(className: string, value: string, label: string): HTMLInputElement {
  const input = document.createElement("input");
  input.type = "text";
  input.className = className;
  input.value = value;
  input.spellcheck = false;
  input.autocomplete = "off";
  input.setAttribute("aria-label", label);
  return input;
}

function numberControl(className: string, value: number, label: string, step: string): HTMLInputElement {
  const input = document.createElement("input");
  input.type = "number";
  input.className = className;
  input.value = String(round6(value));
  input.step = step;
  input.setAttribute("aria-label", label);
  return input;
}

function choiceControl(
  className: string,
  label: string,
  options: Array<[string, string]>,
  value: string,
): HTMLSelectElement {
  const select = document.createElement("select");
  select.className = className;
  select.setAttribute("aria-label", label);
  for (const [optionValue, optionLabel] of options) {
    const option = document.createElement("option");
    option.value = optionValue;
    option.textContent = optionLabel;
    select.append(option);
  }
  select.value = value;
  return select;
}

function controlValue(row: HTMLElement, selector: string): string | null {
  const node = row.querySelector(selector);
  if (node instanceof HTMLInputElement || node instanceof HTMLSelectElement) return node.value;
  return null;
}

function numberControlValue(row: HTMLElement, selector: string): number | null {
  const node = row.querySelector(selector);
  if (!(node instanceof HTMLInputElement) || node.value.trim() === "") return null;
  const value = Number(node.value);
  return Number.isFinite(value) ? value : null;
}

function svgPoint(svg: SVGSVGElement, event: MouseEvent): { x: number; y: number } | null {
  const matrix = svg.getScreenCTM();
  if (!matrix) return null;
  const point = svg.createSVGPoint();
  point.x = event.clientX;
  point.y = event.clientY;
  const local = point.matrixTransform(matrix.inverse());
  if (!Number.isFinite(local.x) || !Number.isFinite(local.y)) return null;
  return { x: local.x, y: local.y };
}

function loadCollection(raw: string): FeatureCollection {
  const parsed: unknown = JSON.parse(raw);
  if (!parsed || typeof parsed !== "object") throw new Error("Geography file is empty.");
  const record = parsed as FeatureCollection;
  if (record.type !== "FeatureCollection" || !Array.isArray(record.features)) {
    throw new Error("Geography file is not a FeatureCollection.");
  }
  return record;
}

function isAnchor(value: string | null): value is LabelAnchor {
  return value === "n" || value === "e" || value === "s" || value === "w";
}

function round6(value: number): number {
  return Math.round(value * 1e6) / 1e6;
}

function requiredElement(id: string): HTMLElement {
  const node = document.getElementById(id);
  if (!(node instanceof HTMLElement)) throw new Error(`Missing #${id}`);
  return node;
}

function requiredInput(id: string): HTMLInputElement {
  const node = requiredElement(id);
  if (!(node instanceof HTMLInputElement)) throw new Error(`#${id} is not an input`);
  return node;
}

function requiredTextArea(id: string): HTMLTextAreaElement {
  const node = requiredElement(id);
  if (!(node instanceof HTMLTextAreaElement)) throw new Error(`#${id} is not a textarea`);
  return node;
}

function requiredSelect(id: string): HTMLSelectElement {
  const node = requiredElement(id);
  if (!(node instanceof HTMLSelectElement)) throw new Error(`#${id} is not a select`);
  return node;
}

function requiredCheckbox(id: string): HTMLInputElement {
  const node = requiredInput(id);
  if (node.type !== "checkbox") throw new Error(`#${id} is not a checkbox`);
  return node;
}

function download(filename: string, contents: string, type: string): void {
  const blob = new Blob([contents], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
