export type BasemapId = "satellite" | "sentinel" | "topo" | "dark";

export interface BasemapSpec {
  id: BasemapId;
  label: string;
  subtitle: string;
  url: string;
  maximumLevel: number;
  credit: string;
  hasBuiltInLabels?: boolean;
}

export interface OverlaySpec {
  id: "labels" | "roads" | "nightLights";
  label: string;
  url: string;
  maximumLevel: number;
  credit: string;
}

export interface CameraTarget {
  id: string;
  name: string;
  subtitle?: string;
  lat: number;
  lon: number;
  altitudeM: number;
  headingDeg?: number;
  pitchDeg?: number;
}

export interface ShowcaseDestination extends CameraTarget {
  region: string;
  tag: string;
}

export const ESRI_TERRAIN_URL =
  "https://elevation3d.arcgis.com/arcgis/rest/services/WorldElevation3D/Terrain3D/ImageServer";

export const BASEMAPS: BasemapSpec[] = [
  {
    id: "satellite",
    label: "Satellite HD",
    subtitle: "Sub-meter Esri / Maxar imagery",
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    maximumLevel: 19,
    credit: "Esri, Maxar, Earthstar Geographics",
  },
  {
    id: "sentinel",
    label: "Sentinel-2",
    subtitle: "Cloudless ESA 10m global mosaic",
    url: "https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2024_3857/default/g/{z}/{y}/{x}.jpg",
    maximumLevel: 14,
    credit: "Sentinel-2 cloudless by EOX (ESA Copernicus)",
  },
  {
    id: "topo",
    label: "Topographic",
    subtitle: "Elevation contours & terrain relief",
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}",
    maximumLevel: 19,
    credit: "Esri World Topographic Map",
    hasBuiltInLabels: true,
  },
  {
    id: "dark",
    label: "Dark Intel",
    subtitle: "Dark geospatial canvas",
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}",
    maximumLevel: 16,
    credit: "Esri World Dark Gray Canvas",
    hasBuiltInLabels: true,
  },
];

export const OVERLAYS: Record<OverlaySpec["id"], OverlaySpec> = {
  labels: {
    id: "labels",
    label: "Boundaries & Place Labels",
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
    maximumLevel: 19,
    credit: "Esri Reference Labels",
  },
  roads: {
    id: "roads",
    label: "Roads & Transport",
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}",
    maximumLevel: 19,
    credit: "Esri World Transportation",
  },
  nightLights: {
    id: "nightLights",
    label: "NASA City Lights (Night)",
    url: "https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_Black_Marble/default/2016-01-01/GoogleMapsCompatible_Level8/{z}/{y}/{x}.png",
    maximumLevel: 8,
    credit: "NASA GIBS VIIRS Black Marble",
  },
};

export const SHOWCASE_DESTINATIONS: ShowcaseDestination[] = [
  {
    id: "dest:matterhorn",
    name: "Matterhorn, Swiss Alps",
    region: "Switzerland / Italy",
    tag: "3D Alpine Relief",
    lat: 45.9766,
    lon: 7.6586,
    altitudeM: 9200,
    headingDeg: 325,
    pitchDeg: -26,
  },
  {
    id: "dest:amsterdam",
    name: "Amsterdam Canal Ring",
    region: "Netherlands",
    tag: "Sub-meter Urban",
    lat: 52.3676,
    lon: 4.9041,
    altitudeM: 4200,
    headingDeg: 12,
    pitchDeg: -42,
  },
  {
    id: "dest:grand-canyon",
    name: "Grand Canyon Rim",
    region: "Arizona, USA",
    tag: "3D Canyon Vista",
    lat: 36.0998,
    lon: -112.1125,
    altitudeM: 12500,
    headingDeg: 25,
    pitchDeg: -24,
  },
  {
    id: "dest:mount-fuji",
    name: "Mount Fuji",
    region: "Honshu, Japan",
    tag: "3D Volcano",
    lat: 35.3606,
    lon: 138.7274,
    altitudeM: 14000,
    headingDeg: 310,
    pitchDeg: -25,
  },
  {
    id: "dest:manhattan",
    name: "Manhattan & Hudson",
    region: "New York, USA",
    tag: "High-Res Metro",
    lat: 40.7484,
    lon: -73.9857,
    altitudeM: 5500,
    headingDeg: 28,
    pitchDeg: -40,
  },
  {
    id: "dest:palm-jumeirah",
    name: "Palm Jumeirah",
    region: "Dubai, UAE",
    tag: "Coastal Aerial",
    lat: 25.1124,
    lon: 55.139,
    altitudeM: 7500,
    headingDeg: 345,
    pitchDeg: -45,
  },
  {
    id: "dest:giza",
    name: "Pyramids of Giza",
    region: "Egypt",
    tag: "Heritage HD",
    lat: 29.9792,
    lon: 31.1342,
    altitudeM: 2800,
    headingDeg: 215,
    pitchDeg: -38,
  },
  {
    id: "dest:rio",
    name: "Sugarloaf & Guanabara Bay",
    region: "Rio de Janeiro, Brazil",
    tag: "3D Coastline",
    lat: -22.9492,
    lon: -43.1545,
    altitudeM: 8800,
    headingDeg: 300,
    pitchDeg: -28,
  },
];

export const INITIAL_VIEW: CameraTarget = {
  id: "init:europe",
  name: "Europe & The Alps",
  lat: 47.2,
  lon: 7.5,
  altitudeM: 1_950_000,
  headingDeg: 6,
  pitchDeg: -64,
};

export function getBasemap(id: BasemapId): BasemapSpec {
  return BASEMAPS.find((b) => b.id === id) ?? BASEMAPS[0];
}

export function buildSolarIsoString(utcMinutes: number, month = 6, day = 21, year = 2026): string {
  const clamped = ((Math.round(utcMinutes) % 1440) + 1440) % 1440;
  const hh = String(Math.floor(clamped / 60)).padStart(2, "0");
  const mm = String(clamped % 60).padStart(2, "0");
  const mo = String(Math.min(12, Math.max(1, Math.round(month)))).padStart(2, "0");
  const dd = String(Math.min(28, Math.max(1, Math.round(day)))).padStart(2, "0");
  return `${year}-${mo}-${dd}T${hh}:${mm}:00Z`;
}

export function formatUtcMinutes(utcMinutes: number): string {
  const clamped = ((Math.round(utcMinutes) % 1440) + 1440) % 1440;
  const hh = String(Math.floor(clamped / 60)).padStart(2, "0");
  const mm = String(clamped % 60).padStart(2, "0");
  return `${hh}:${mm} UTC`;
}

export function formatCoordinates(lat: number, lon: number): string {
  const ns = lat >= 0 ? "N" : "S";
  const ew = lon >= 0 ? "E" : "W";
  return `${Math.abs(lat).toFixed(4)}° ${ns}, ${Math.abs(lon).toFixed(4)}° ${ew}`;
}

export function formatAltitude(meters: number): string {
  if (!Number.isFinite(meters) || meters < 0) return "—";
  if (meters >= 100_000) return `${Math.round(meters / 1000).toLocaleString("en-US")} km`;
  if (meters >= 1_000) return `${(meters / 1000).toFixed(1)} km`;
  return `${Math.round(meters)} m`;
}
