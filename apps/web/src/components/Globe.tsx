"use client";
import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import {
  ESRI_TERRAIN_URL,
  INITIAL_VIEW,
  OVERLAYS,
  buildSolarIsoString,
  getBasemap,
  type BasemapId,
  type CameraTarget,
} from "../lib/imagery";
import type { TelemetryState } from "./CameraControls";

export type LayerState = {
  terrain: boolean;
  labels: boolean;
  roads: boolean;
  nightLights: boolean;
  lighting: boolean;
  atmosphere: boolean;
  fog: boolean;
  quakes: boolean;
};

export interface QuakeInfo {
  title: string;
  magnitude: number;
  depthKm: number;
  lat: number;
  lon: number;
  timeIso: string;
  url: string;
}

export interface GlobeHandle {
  flyTo: (target: CameraTarget, dropPin?: boolean) => void;
  zoomIn: () => void;
  zoomOut: () => void;
  toggleTilt: () => void;
  resetHome: () => void;
}

interface GlobeProps {
  basemap: BasemapId;
  utcMinutes: number;
  solarMonth: number;
  layers: LayerState;
  orbiting: boolean;
  onStopOrbit?: () => void;
  onPick?: (lat: number, lon: number) => void;
  onPickQuake?: (quake: QuakeInfo) => void;
  onTelemetry?: (telemetry: TelemetryState) => void;
}

