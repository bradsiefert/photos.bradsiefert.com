import { createDialKit, createDialRoot } from "dialkit/vanilla";
import type { DialConfig } from "dialkit/vanilla";
import "dialkit/vanilla/styles.css";
import tetonDocument from "../maps/grand-teton-journey.json";
import sedonaDocument from "../maps/sedona-journey.json";
import catalinaDocument from "../maps/catalina-island-journey.json";
import locatorRaw from "../data/us-locator.geojson?raw";
import parkRaw from "../data/grand-teton-boundary.geojson?raw";
import landRaw from "../data/land.geojson?raw";
import lakesRaw from "../data/lakes.geojson?raw";
import countriesRaw from "../data/countries.geojson?raw";
import { defaultAnimation, defaultLook, normalizeDocument, serializeDocument, slugify, uniqueId } from "./document";
import { parsePlaceLines } from "./parse";
import {
  cachedRoadLegsCover,
  collectRoadLegs,
  missingDriveRoads,
  renderJourney,
} from "./journey";
import { invertMapPoint, visibleBounds } from "./render";
import { loadRoads } from "./roads";
import { loadDetailedShore } from "./shore";
import { frameInUnitedStates, loadTerrainContours } from "./terrain";
import "./style.css";
import type { FeatureCollection, Geography, MapDocument, PlaceRole, ThemeKind } from "./types";

const locator = loadCollection(locatorRaw);
const grandTetonBoundary = loadCollection(parkRaw);
const geography: Geography = {
  land: loadCollection(landRaw),
  lakes: loadCollection(lakesRaw),
  countries: loadCollection(countriesRaw),
  locator,
};

let doc = journeyDocument(normalizeDocument(tetonDocument));
let selectedId: string | null = null;
let terrainToken = 0;
let terrainKey = "";
let terrainLoading = false;
let terrainTimer = 0;
let roadToken = 0;
let roadKey = "";
let roadsLoading = false;
let previewAnimated = false;
let applyingDial = false;
let dragId: string | null = null;
const terrainCache = new Map<
  string,
  {
    water: Geography["water"];
    shoreLand: Geography["shoreLand"];
    terrain: Geography["terrain"];
  }
>();
const roadCache = new Map<
  string,
  {
    roads: Geography["roads"];
    legs: MapDocument["roadLegs"];
  }
>();

const titleInput = requiredInput("map-title");
const datesInput = requiredInput("map-dates");
const metricsInput = requiredTextArea("map-metrics");
const badgeInput = requiredSelect("map-badge");
const locatorRegionInput = requiredInput("locator-region");
const boundaryInput = requiredInput("map-boundary");
const searchInput = requiredInput("place-search");
const linesInput = requiredTextArea("paste-lines");
const locationList = requiredElement("location-list");
const searchResults = requiredElement("search-results");
const status = requiredElement("map-status");
const retryRoads = requiredElement("retry-roads");
const preview = requiredElement("map-preview");
const journalPick = requiredSelect("journal-pick");
const exportAnimated = requiredCheckbox("export-animated");
const snippetVue = requiredTextArea("snippet-vue");
const snippetReact = requiredTextArea("snippet-react");
const dialHost = requiredElement("dial-root");

const dialRoot = createDialRoot({
  target: dialHost,
  mode: "inline",
  theme: "light",
  defaultOpen: true,
  productionEnabled: true,
});

const dial = createDialKit("Map", dialConfig(doc), { id: "svg-map-dials" });

dial.subscribe((values) => {
  if (applyingDial) return;
  applyDial(values as Record<string, Record<string, string | number | boolean>>);
});

