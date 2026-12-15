// Copies Cesium's static runtime assets (web workers, widgets, textures) into public/cesium
// so the Next.js app can serve them. Run automatically before dev and build.
import { cpSync, existsSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(import.meta.url);
let cesiumBuild = null;
try {
  const resolved = require.resolve("cesium/package.json");
  cesiumBuild = path.join(path.dirname(resolved), "Build", "Cesium");
} catch (e) {
  try {
    cesiumBuild = path.dirname(require.resolve("cesium"));
  } catch (e2) {
    console.error("copy-cesium: cannot locate the cesium package:", e.message);
    process.exit(1);
  }
}
if (!existsSync(path.join(cesiumBuild, "Workers"))) {
  console.error("copy-cesium: Cesium build directory not found at", cesiumBuild);
  process.exit(1);
}
const dest = path.join(process.cwd(), "public", "cesium");
mkdirSync(dest, { recursive: true });
for (const dir of ["Workers", "ThirdParty", "Assets", "Widgets"]) {
  const src = path.join(cesiumBuild, dir);
  if (existsSync(src)) cpSync(src, path.join(dest, dir), { recursive: true });
}
console.log("copy-cesium: Cesium assets copied to public/cesium");