export const Globe = forwardRef<GlobeHandle, GlobeProps>(function Globe(props, ref) {
  const elRef = useRef<HTMLDivElement | null>(null);
  const viewerRef = useRef<any>(null);
  const cesiumRef = useRef<any>(null);
  const propsRef = useRef(props);
  propsRef.current = props;

  const baseLayerRef = useRef<any>(null);
  const labelsLayerRef = useRef<any>(null);
  const roadsLayerRef = useRef<any>(null);
  const nightLayerRef = useRef<any>(null);
  const terrainProviderRef = useRef<any>(null);
  const ellipsoidTerrainRef = useRef<any>(null);
  const pinRef = useRef<any>(null);
  const orbitTargetRef = useRef<{ lon: number; lat: number; range: number; pitch: number } | null>(null);

  function setPin(viewer: any, Cesium: any, lat: number, lon: number, labelText: string) {
    if (pinRef.current) {
      try {
        viewer.entities.remove(pinRef.current);
      } catch {
        /* ignore */
      }
    }
    pinRef.current = viewer.entities.add({
      position: Cesium.Cartesian3.fromDegrees(lon, lat),
      point: {
        pixelSize: 12,
        color: Cesium.Color.fromCssColorString("#38BDF8"),
        outlineColor: Cesium.Color.WHITE,
        outlineWidth: 2.5,
        heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
      },
      label: {
        text: labelText,
        font: "600 12px system-ui, -apple-system, sans-serif",
        fillColor: Cesium.Color.WHITE,
        style: Cesium.LabelStyle.FILL_AND_OUTLINE,
        outlineColor: Cesium.Color.fromCssColorString("#070A12"),
        outlineWidth: 3,
        pixelOffset: new Cesium.Cartesian2(0, -24),
        showBackground: true,
        backgroundColor: Cesium.Color.fromCssColorString("rgba(10, 15, 28, 0.82)"),
        backgroundPadding: new Cesium.Cartesian2(8, 5),
        heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
      },
    });
  }

  function flyToTarget(target: CameraTarget, dropPin = true) {
    const viewer = viewerRef.current;
    const Cesium = cesiumRef.current;
    if (!viewer || !Cesium) return;

    if (propsRef.current.orbiting && propsRef.current.onStopOrbit) {
      propsRef.current.onStopOrbit();
    }
    viewer.camera.lookAtTransform(Cesium.Matrix4.IDENTITY);

    const heading = Cesium.Math.toRadians(target.headingDeg ?? 0);
    const pitch = Cesium.Math.toRadians(target.pitchDeg ?? -38);
    const altitude = Math.max(400, target.altitudeM);

    // Offset destination slightly south along heading when tilted so the landmark sits centered in view.
    const offsetMeters = pitch > -1.35 ? altitude * 0.55 : 0;
    const latOffsetDeg = (-Math.cos(heading) * offsetMeters) / 111_320;
    const cosLat = Math.max(0.2, Math.cos((target.lat * Math.PI) / 180));
    const lonOffsetDeg = (-Math.sin(heading) * offsetMeters) / (111_320 * cosLat);

    viewer.camera.flyTo({
      destination: Cesium.Cartesian3.fromDegrees(
        target.lon + lonOffsetDeg,
        Math.max(-85, Math.min(85, target.lat + latOffsetDeg)),
        altitude,
      ),
      orientation: { heading, pitch, roll: 0 },
      duration: 2.0,
      easingFunction: Cesium.EasingFunction.QUADRATIC_IN_OUT,
    });

    orbitTargetRef.current = {
      lon: target.lon,
      lat: target.lat,
      range: altitude,
      pitch,
    };

    if (dropPin && target.id !== INITIAL_VIEW.id) {
      setPin(viewer, Cesium, target.lat, target.lon, target.name);
    }
  }

  useImperativeHandle(ref, () => ({
    flyTo: (target, dropPin = true) => flyToTarget(target, dropPin),
    zoomIn: () => {
      const viewer = viewerRef.current;
      if (!viewer) return;
      const height = viewer.camera.positionCartographic?.height ?? 500_000;
      viewer.camera.zoomIn(Math.max(150, height * 0.42));
    },
    zoomOut: () => {
      const viewer = viewerRef.current;
      if (!viewer) return;
      const height = viewer.camera.positionCartographic?.height ?? 500_000;
      viewer.camera.zoomOut(Math.max(250, height * 0.65));
    },
    toggleTilt: () => {
      const viewer = viewerRef.current;
      const Cesium = cesiumRef.current;
      if (!viewer || !Cesium) return;
      const currentPitchDeg = Cesium.Math.toDegrees(viewer.camera.pitch);
      const nextPitchDeg = currentPitchDeg < -62 ? -35 : -88;
      const pos = viewer.camera.positionCartographic;
      if (!pos) return;
      viewer.camera.flyTo({
        destination: Cesium.Cartesian3.fromRadians(pos.longitude, pos.latitude, Math.max(500, pos.height)),
        orientation: {
          heading: viewer.camera.heading,
          pitch: Cesium.Math.toRadians(nextPitchDeg),
          roll: 0,
        },
        duration: 0.9,
      });
    },
    resetHome: () => {
      flyToTarget(INITIAL_VIEW, false);
    },
  }));

  useEffect(() => {
    let destroyed = false;
    let handler: any = null;
    let removeTickListener: (() => void) | null = null;
    let lastTelemetryMs = 0;

    async function init() {
      const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
      (window as unknown as { CESIUM_BASE_URL?: string }).CESIUM_BASE_URL = basePath + "/cesium/";
      const Cesium = await import("cesium");
      if (destroyed || !elRef.current) return;
      cesiumRef.current = Cesium;

      const ionToken = process.env.NEXT_PUBLIC_CESIUM_ION_TOKEN;
      if (ionToken) {
        Cesium.Ion.defaultAccessToken = ionToken;
      }

      const initialSpec = getBasemap(propsRef.current.basemap);
      const baseProvider = new Cesium.UrlTemplateImageryProvider({
        url: initialSpec.url,
        maximumLevel: initialSpec.maximumLevel,
        credit: new Cesium.Credit(initialSpec.credit),
      });

      const viewer = new Cesium.Viewer(elRef.current, {
        timeline: false,
        animation: false,
        geocoder: false,
        homeButton: false,
        sceneModePicker: false,
        baseLayerPicker: false,
        baseLayer: new Cesium.ImageryLayer(baseProvider),
        navigationHelpButton: false,
        fullscreenButton: false,
        infoBox: false,
        selectionIndicator: false,
        msaaSamples: 4,
      });
      viewerRef.current = viewer;
      baseLayerRef.current = viewer.imageryLayers.get(0);
      ellipsoidTerrainRef.current = new Cesium.EllipsoidTerrainProvider();

      // Crystal-sharp high-DPI rendering & atmospheric polish.
      viewer.resolutionScale = Math.min(window.devicePixelRatio || 1, 2);
      viewer.scene.highDynamicRange = true;
      viewer.scene.postProcessStages.fxaa.enabled = true;
      viewer.scene.globe.maximumScreenSpaceError = 1.25;
      viewer.scene.globe.tileCacheSize = 250;
      viewer.scene.globe.showGroundAtmosphere = true;
      viewer.scene.globe.atmosphereLightIntensity = 12.0;
      viewer.scene.globe.depthTestAgainstTerrain = false;
      if (viewer.scene.skyAtmosphere) {
        viewer.scene.skyAtmosphere.saturationShift = 0.14;
        viewer.scene.skyAtmosphere.brightnessShift = 0.04;
      }
      if (viewer.scene.sun) viewer.scene.sun.show = true;
      if (viewer.scene.moon) viewer.scene.moon.show = true;

      // Add crisp overlay layers (NASA VIIRS night lights, roads, boundaries/place labels).
      const nightLayer = viewer.imageryLayers.addImageryProvider(
        new Cesium.UrlTemplateImageryProvider({
          url: OVERLAYS.nightLights.url,
          maximumLevel: OVERLAYS.nightLights.maximumLevel,
          credit: new Cesium.Credit(OVERLAYS.nightLights.credit),
        }),
      );
      nightLayer.dayAlpha = 0.0;
      nightLayer.nightAlpha = 0.92;
      nightLayer.brightness = 1.65;
      nightLayer.contrast = 1.15;
      nightLayer.show = propsRef.current.layers.nightLights && propsRef.current.layers.lighting;
      nightLayerRef.current = nightLayer;

      const roadsLayer = viewer.imageryLayers.addImageryProvider(
        new Cesium.UrlTemplateImageryProvider({
          url: OVERLAYS.roads.url,
          maximumLevel: OVERLAYS.roads.maximumLevel,
          credit: new Cesium.Credit(OVERLAYS.roads.credit),
        }),
      );
      roadsLayer.alpha = 0.72;
      roadsLayer.show = propsRef.current.layers.roads;
      roadsLayerRef.current = roadsLayer;

      const labelsLayer = viewer.imageryLayers.addImageryProvider(
        new Cesium.UrlTemplateImageryProvider({
          url: OVERLAYS.labels.url,
          maximumLevel: OVERLAYS.labels.maximumLevel,
          credit: new Cesium.Credit(OVERLAYS.labels.credit),
        }),
      );
      labelsLayer.show = propsRef.current.layers.labels && !initialSpec.hasBuiltInLabels;
      labelsLayerRef.current = labelsLayer;

      // Apply initial scene toggles & solar time.
      const initLayers = propsRef.current.layers;
      viewer.scene.globe.enableLighting = initLayers.lighting;
      if (viewer.scene.skyAtmosphere) viewer.scene.skyAtmosphere.show = initLayers.atmosphere;
      viewer.scene.fog.enabled = initLayers.fog;
      applySolarClock(viewer, Cesium, propsRef.current.utcMinutes, propsRef.current.solarMonth);

      // Load real global 3D elevation terrain asynchronously (keyless Esri WorldElevation3D, or Cesium World Terrain if token set).
      void loadTerrain(viewer, Cesium, initLayers.terrain, ionToken, () => destroyed, terrainProviderRef);

      // Position initial view cleanly over Europe.
      viewer.camera.setView({
        destination: Cesium.Cartesian3.fromDegrees(
          INITIAL_VIEW.lon,
          INITIAL_VIEW.lat,
          INITIAL_VIEW.altitudeM,
        ),
        orientation: {
          heading: Cesium.Math.toRadians(INITIAL_VIEW.headingDeg ?? 0),
          pitch: Cesium.Math.toRadians(INITIAL_VIEW.pitchDeg ?? -82),
          roll: 0,
        },
      });

      // Mouse interaction: click pins/earthquakes + live telemetry + stop orbit on drag/wheel.
      handler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);

      const stopOrbitIfActive = () => {
        if (propsRef.current.orbiting && propsRef.current.onStopOrbit) {
          propsRef.current.onStopOrbit();
        }
      };
      handler.setInputAction(stopOrbitIfActive, Cesium.ScreenSpaceEventType.LEFT_DOWN);
      handler.setInputAction(stopOrbitIfActive, Cesium.ScreenSpaceEventType.RIGHT_DOWN);
      handler.setInputAction(stopOrbitIfActive, Cesium.ScreenSpaceEventType.WHEEL);

      handler.setInputAction((movement: any) => {
        const picked = viewer.scene.pick(movement.position);
        const entity = picked?.id;
        if (entity?.properties?.isQuake?.getValue?.()) {
          const propsBag = entity.properties;
          const quake: QuakeInfo = {
            title: String(propsBag.title?.getValue?.() ?? "Earthquake"),
            magnitude: Number(propsBag.magnitude?.getValue?.() ?? 0),
            depthKm: Number(propsBag.depthKm?.getValue?.() ?? 0),
            lat: Number(propsBag.lat?.getValue?.() ?? 0),
            lon: Number(propsBag.lon?.getValue?.() ?? 0),
            timeIso: String(propsBag.timeIso?.getValue?.() ?? ""),
            url: String(propsBag.url?.getValue?.() ?? ""),
          };
          if (propsRef.current.onPickQuake) propsRef.current.onPickQuake(quake);
          return;
        }

        const ray = viewer.camera.getPickRay(movement.position);
        const cartesian =
          (ray && viewer.scene.globe.pick(ray, viewer.scene)) ||
          viewer.camera.pickEllipsoid(movement.position, viewer.scene.globe.ellipsoid);
        if (!cartesian) return;
        const carto = Cesium.Cartographic.fromCartesian(cartesian);
        const lat = Number(Cesium.Math.toDegrees(carto.latitude).toFixed(4));
        const lon = Number(Cesium.Math.toDegrees(carto.longitude).toFixed(4));
        setPin(viewer, Cesium, lat, lon, `${lat.toFixed(3)}, ${lon.toFixed(3)}`);
        if (propsRef.current.onPick) propsRef.current.onPick(lat, lon);
      }, Cesium.ScreenSpaceEventType.LEFT_CLICK);

      handler.setInputAction((movement: any) => {
        const now = performance.now();
        if (now - lastTelemetryMs < 85) return;
        lastTelemetryMs = now;
        const cartesian = viewer.camera.pickEllipsoid(movement.endPosition, viewer.scene.globe.ellipsoid);
        let cursorLat: number | null = null;
        let cursorLon: number | null = null;
        if (cartesian) {
          const carto = Cesium.Cartographic.fromCartesian(cartesian);
          cursorLat = Cesium.Math.toDegrees(carto.latitude);
          cursorLon = Cesium.Math.toDegrees(carto.longitude);
        }
        const camHeight = viewer.camera.positionCartographic?.height ?? INITIAL_VIEW.altitudeM;
        const pitchDeg = Cesium.Math.toDegrees(viewer.camera.pitch);
        if (propsRef.current.onTelemetry) {
          propsRef.current.onTelemetry({
            cursorLat,
            cursorLon,
            altitudeM: Math.max(0, camHeight),
            is3D: pitchDeg > -62,
          });
        }
      }, Cesium.ScreenSpaceEventType.MOUSE_MOVE);

      // Smooth cinematic orbit: 3D landmark orbit when focused on a destination, gentle planetary spin when zoomed out.
      let orbitHeading = 0;
      const onTick = () => {
        if (destroyed || !propsRef.current.orbiting) return;
        const camHeight = viewer.camera.positionCartographic?.height ?? INITIAL_VIEW.altitudeM;
        const tgt = orbitTargetRef.current;
        if (tgt && camHeight < 250_000) {
          orbitHeading = (orbitHeading + 0.0032) % (Math.PI * 2);
          const center = Cesium.Cartesian3.fromDegrees(tgt.lon, tgt.lat, 0);
          viewer.camera.lookAt(
            center,
            new Cesium.HeadingPitchRange(orbitHeading, Math.min(-0.25, tgt.pitch), Math.max(1500, tgt.range)),
          );
        } else {
          viewer.camera.lookAtTransform(Cesium.Matrix4.IDENTITY);
          viewer.camera.rotateRight(0.0018);
        }
      };
      removeTickListener = viewer.scene.postRender.addEventListener(onTick);

      if (initLayers.quakes) void loadQuakes(viewer, Cesium, () => destroyed);
    }

    if (elRef.current) void init();

    return () => {
      destroyed = true;
      if (removeTickListener) {
        try {
          removeTickListener();
        } catch {
          /* ignore */
        }
      }
      if (handler) {
        try {
          handler.destroy();
        } catch {
          /* ignore */
        }
      }
      if (viewerRef.current) {
        viewerRef.current.destroy();
        viewerRef.current = null;
      }
    };
  }, []);

  // Release locked lookAt frame immediately when orbiting stops so normal panning/zooming resumes cleanly.
  useEffect(() => {
    if (props.orbiting) return;
    const viewer = viewerRef.current;
    const Cesium = cesiumRef.current;
    if (viewer && Cesium) {
      viewer.camera.lookAtTransform(Cesium.Matrix4.IDENTITY);
    }
  }, [props.orbiting]);

  // Switch basemap dynamically without rebuilding the Cesium Viewer.
  useEffect(() => {
    const viewer = viewerRef.current;
    const Cesium = cesiumRef.current;
    if (!viewer || !Cesium) return;
    const spec = getBasemap(props.basemap);
    const provider = new Cesium.UrlTemplateImageryProvider({
      url: spec.url,
      maximumLevel: spec.maximumLevel,
      credit: new Cesium.Credit(spec.credit),
    });
    const nextBase = viewer.imageryLayers.addImageryProvider(provider, 0);
    if (baseLayerRef.current) {
      viewer.imageryLayers.remove(baseLayerRef.current, true);
    }
    baseLayerRef.current = nextBase;
    if (labelsLayerRef.current) {
      labelsLayerRef.current.show = props.layers.labels && !spec.hasBuiltInLabels;
    }
  }, [props.basemap, props.layers.labels]);

  // Apply overlay, terrain, lighting, atmosphere, fog, and earthquake toggles.
  useEffect(() => {
    const viewer = viewerRef.current;
    const Cesium = cesiumRef.current;
    if (!viewer || !Cesium) return;

    viewer.scene.globe.enableLighting = props.layers.lighting;
    if (viewer.scene.skyAtmosphere) viewer.scene.skyAtmosphere.show = props.layers.atmosphere;
    viewer.scene.fog.enabled = props.layers.fog;

    const spec = getBasemap(props.basemap);
    if (labelsLayerRef.current) {
      labelsLayerRef.current.show = props.layers.labels && !spec.hasBuiltInLabels;
    }
    if (roadsLayerRef.current) {
      roadsLayerRef.current.show = props.layers.roads;
    }
    if (nightLayerRef.current) {
      nightLayerRef.current.show = props.layers.nightLights && props.layers.lighting;
    }

    if (props.layers.terrain) {
      if (terrainProviderRef.current) {
        viewer.terrainProvider = terrainProviderRef.current;
        if ("verticalExaggeration" in viewer.scene) viewer.scene.verticalExaggeration = 1.25;
      } else {
        void loadTerrain(
          viewer,
          Cesium,
          true,
          process.env.NEXT_PUBLIC_CESIUM_ION_TOKEN,
          () => viewer.isDestroyed?.() === true,
          terrainProviderRef,
        );
      }
    } else if (ellipsoidTerrainRef.current) {
      viewer.terrainProvider = ellipsoidTerrainRef.current;
      if ("verticalExaggeration" in viewer.scene) viewer.scene.verticalExaggeration = 1.0;
    }

    const quakeSource = viewer.dataSources.getByName("usgs-earthquakes")[0];
    if (quakeSource) {
      quakeSource.show = props.layers.quakes;
    } else if (props.layers.quakes) {
      void loadQuakes(viewer, Cesium, () => viewer.isDestroyed?.() === true);
    }
  }, [props.layers, props.basemap]);

  // Apply solar clock whenever UTC minutes or season month changes.
  useEffect(() => {
    const viewer = viewerRef.current;
    const Cesium = cesiumRef.current;
    if (!viewer || !Cesium) return;
    applySolarClock(viewer, Cesium, props.utcMinutes, props.solarMonth);
  }, [props.utcMinutes, props.solarMonth]);

  return <div ref={elRef} className="absolute inset-0 bg-[#050811]" />;
});