requiredElement("load-teton").addEventListener("click", () => loadSample(tetonDocument, "Loaded Grand Teton."));
requiredElement("load-sedona").addEventListener("click", () => loadSample(sedonaDocument, "Loaded Sedona."));
requiredElement("load-catalina").addEventListener("click", () => loadSample(catalinaDocument, "Loaded Catalina Island."));
requiredElement("new-map").addEventListener("click", () => {
  doc = journeyDocument(normalizeDocument({ title: "Untitled journey", composition: "journey", locations: [] }));
  selectedId = null;
  syncForm();
  syncDial();
  paintLocations();
  updateSnippets();
  void refreshTerrain();
  void refreshRoads();
  setStatus("Started a new journey.");
});
requiredElement("save-map").addEventListener("click", () => {
  download(`${fileBase()}.json`, `${serializeDocument(doc)}\n`, "application/json");
});
requiredInput("open-map").addEventListener("change", (event) => {
  const input = event.currentTarget;
  if (!(input instanceof HTMLInputElement) || !input.files?.[0]) return;
  const file = input.files[0];
  void file.text().then((text) => {
    loadSample(JSON.parse(text), `Opened ${file.name}.`);
    input.value = "";
  });
});
requiredElement("add-lines").addEventListener("click", () => {
  const result = parsePlaceLines(linesInput.value);
  if (result.places.length === 0) {
    setStatus(result.errors[0] ?? "Add a line of Name, latitude, longitude.");
    return;
  }
  addPlaces(result.places);
  linesInput.value = "";
  setStatus(`Added ${result.places.length} places.`);
});
requiredElement("play-animation").addEventListener("click", () => {
  previewAnimated = true;
  paintPreview();
  setStatus("Playing the route.");
});
requiredElement("replay-animation").addEventListener("click", () => {
  previewAnimated = true;
  preview.replaceChildren();
  paintPreview();
  setStatus("Replaying the route.");
});
requiredElement("show-static").addEventListener("click", () => {
  previewAnimated = false;
  paintPreview();
  setStatus("Showing the finished map.");
});
requiredElement("reset-dials").addEventListener("click", () => {
  doc.look = defaultLook();
  doc.animation = defaultAnimation();
  doc.showRoute = true;
  doc.showTerrain = true;
  doc.theme = "light";
  doc.mapDx = undefined;
  doc.mapDy = undefined;
  syncDial();
  void refreshTerrain();
  void refreshRoads();
  setStatus("Dials reset.");
});
retryRoads.addEventListener("click", () => {
  void refreshRoads(true);
});
requiredElement("download-light").addEventListener("click", () => {
  if (!exportReady()) return;
  download(`${fileBase()}-light.svg`, journeySvg("light", false), "image/svg+xml");
});
requiredElement("download-dark").addEventListener("click", () => {
  if (!exportReady()) return;
  download(`${fileBase()}-dark.svg`, journeySvg("dark", false), "image/svg+xml");
});
requiredElement("download-animated").addEventListener("click", () => {
  if (!exportReady()) return;
  download(`${fileBase()}-animated-light.svg`, journeySvg("light", true), "image/svg+xml");
  download(`${fileBase()}-animated-dark.svg`, journeySvg("dark", true), "image/svg+xml");
});
requiredElement("copy-svg").addEventListener("click", () => {
  if (!exportReady()) return;
  void navigator.clipboard.writeText(journeySvg(doc.theme === "dark" ? "dark" : "light", previewAnimated));
  setStatus("Copied the SVG.");
});
requiredElement("export-journal").addEventListener("click", () => {
  void exportJournal();
});

titleInput.addEventListener("input", () => {
  doc.title = titleInput.value;
  doc.id = slugify(doc.title) || "map";
  paintPreview();
  updateSnippets();
});
datesInput.addEventListener("input", () => {
  setDates(datesInput.value);
  paintPreview();
});
metricsInput.addEventListener("input", () => {
  const dates = doc.metrics.find((metric) => metric.label.toLowerCase() === "dates");
  doc.metrics = [...(dates ? [dates] : []), ...parseMetrics(metricsInput.value)];
  paintPreview();
});
badgeInput.addEventListener("change", () => {
  const badge = badgeInput.value.trim();
  if (badge) doc.badge = badge;
  else delete doc.badge;
  paintPreview();
});
locatorRegionInput.addEventListener("input", () => {
  const region = locatorRegionInput.value.trim();
  if (region) doc.locatorRegion = region;
  else delete doc.locatorRegion;
  paintPreview();
});
boundaryInput.addEventListener("change", () => {
  const boundary = boundaryInput.value.trim();
  if (boundary) doc.boundary = boundary;
  else delete doc.boundary;
  geography.park = doc.boundary === "grand-teton" ? grandTetonBoundary : null;
  paintPreview();
});
searchInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
    void searchPlaces();
  }
});
journalPick.addEventListener("change", updateSnippets);

