"use client";
import { useEffect, useRef } from "react";

export type LayerState = { lighting: boolean; atmosphere: boolean; fog: boolean; quakes: boolean };

export function Globe(props: { year: number; layers: LayerState; onPick?: (lat: number, lon: number) => void }) {
  const elRef = useRef<HTMLDivElement | null>(null);
  const viewerRef = useRef<any>(null);
  const cesiumRef = useRef<any>(null);
  const propsRef = useRef(props);
  const onPickRef = useRef(props.onPick);
  const pinRef = useRef<any>(null);
  propsRef.current = props;
  onPickRef.current = props.onPick;

  useEffect(() => {
    let destroyed = false;
    let clickHandler: any = null;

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

      const viewer = new Cesium.Viewer(elRef.current, {
        timeline: false,
        animation: false,
        geocoder: false,
        homeButton: false,
        sceneModePicker: false,
        baseLayerPicker: false,
        baseLayer: Cesium.ImageryLayer.fromProviderAsync(
          Cesium.TileMapServiceImageryProvider.fromUrl(Cesium.buildModuleUrl("Assets/Textures/NaturalEarthII"))
        ),
        navigationHelpButton: false,
        fullscreenButton: false,
        infoBox: false,
        selectionIndicator: false
      });
      viewerRef.current = viewer;

      const initialLayers = propsRef.current.layers;
      viewer.scene.globe.enableLighting = initialLayers.lighting;
      viewer.scene.skyAtmosphere.show = initialLayers.atmosphere;
      viewer.scene.fog.enabled = initialLayers.fog;

      applyTimeline(viewer, Cesium, propsRef.current.year);

      viewer.camera.flyTo({
        destination: Cesium.Cartesian3.fromDegrees(4.9041, 52.3676, 2_000_000),
        duration: 0.0
      });

      // Click on the globe: drop a pin and report the coordinates to the info panel.
      clickHandler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);
      clickHandler.setInputAction((movement: any) => {
        const cartesian = viewer.camera.pickEllipsoid(movement.position, viewer.scene.globe.ellipsoid);
        if (!cartesian) return;
        const carto = Cesium.Cartographic.fromCartesian(cartesian);
        const lat = Number(Cesium.Math.toDegrees(carto.latitude).toFixed(4));
        const lon = Number(Cesium.Math.toDegrees(carto.longitude).toFixed(4));
        if (pinRef.current) {
          try { viewer.entities.remove(pinRef.current); } catch { /* ignore */ }
        }
        pinRef.current = viewer.entities.add({
          position: Cesium.Cartesian3.fromDegrees(lon, lat),
          point: { pixelSize: 11, color: Cesium.Color.ORANGE, outlineColor: Cesium.Color.BLACK, outlineWidth: 2 },
          label: {
            text: lat.toFixed(2) + ", " + lon.toFixed(2),
            font: "12px sans-serif",
            fillColor: Cesium.Color.WHITE,
            style: Cesium.LabelStyle.FILL_AND_OUTLINE,
            outlineColor: Cesium.Color.BLACK,
            outlineWidth: 3,
            pixelOffset: new Cesium.Cartesian2(0, -22),
            showBackground: true
          }
        });
        if (onPickRef.current) onPickRef.current(lat, lon);
      }, Cesium.ScreenSpaceEventType.LEFT_CLICK);

      if (initialLayers.quakes) void loadQuakes(viewer, Cesium, destroyed);
    }

    if (elRef.current) void init();

    return () => {
      destroyed = true;
      if (clickHandler) {
        try { clickHandler.destroy(); } catch { /* ignore */ }
      }
      if (viewerRef.current) {
        viewerRef.current.destroy();
        viewerRef.current = null;
      }
    };
  }, []);

  // Globe layer toggles from the Info panel.
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer) return;
    viewer.scene.globe.enableLighting = props.layers.lighting;
    viewer.scene.skyAtmosphere.show = props.layers.atmosphere;
    viewer.scene.fog.enabled = props.layers.fog;
    const quakeSource = viewer.dataSources.getByName("usgs-earthquakes")[0];
    if (quakeSource) {
      quakeSource.show = props.layers.quakes;
    } else if (props.layers.quakes && cesiumRef.current) {
      void loadQuakes(viewer, cesiumRef.current, false);
    }
  }, [props.layers]);

  // Timeline: park the sun on 21 June of the chosen year at 12:00 UTC so the day/night terminator tracks the slider.
  useEffect(() => {
    const viewer = viewerRef.current;
    const Cesium = cesiumRef.current;
    if (!viewer || !Cesium) return;
    applyTimeline(viewer, Cesium, props.year);
  }, [props.year]);

  return <div ref={elRef} className="absolute inset-0" />;
}

async function loadQuakes(viewer: any, Cesium: any, destroyed: boolean) {
  try {
    const res = await fetch("https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson", { signal: AbortSignal.timeout(10000) });
    if (!res.ok || destroyed) return;
    const data = await res.json();
    const features: any[] = Array.isArray(data?.features) ? data.features : [];
    const source = new Cesium.CustomDataSource("usgs-earthquakes");
    for (const f of features) {
      const coords = f?.geometry?.coordinates;
      const mag = Number(f?.properties?.mag ?? 0);
      if (!Array.isArray(coords) || coords.length < 2) continue;
      const color = mag >= 5 ? Cesium.Color.RED : mag >= 3.5 ? Cesium.Color.ORANGE : Cesium.Color.YELLOW;
      source.entities.add({
        position: Cesium.Cartesian3.fromDegrees(Number(coords[0]), Number(coords[1]), Number(coords[2] ?? 0) * 1000),
        point: { pixelSize: 6 + Math.min(10, Math.max(0, mag) * 1.6), color: color.withAlpha(0.85), outlineColor: Cesium.Color.BLACK, outlineWidth: 1 },
        properties: { title: String(f?.properties?.title ?? "Earthquake"), magnitude: mag, url: String(f?.properties?.url ?? "") }
      });
    }
    if (!destroyed) viewer.dataSources.add(source);
  } catch {
    // Keep the globe usable when the feed is unreachable.
  }
}

function applyTimeline(viewer: any, Cesium: any, year: number) {
  try {
    viewer.clock.shouldAnimate = false;
    viewer.clock.currentTime = Cesium.JulianDate.fromIso8601(String(year) + "-06-21T12:00:00Z");
  } catch {
    // keep the previous clock time if the date could not be parsed
  }
}
