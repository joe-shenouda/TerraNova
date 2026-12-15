"use client";
import { useEffect, useRef } from "react";

export function Globe(props: { year: number }) {
  const elRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let viewer: any = null;
    let destroyed = false;

    async function init() {
      // Cesium loads its workers and textures from CESIUM_BASE_URL.
      (window as unknown as { CESIUM_BASE_URL?: string }).CESIUM_BASE_URL = "/cesium/";
      const Cesium = await import("cesium");
      if (destroyed) return;

      // Optional: set a free Cesium ion token to drop the default-token notice.
      const ionToken = process.env.NEXT_PUBLIC_CESIUM_ION_TOKEN;
      if (ionToken) {
        Cesium.Ion.defaultAccessToken = ionToken;
      }

      viewer = new Cesium.Viewer(elRef.current!, {
        timeline: false,
        animation: false,
        geocoder: false,
        homeButton: false,
        sceneModePicker: false,
        baseLayerPicker: true,
        navigationHelpButton: false,
        fullscreenButton: false,
        infoBox: false,
        selectionIndicator: false
      });

      viewer.scene.globe.enableLighting = true;
      viewer.scene.skyAtmosphere.show = true;
      viewer.scene.fog.enabled = true;

      viewer.camera.flyTo({
        destination: Cesium.Cartesian3.fromDegrees(4.9041, 52.3676, 2_000_000),
        duration: 0.0
      });
    }

    if (elRef.current) init();

    return () => {
      destroyed = true
      if (viewer) viewer.destroy();
    };
  }, []);

  useEffect(() => {
    // TIME-001 seam: wire year to historical imagery switching later.
  }, [props.year]);

  return <div ref={elRef} className="absolute inset-0" />;
}
