import "./globals.css";
import "cesium/Build/Cesium/Widgets/widgets.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terra Nova - Static Client Demo (MVP)",
  description: "Static client demo of the Terra Nova Next.js front end (the Fastify API is not deployed here): 3D globe with Open-Meteo geocoding/weather, click-to-pin reverse geocoding and USGS earthquakes.",
  openGraph: {
    title: "Terra Nova - Static Client Demo",
    description: "Static client demo of the Terra Nova 3D Cesium globe: Open-Meteo geocoding/weather and USGS earthquakes, no Fastify API connected.",
    type: "website",
    url: "https://joe-shenouda.github.io/TerraNova/",
    images: ["https://raw.githubusercontent.com/joe-shenouda/TerraNova/main/social-preview.png"]
  },
  alternates: { canonical: "https://joe-shenouda.github.io/TerraNova/" },
  twitter: { card: "summary_large_image", images: ["https://raw.githubusercontent.com/joe-shenouda/TerraNova/main/social-preview.png"] }
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