locationList.addEventListener("input", (event) => {
  const row = eventTargetRow(event);
  if (!row) return;
  readRow(row);
  paintPreview();
  if (roadKey !== currentRoadKey()) void refreshRoads();
});
locationList.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const remove = target.closest(".location-remove");
  const row = target.closest<HTMLElement>(".location-row");
  const id = row?.dataset.locationId;
  if (remove && id) {
    doc.locations = doc.locations.filter((location) => location.id !== id);
    if (selectedId === id) selectedId = null;
    paintLocations();
    void refreshTerrain();
    void refreshRoads();
    setStatus("Removed a place.");
    return;
  }
  if (id) selectedId = id;
});
locationList.addEventListener("dragstart", (event) => {
  const target = event.target;
  if (!(target instanceof Element) || !target.closest(".location-handle")) {
    event.preventDefault();
    return;
  }
  const row = eventTargetRow(event);
  dragId = row?.dataset.locationId ?? null;
});
locationList.addEventListener("dragover", (event) => {
  event.preventDefault();
});
locationList.addEventListener("drop", (event) => {
  event.preventDefault();
  const row = eventTargetRow(event);
  const targetId = row?.dataset.locationId;
  if (!dragId || !targetId || dragId === targetId) return;
  reorder(dragId, targetId);
  dragId = null;
});

syncForm();
paintLocations();
void loadJournals();
void refreshTerrain();
void refreshRoads();

function dialConfig(current: MapDocument): DialConfig {
  return {
    frame: {
      zoom: [current.look.zoom, 0.6, 1.8, 0.05],
      x: [current.mapDx ?? 0, -120, 120, 1],
      y: [current.mapDy ?? 0, -80, 80, 1],
    },
    contours: {
      detail: { type: "select", options: ["standard", "fine"], default: current.terrainDetail === "fine" ? "fine" : "standard" },
      strength: [current.look.contourWidth, 0.3, 2.4, 0.05],
    },
    tone: {
      land: [current.look.landTone, -40, 40, 1],
      water: [current.look.waterTone, -40, 40, 1],
    },
    marks: {
      dots: [current.look.dotScale, 0.6, 1.8, 0.05],
      labels: [current.look.labelScale, 0.7, 1.6, 0.05],
    },
    route: {
      show: current.showRoute,
      weight: [current.look.routeWidth, 2, 14, 0.5],
      path: { type: "select", options: ["roads", "curve"], default: current.look.routeMode },
    },
    pieces: {
      locator: current.look.showLocator,
      card: current.look.showCard,
      badge: current.look.showBadge,
      theme: { type: "select", options: ["light", "dark"], default: current.theme === "dark" ? "dark" : "light" },
    },
    animation: {
      duration: [current.animation.duration, 2, 20, 0.5],
      pause: [current.animation.pause, 0, 2, 0.05],
      loop: current.animation.loop,
      movingDot: current.animation.movingDot,
      reveal: current.animation.reveal,
    },
  };
}

function dialNumber(value: string | number | boolean): number {
  return typeof value === "number" ? value : Number(value);
}

function dialFlag(value: string | number | boolean): boolean {
  return value === true || value === "true";
}

function applyDial(values: Record<string, Record<string, string | number | boolean>>): void {
  const detail = values.contours.detail === "fine" ? "fine" : "standard";
  const detailChanged = (doc.terrainDetail === "fine") !== (detail === "fine");
  doc.look = {
    zoom: dialNumber(values.frame.zoom),
    contourWidth: dialNumber(values.contours.strength),
    landTone: dialNumber(values.tone.land),
    waterTone: dialNumber(values.tone.water),
    dotScale: dialNumber(values.marks.dots),
    labelScale: dialNumber(values.marks.labels),
    routeWidth: dialNumber(values.route.weight),
    routeMode: values.route.path === "curve" ? "curve" : "roads",
    showLocator: dialFlag(values.pieces.locator),
    showCard: dialFlag(values.pieces.card),
    showBadge: dialFlag(values.pieces.badge),
  };
  doc.animation = {
    duration: dialNumber(values.animation.duration),
    pause: dialNumber(values.animation.pause),
    loop: dialFlag(values.animation.loop),
    movingDot: dialFlag(values.animation.movingDot),
    reveal: dialFlag(values.animation.reveal),
  };
  doc.showRoute = dialFlag(values.route.show);
  doc.theme = values.pieces.theme === "dark" ? "dark" : "light";
  const mapDx = dialNumber(values.frame.x);
  const mapDy = dialNumber(values.frame.y);
  doc.mapDx = mapDx === 0 ? undefined : mapDx;
  doc.mapDy = mapDy === 0 ? undefined : mapDy;
  doc.inset = undefined;
  if (detail === "fine") doc.terrainDetail = "fine";
  else delete doc.terrainDetail;
  paintPreview();
  if (detailChanged || terrainKey !== currentTerrainKey()) scheduleTerrainRefresh();
  if (roadKey !== currentRoadKey()) void refreshRoads();
}

