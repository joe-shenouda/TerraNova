import "./globals.css";
import "cesium/Build/Cesium/Widgets/widgets.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terra Nova — 3D Geospatial Earth Studio",
  description:
    "High-resolution 3D Earth studio with sub-meter Esri/Maxar satellite imagery, Sentinel-2 cloudless mosaic, 3D global elevation terrain, NASA VIIRS night city lights, live weather, and USGS seismic intelligence.",
  openGraph: {
    title: "Terra Nova — 3D Geospatial Earth Studio",
    description:
      "Interactive high-resolution 3D Earth globe with satellite imagery, 3D terrain relief, real-time solar terminator, NASA night city lights, weather, and USGS earthquakes.",
    type: "website",
    url: "https://www.shenouda.nl/terranova/studio/",
    images: ["https://raw.githubusercontent.com/joe-shenouda/TerraNova/main/social-preview.png"],
  },
  alternates: { canonical: "https://www.shenouda.nl/terranova/studio/" },
  twitter: {
    card: "summary_large_image",
    images: ["https://raw.githubusercontent.com/joe-shenouda/TerraNova/main/social-preview.png"],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
