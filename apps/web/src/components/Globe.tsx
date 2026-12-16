"use client";
import { useEffect, useRef } from "react";

export type LayerState = { lighting: boolean; atmosphere: boolean; fog: boolean };

export function Globe(props: { year: number; layers: LayerState }) {
  const elRef = useRef<HTMLDivElement | null>(null);
  const viewerRef = useRef<any>(null);
  const cesiumRef = useRef<any>(null);
  const propsRef = useRef(props);
  propsRef.current = props;

  useEffect(() => {
    let destroyed = false;

    async function init() {
      // Cesium loads its workers and textures from CESIUM_BASE_URL.
      const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
      (window as unknown as { CESIUM_BASE_URL?: string }).CESIUM_BASE_URL = basePath + "/cesium/";
      const Cesium = await import("cesium");
      if (destroyed || !elRef.current) return;
      cesiumRef.current = Cesium;

      // Optional: set a free Cesium ion token to drop the default-token notice.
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
    }

    if (elRef.current) void init();

    return () => {
      destroyed = true;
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

function applyTimeline(viewer: any, Cesium: any, year: number) {
  try {
    viewer.clock.shouldAnimate = false;
    viewer.clock.currentTime = Cesium.JulianDate.fromIso8601(String(year) + "-06-21T12:00:00Z");
  } catch {
    // keep the previous clock time if the date could not be parsed
  }
}