function syncDial(): void {
  applyingDial = true;
  dial.updateConfig(dialConfig(doc));
  dial.setValues({
    frame: { zoom: doc.look.zoom, x: doc.mapDx ?? 0, y: doc.mapDy ?? 0 },
    contours: { detail: doc.terrainDetail === "fine" ? "fine" : "standard", strength: doc.look.contourWidth },
    tone: { land: doc.look.landTone, water: doc.look.waterTone },
    marks: { dots: doc.look.dotScale, labels: doc.look.labelScale },
    route: { show: doc.showRoute, weight: doc.look.routeWidth, path: doc.look.routeMode },
    pieces: {
      locator: doc.look.showLocator,
      card: doc.look.showCard,
      badge: doc.look.showBadge,
      theme: doc.theme === "dark" ? "dark" : "light",
    },
    animation: {
      duration: doc.animation.duration,
      pause: doc.animation.pause,
      loop: doc.animation.loop,
      movingDot: doc.animation.movingDot,
      reveal: doc.animation.reveal,
    },
  });
  applyingDial = false;
}

function loadSample(value: unknown, message: string): void {
  doc = journeyDocument(normalizeDocument(value));
  selectedId = doc.locations[0]?.id ?? null;
  previewAnimated = false;
  geography.park = doc.boundary === "grand-teton" ? grandTetonBoundary : null;
  syncForm();
  syncDial();
  paintLocations();
  updateSnippets();
  void refreshTerrain();
  void refreshRoads();
  setStatus(message);
}

function journeyDocument(next: MapDocument): MapDocument {
  const look = next.look ?? defaultLook();
  if (next.inset) look.zoom = Math.min(1.8, Math.max(0.6, 118 / next.inset));
  return {
    ...next,
    composition: "journey",
    inset: undefined,
    look,
    animation: next.animation ?? defaultAnimation(),
  };
}

function syncForm(): void {
  titleInput.value = doc.title;
  datesInput.value = doc.metrics.find((metric) => metric.label.toLowerCase() === "dates")?.value ?? "";
  metricsInput.value = doc.metrics
    .filter((metric) => metric.label.toLowerCase() !== "dates")
    .map((metric) => `${metric.label} | ${metric.value}`)
    .join("\n");
  badgeInput.value = doc.badge ?? "";
  locatorRegionInput.value = doc.locatorRegion ?? "";
  boundaryInput.value = doc.boundary ?? "";
}

function setDates(value: string): void {
  const rest = doc.metrics.filter((metric) => metric.label.toLowerCase() !== "dates");
  const dates = value.trim();
  doc.metrics = dates ? [{ label: "Dates", value: dates }, ...rest] : rest;
}

function paintLocations(): void {
  locationList.replaceChildren();
  let stopNumber = 0;
  for (const location of doc.locations) {
    const number = location.role === "stop" ? ++stopNumber : null;
    const row = document.createElement("div");
    row.className = "location-row";
    row.dataset.locationId = location.id;
    if (location.id === selectedId) row.classList.add("location-row-selected");
    row.innerHTML = `
      <button type="button" class="location-handle" draggable="true" aria-label="Drag to reorder">::</button>
      <span class="location-number">${number ?? "·"}</span>
      <input data-field="name" value="${escapeAttr(location.name)}" aria-label="Place name" />
      <div class="location-controls">
        <select data-field="role" aria-label="Role">
          <option value="stop"${location.role === "stop" ? " selected" : ""}>Stop</option>
          <option value="landmark"${location.role === "landmark" ? " selected" : ""}>Landmark</option>
        </select>
        <select data-field="label" aria-label="Label side">
          <option value="n"${location.labelAnchor === "n" ? " selected" : ""}>N</option>
          <option value="e"${location.labelAnchor === "e" ? " selected" : ""}>E</option>
          <option value="s"${location.labelAnchor === "s" ? " selected" : ""}>S</option>
          <option value="w"${location.labelAnchor === "w" ? " selected" : ""}>W</option>
        </select>
        <button type="button" class="location-remove button-secondary">Delete</button>
      </div>
    `;
    locationList.append(row);
  }
}

