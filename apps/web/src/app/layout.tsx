import "./globals.css";
import "cesium/Build/Cesium/Widgets/widgets.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terra Nova - Live Geospatial Demo (MVP)",
  description: "Terra Nova MVP - interactive 3D globe with place search, live Open-Meteo weather, layer toggles and a timeline. Static demo of the Next.js + Fastify monorepo.",
  openGraph: {
    title: "Terra Nova - Live Geospatial Demo",
    description: "Interactive 3D Cesium globe with place search, live Open-Meteo weather, layers and timeline.",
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
