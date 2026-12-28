export type ProjectionKind = "mercator" | "equirectangular";

export type FrameKind = "places" | "country";

export type CompositionKind = "locator" | "journey";

export type ThemeKind = "light" | "dark" | "variables";

export type MotionKind = "static" | "animated";

export type PlaceRole = "stop" | "landmark";

export type Mark = "dot" | "pin";

export type LabelAnchor = "n" | "e" | "s" | "w";

export type Metric = {
  label: string;
  value: string;
};

export type Nudge = {
  x: number;
  y: number;
};

export type Location = {
  id: string;
  name: string;
  lat: number;
  lng: number;
  mark: Mark;
  labelAnchor: LabelAnchor;
  role: PlaceRole;
  leg?: string;
  nudge?: Nudge;
};

export type RouteMode = "roads" | "curve";

export type RoadLeg = {
  from: Position;
  to: Position;
  points: Position[];
};

export type MapLook = {
  zoom: number;
  contourWidth: number;
  landTone: number;
  waterTone: number;
  dotScale: number;
  labelScale: number;
  routeWidth: number;
  routeMode: RouteMode;
  showLocator: boolean;
  locatorZoom: number;
  showCard: boolean;
  showBadge: boolean;
};

export type MapAnimation = {
  duration: number;
  pause: number;
  loop: boolean;
  movingDot: boolean;
  reveal: boolean;
};

export type MapDocument = {
  id: string;
  name: string;
  title: string;
  journalSlug?: string;
  motion: MotionKind;
  updatedAt?: string;
  width: number;
  height: number;
  projection: ProjectionKind;
  padding: number;
  minSpan: number;
  crop: number;
  frame: FrameKind;
  composition: CompositionKind;
  theme: ThemeKind;
  showRoute: boolean;
  routeNote?: string;
  badge?: string;
  boundary?: string;
  locatorRegion?: string;
  extent?: [west: number, south: number, east: number, north: number];
  inset?: number;
  mapDx?: number;
  mapDy?: number;
  terrainDetail?: "standard" | "fine";
  look: MapLook;
  animation: MapAnimation;
  metrics: Metric[];
  regionName?: string;
  regionLat?: number;
  regionLng?: number;
  showLand: boolean;
  showLakes: boolean;
  showTerrain: boolean;
  locations: Location[];
  roadLegs?: RoadLeg[];
};

export type Position = [number, number];

export type Geometry =
  | { type: "Point"; coordinates: Position }
  | { type: "MultiPoint"; coordinates: Position[] }
  | { type: "LineString"; coordinates: Position[] }
  | { type: "MultiLineString"; coordinates: Position[][] }
  | { type: "Polygon"; coordinates: Position[][] }
  | { type: "MultiPolygon"; coordinates: Position[][][] }
  | { type: "GeometryCollection"; geometries: Geometry[] };

export type Feature = {
  type: "Feature";
  properties: Record<string, unknown> | null;
  geometry: Geometry | null;
};

export type FeatureCollection = {
  type: "FeatureCollection";
  features: Feature[];
};

export type TerrainLine = {
  elevation: number;
  index: boolean;
  points: Position[];
};

export type TerrainContours = {
  interval: number;
  lines: TerrainLine[];
  detail?: "standard" | "fine";
};

export type Geography = {
  land: FeatureCollection;
  lakes: FeatureCollection;
  countries: FeatureCollection;
  terrain?: TerrainContours | null;
  water?: FeatureCollection | null;
  shoreLand?: FeatureCollection | null;
  park?: FeatureCollection | null;
  locator?: FeatureCollection | null;
  roads?: FeatureCollection | null;
};

export type PlaceDraft = {
  name: string;
  lat: number;
  lng: number;
};