function readRow(row: HTMLElement): void {
  const id = row.dataset.locationId;
  const location = doc.locations.find((item) => item.id === id);
  if (!location) return;
  const name = row.querySelector<HTMLInputElement>("[data-field=name]");
  const role = row.querySelector<HTMLSelectElement>("[data-field=role]");
  const label = row.querySelector<HTMLSelectElement>("[data-field=label]");
  if (name) location.name = name.value.trim() || location.name;
  if (role) location.role = role.value === "landmark" ? "landmark" : "stop";
  if (label && (label.value === "n" || label.value === "e" || label.value === "s" || label.value === "w")) {
    location.labelAnchor = label.value;
  }
}

function reorder(fromId: string, toId: string): void {
  const from = doc.locations.findIndex((location) => location.id === fromId);
  const to = doc.locations.findIndex((location) => location.id === toId);
  if (from < 0 || to < 0) return;
  const [moved] = doc.locations.splice(from, 1);
  if (!moved) return;
  doc.locations.splice(to, 0, moved);
  paintLocations();
  paintPreview();
  void refreshTerrain();
  void refreshRoads();
  setStatus("Reordered the stops.");
}

function addPlaces(places: Array<{ name: string; lat: number; lng: number }>): void {
  const used = new Set(doc.locations.map((location) => location.id));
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
      role: "stop" satisfies PlaceRole,
      leg: "drive",
    });
    selectedId = id;
  }
  paintLocations();
  void refreshTerrain();
  void refreshRoads();
}

async function searchPlaces(): Promise<void> {
  const query = searchInput.value.trim();
  if (query.length < 2) return;
  setStatus("Searching…");
  const response = await fetch(`/__svg-map/search?q=${encodeURIComponent(query)}`);
  const body = (await response.json()) as { places?: Array<{ name: string; lat: number; lng: number; label: string }>; error?: string };
  searchResults.replaceChildren();
  if (!response.ok) {
    setStatus(body.error ?? "Search failed.");
    return;
  }
  for (const place of body.places ?? []) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "button-secondary search-result";
    button.textContent = place.label;
    button.addEventListener("click", () => {
      addPlaces([{ name: place.name, lat: place.lat, lng: place.lng }]);
      searchResults.replaceChildren();
      setStatus(`Added ${place.name}.`);
    });
    searchResults.append(button);
  }
  setStatus(body.places?.length ? "Pick a search result." : "No places found.");
}

function currentTerrainKey(): string {
  const bounds = visibleBounds(doc, geography);
  if (!bounds) return "";
  return `${bounds.map((value) => value.toFixed(4)).join(",")}|${doc.terrainDetail ?? "standard"}`;
}

function terrainReady(): boolean {
  const bounds = visibleBounds(doc, geography);
  if (!bounds) {
    setStatus("Add a place before exporting.");
    return false;
  }
  if (!frameInUnitedStates(bounds[0], bounds[1], bounds[2], bounds[3]) || doc.showTerrain === false) {
    return !terrainLoading;
  }
  if (terrainLoading || terrainKey !== currentTerrainKey() || !geography.terrain) {
    setStatus("Wait for contours to finish loading.");
    return false;
  }
  return true;
}

function currentRoadKey(): string {
  const stops = doc.locations
    .filter((location) => location.role !== "landmark")
    .map((location) => `${location.id}:${location.lng.toFixed(5)},${location.lat.toFixed(5)}:${location.leg ?? ""}`);
  return `${stops.join("|")}|${doc.showRoute ? "on" : "off"}|${doc.look.routeMode}`;
}

function needsRoads(): boolean {
  if (!doc.showRoute || doc.look.routeMode === "curve") return false;
  const stops = doc.locations.filter((location) => location.role !== "landmark");
  for (let i = 1; i < stops.length; i++) {
    if ((stops[i].leg?.trim() ?? "") === "drive") return true;
  }
  return false;
}

function roadsReady(): boolean {
  if (!needsRoads()) return true;
  if (roadsLoading || roadKey !== currentRoadKey()) {
    setStatus("Wait for roads to finish loading.");
    return false;
  }
  return true;
}

function exportReady(): boolean {
  return terrainReady() && roadsReady();
}