async function loadTerrain(
  viewer: any,
  Cesium: any,
  enabled: boolean,
  ionToken: string | undefined,
  isDestroyed: () => boolean,
  cacheRef: { current: any },
) {
  if (!enabled) return;
  try {
    let provider: any;
    if (ionToken && typeof Cesium.createWorldTerrainAsync === "function") {
      provider = await Cesium.createWorldTerrainAsync({ requestVertexNormals: true });
    } else if (typeof Cesium.ArcGISTiledElevationTerrainProvider?.fromUrl === "function") {
      provider = await Cesium.ArcGISTiledElevationTerrainProvider.fromUrl(ESRI_TERRAIN_URL);
    }
    if (!provider || isDestroyed()) return;
    cacheRef.current = provider;
    viewer.terrainProvider = provider;
    if ("verticalExaggeration" in viewer.scene) {
      viewer.scene.verticalExaggeration = 1.25;
    }
    if (ionToken && typeof Cesium.createOsmBuildingsAsync === "function") {
      try {
        const buildings = await Cesium.createOsmBuildingsAsync();
        if (!isDestroyed()) viewer.scene.primitives.add(buildings);
      } catch {
        /* optional Ion buildings */
      }
    }
  } catch {
    // Gracefully stay on smooth ellipsoid if elevation tiles are unreachable.
  }
}