function roadBounds(): [number, number, number, number] | null {
  const stops = doc.locations.filter((location) => location.role !== "landmark");
  if (stops.length < 2) return null;
  const lngs = stops.map((stop) => stop.lng);
  const lats = stops.map((stop) => stop.lat);
  const west = Math.min(...lngs);
  const east = Math.max(...lngs);
  const south = Math.min(...lats);
  const north = Math.max(...lats);
  const padLng = Math.max(0.12, (east - west) * 0.35);
  const padLat = Math.max(0.12, (north - south) * 0.35);
  return [west - padLng, south - padLat, east + padLng, north + padLat];
}

function applyRoadCache(key: string): boolean {
  const cached = roadCache.get(key);
  if (!cached) return false;
  geography.roads = cached.roads ?? null;
  if (cached.legs && cached.legs.length > 0) doc.roadLegs = cached.legs;
  roadKey = key;
  roadsLoading = false;
  return true;
}

function reportRoadStatus(): void {
  const missing = missingDriveRoads(doc, geography);
  retryRoads.hidden = missing.length === 0;
  if (missing.length === 0) return;
  const legs = missing.map((leg) => `${leg.from} to ${leg.to}`).join(", ");
  setStatus(`No road path for ${legs}. Those legs use curves.`);
}

async function refreshRoads(force = false): Promise<void> {
  const token = ++roadToken;
  const key = currentRoadKey();
  if (!needsRoads()) {
    geography.roads = null;
    roadKey = key;
    roadsLoading = false;
    retryRoads.hidden = true;
    paintPreview();
    return;
  }
  if (!force && key === roadKey && (geography.roads || cachedRoadLegsCover(doc, geography))) {
    roadsLoading = false;
    reportRoadStatus();
    paintPreview();
    return;
  }
  if (!force && applyRoadCache(key)) {
    paintPreview();
    reportRoadStatus();
    return;
  }
  if (!force && cachedRoadLegsCover(doc, geography)) {
    roadKey = key;
    roadsLoading = false;
    roadCache.set(key, { roads: geography.roads ?? null, legs: doc.roadLegs });
    paintPreview();
    reportRoadStatus();
    return;
  }
  roadsLoading = true;
  roadKey = "";
  retryRoads.hidden = true;
  paintPreview();
  setStatus("Loading roads…");
  const bounds = roadBounds();
  const roads = bounds ? await loadRoads(bounds[0], bounds[1], bounds[2], bounds[3]) : null;
  if (token !== roadToken) return;
  geography.roads = roads;
  roadKey = key;
  roadsLoading = false;
  const legs = collectRoadLegs(doc, geography);
  if (legs.length > 0) doc.roadLegs = legs;
  roadCache.set(key, { roads: geography.roads ?? null, legs: doc.roadLegs });
  paintPreview();
  if (missingDriveRoads(doc, geography).length > 0) reportRoadStatus();
  else setStatus(roads ? "Map updated." : "Roads did not load. Drive legs use curves.");
  if (!roads) retryRoads.hidden = false;
}

function scheduleTerrainRefresh(): void {
  window.clearTimeout(terrainTimer);
  terrainTimer = window.setTimeout(() => {
    void refreshTerrain();
  }, 280);
}

function applyTerrainCache(key: string): boolean {
  const cached = terrainCache.get(key);
  if (!cached) return false;
  geography.water = cached.water ?? null;
  geography.shoreLand = cached.shoreLand ?? null;
  geography.terrain = cached.terrain ?? null;
  terrainKey = key;
  terrainLoading = false;
  return true;
}

function clearStaleTerrain(): void {
  geography.water = null;
  geography.shoreLand = null;
  geography.terrain = null;
  terrainKey = "";
}

async function refreshTerrain(): Promise<void> {
  const token = ++terrainToken;
  geography.park = doc.boundary === "grand-teton" ? grandTetonBoundary : null;
  const bounds = visibleBounds(doc, geography);
  if (!bounds || !frameInUnitedStates(bounds[0], bounds[1], bounds[2], bounds[3])) {
    clearStaleTerrain();
    terrainLoading = false;
    paintPreview();
    return;
  }
  const key = currentTerrainKey();
  if (key === terrainKey && geography.terrain) {
    terrainLoading = false;
    paintPreview();
    return;
  }
  if (applyTerrainCache(key)) {
    paintPreview();
    if (!roadsLoading) setStatus("Map updated.");
    return;
  }
  clearStaleTerrain();
  terrainLoading = true;
  paintPreview();
  setStatus(roadsLoading ? "Loading contours and roads…" : "Loading contours and shore…");
  const shorePromise = loadDetailedShore(bounds[0], bounds[1], bounds[2], bounds[3]);
  const contours = doc.showTerrain
    ? await loadTerrainContours(bounds[0], bounds[1], bounds[2], bounds[3], 1080, 1080, doc.terrainDetail === "fine" ? "fine" : "standard")
    : null;
  if (token !== terrainToken) return;
  geography.terrain = contours;
  terrainKey = key;
  terrainLoading = false;
  paintPreview();
  if (roadsLoading) setStatus("Loading roads…");
  else setStatus(contours || doc.showTerrain === false ? "Map updated." : "Contours did not load for this frame.");
  const shore = await shorePromise;
  if (token !== terrainToken) return;
  geography.water = shore?.water ?? null;
  geography.shoreLand = shore?.land ?? null;
  terrainCache.set(key, {
    water: geography.water,
    shoreLand: geography.shoreLand,
    terrain: geography.terrain,
  });
  paintPreview();
}

function paintPreview(): void {
  const svg = journeySvg(doc.theme === "dark" ? "dark" : "light", previewAnimated);
  preview.innerHTML = svg;
  const node = preview.querySelector("svg");
  node?.addEventListener("click", onPreviewClick);
  preview.classList.toggle("map-preview-dark", doc.theme === "dark");
}

function journeySvg(theme: ThemeKind, animate: boolean): string {
  const frameReady = terrainKey === currentTerrainKey();
  const roadsMatch = roadKey === currentRoadKey();
  const frameGeography = {
    ...geography,
    terrain: frameReady ? geography.terrain : null,
    water: frameReady ? geography.water : null,
    shoreLand: frameReady ? geography.shoreLand : null,
    roads: roadsMatch ? geography.roads : null,
  };
  return renderJourney(doc, frameGeography, theme, { animate });
}

function onPreviewClick(event: MouseEvent): void {
  const svg = event.currentTarget;
  if (!(svg instanceof SVGSVGElement)) return;
  const point = svgPoint(svg, event);
  if (!point) return;
  const inverted = invertMapPoint(doc, point.x, point.y, geography);
  if (!inverted) {
    setStatus("Click inside the circle to add a place.");
    return;
  }
  addPlaces([{ name: "Place", lat: round6(inverted[1]), lng: round6(inverted[0]) }]);
  setStatus("Added a place. Rename it in the list.");
}

async function loadJournals(): Promise<void> {
  const response = await fetch("/__svg-map/journals");
  const body = (await response.json()) as { journals?: Array<{ year: string; slug: string; title: string }> };
  journalPick.replaceChildren();
  for (const journal of body.journals ?? []) {
    const option = document.createElement("option");
    option.value = `${journal.year}/${journal.slug}`;
    option.textContent = journal.title;
    journalPick.append(option);
  }
  const preferred = doc.journalSlug;
  if (preferred) journalPick.value = preferred;
  updateSnippets();
}

async function exportJournal(): Promise<void> {
  if (!exportReady()) return;
  const [year, slug] = journalPick.value.split("/");
  if (!year || !slug) {
    setStatus("Pick a journal.");
    return;
  }
  const statusResponse = await fetch(`/__svg-map/export-status?year=${encodeURIComponent(year)}&slug=${encodeURIComponent(slug)}`);
  const statusBody = (await statusResponse.json()) as { exists?: boolean; error?: string };
  if (!statusResponse.ok) {
    setStatus(statusBody.error ?? "Could not check that journal.");
    return;
  }
  let overwrite = false;
  if (statusBody.exists) {
    overwrite = window.confirm("That journal already has a map folder. Overwrite it?");
    if (!overwrite) {
      setStatus("Export cancelled.");
      return;
    }
  }
  const files: Record<string, string> = {
    "journey-light.svg": journeySvg("light", false),
    "journey-dark.svg": journeySvg("dark", false),
    "journey.json": `${serializeDocument({ ...doc, journalSlug: `${year}/${slug}` })}\n`,
  };
  if (exportAnimated.checked) {
    files["journey-animated-light.svg"] = journeySvg("light", true);
    files["journey-animated-dark.svg"] = journeySvg("dark", true);
  }
  const response = await fetch("/__svg-map/export", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ year, slug, overwrite, files }),
  });
  const body = (await response.json()) as { folder?: string; error?: string };
  if (!response.ok) {
    setStatus(body.error ?? "Export failed.");
    return;
  }
  doc.journalSlug = `${year}/${slug}`;
  updateSnippets();
  setStatus(`Wrote ${body.folder}.`);
}