async function loadQuakes(viewer: any, Cesium: any, isDestroyed: () => boolean) {
  try {
    const res = await fetch(
      "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson",
      { signal: AbortSignal.timeout(10000) },
    );
    if (!res.ok || isDestroyed()) return;
    const data = await res.json();
    const features: any[] = Array.isArray(data?.features) ? data.features : [];
    const source = new Cesium.CustomDataSource("usgs-earthquakes");
    for (const f of features) {
      const coords = f?.geometry?.coordinates;
      const mag = Number(f?.properties?.mag ?? 0);
      if (!Array.isArray(coords) || coords.length < 2) continue;
      const lon = Number(coords[0]);
      const lat = Number(coords[1]);
      const depthKm = Number(coords[2] ?? 0);
      const color =
        mag >= 5
          ? Cesium.Color.fromCssColorString("#EF4444")
          : mag >= 3.5
            ? Cesium.Color.fromCssColorString("#F97316")
            : Cesium.Color.fromCssColorString("#FACC15");
      source.entities.add({
        position: Cesium.Cartesian3.fromDegrees(lon, lat),
        point: {
          pixelSize: 7 + Math.min(12, Math.max(0, mag) * 1.8),
          color: color.withAlpha(0.9),
          outlineColor: Cesium.Color.WHITE.withAlpha(0.85),
          outlineWidth: 1.5,
          heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        },
        properties: {
          isQuake: true,
          title: String(f?.properties?.title ?? "Earthquake"),
          magnitude: mag,
          depthKm,
          lat,
          lon,
          timeIso: f?.properties?.time ? new Date(Number(f.properties.time)).toISOString() : "",
          url: String(f?.properties?.url ?? ""),
        },
      });
    }
    if (!isDestroyed()) viewer.dataSources.add(source);
  } catch {
    // Keep the globe usable when USGS feed is unreachable.
  }
}

function applySolarClock(viewer: any, Cesium: any, utcMinutes: number, solarMonth: number) {
  try {
    viewer.clock.shouldAnimate = false;
    viewer.clock.currentTime = Cesium.JulianDate.fromIso8601(
      buildSolarIsoString(utcMinutes, solarMonth),
    );
  } catch {
    // keep the previous clock time if date could not be parsed
  }
}