function updateSnippets(): void {
  const [year, slug] = journalPick.value.split("/");
  const folder = year && slug ? `/maps/${year}/${slug}` : "/maps/year/slug";
  const animated = exportAnimated.checked;
  const light = animated ? "journey-animated-light.svg" : "journey-light.svg";
  const dark = animated ? "journey-animated-dark.svg" : "journey-dark.svg";
  snippetVue.value = vueSnippet(folder, light, dark);
  snippetReact.value = reactSnippet(folder, light, dark);
}

function vueSnippet(folder: string, light: string, dark: string): string {
  const alt = escapeAttr(doc.title.trim() || "Map");
  return `<img class="journey-map journey-map-light" src="${folder}/${light}" alt="${alt}" />
<img class="journey-map journey-map-dark" src="${folder}/${dark}" alt="${alt}" />

<style>
.journey-map { display: block; width: 100%; height: auto; }
.journey-map-dark { display: none; }
body[dark-mode] .journey-map-light { display: none; }
body[dark-mode] .journey-map-dark { display: block; }
</style>`;
}

function reactSnippet(folder: string, light: string, dark: string): string {
  const alt = escapeAttr(doc.title.trim() || "Map");
  return `<img className="journey-map journey-map-light" src="${folder}/${light}" alt="${alt}" />
<img className="journey-map journey-map-dark" src="${folder}/${dark}" alt="${alt}" />

/* CSS */
.journey-map { display: block; width: 100%; height: auto; }
.journey-map-dark { display: none; }
body[dark-mode] .journey-map-light { display: none; }
body[dark-mode] .journey-map-dark { display: block; }`;
}

function parseMetrics(text: string): Array<{ label: string; value: string }> {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .flatMap((line) => {
      const split = line.indexOf("|");
      if (split < 0) return [];
      const label = line.slice(0, split).trim();
      const value = line.slice(split + 1).trim();
      if (!label || !value) return [];
      return [{ label, value }];
    });
}

function svgPoint(svg: SVGSVGElement, event: MouseEvent): { x: number; y: number } | null {
  const matrix = svg.getScreenCTM();
  if (!matrix) return null;
  const point = svg.createSVGPoint();
  point.x = event.clientX;
  point.y = event.clientY;
  const mapped = point.matrixTransform(matrix.inverse());
  return { x: mapped.x, y: mapped.y };
}

function download(name: string, contents: string, type: string): void {
  const blob = new Blob([contents], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

function fileBase(): string {
  return slugify(doc.title) || "map";
}

function setStatus(message: string): void {
  status.textContent = message;
}

function loadCollection(raw: string): FeatureCollection {
  return JSON.parse(raw) as FeatureCollection;
}

function eventTargetRow(event: Event): HTMLElement | null {
  const target = event.target;
  if (!(target instanceof Element)) return null;
  return target.closest<HTMLElement>(".location-row");
}

function escapeAttr(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
}

function round6(value: number): number {
  return Math.round(value * 1e6) / 1e6;
}

function requiredElement(id: string): HTMLElement {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing #${id}`);
  return element;
}

function requiredInput(id: string): HTMLInputElement {
  const element = requiredElement(id);
  if (!(element instanceof HTMLInputElement)) throw new Error(`#${id} is not an input`);
  return element;
}

function requiredTextArea(id: string): HTMLTextAreaElement {
  const element = requiredElement(id);
  if (!(element instanceof HTMLTextAreaElement)) throw new Error(`#${id} is not a textarea`);
  return element;
}

function requiredSelect(id: string): HTMLSelectElement {
  const element = requiredElement(id);
  if (!(element instanceof HTMLSelectElement)) throw new Error(`#${id} is not a select`);
  return element;
}

function requiredCheckbox(id: string): HTMLInputElement {
  const element = requiredInput(id);
  if (element.type !== "checkbox") throw new Error(`#${id} is not a checkbox`);
  return element;
}

void dialRoot;
