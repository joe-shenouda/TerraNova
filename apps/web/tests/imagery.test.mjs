import test from "node:test";
import assert from "node:assert/strict";
import {
  BASEMAPS,
  ESRI_TERRAIN_URL,
  INITIAL_VIEW,
  OVERLAYS,
  SHOWCASE_DESTINATIONS,
  buildSolarIsoString,
  formatAltitude,
  formatCoordinates,
  formatUtcMinutes,
  getBasemap,
} from "../src/lib/imagery.ts";

test("all basemaps and overlays use HTTPS keyless tile templates", () => {
  assert.ok(BASEMAPS.length >= 4);
  for (const b of BASEMAPS) {
    assert.ok(b.url.startsWith("https://"), `${b.id} must use HTTPS`);
    assert.ok(b.url.includes("{z}") && b.url.includes("{x}") && b.url.includes("{y}"), `${b.id} must contain z/x/y placeholders`);
    assert.ok(!b.url.includes("token="), `${b.id} must be keyless`);
    assert.ok(b.maximumLevel >= 14, `${b.id} should support high-resolution zoom`);
  }
  for (const o of Object.values(OVERLAYS)) {
    assert.ok(o.url.startsWith("https://"), `${o.id} must use HTTPS`);
    assert.ok(o.url.includes("{z}") && o.url.includes("{x}") && o.url.includes("{y}"));
  }
  assert.ok(ESRI_TERRAIN_URL.startsWith("https://elevation3d.arcgis.com/"));
  assert.equal(getBasemap("satellite").id, "satellite");
  assert.equal(getBasemap("unknown").id, "satellite");
});

test("showcase destinations and initial view have valid geospatial bounds", () => {
  assert.ok(SHOWCASE_DESTINATIONS.length >= 6);
  for (const d of [INITIAL_VIEW, ...SHOWCASE_DESTINATIONS]) {
    assert.ok(d.lat >= -90 && d.lat <= 90, `${d.id} lat`);
    assert.ok(d.lon >= -180 && d.lon <= 180, `${d.id} lon`);
    assert.ok(d.altitudeM >= 1000, `${d.id} altitude`);
    if (d.pitchDeg !== undefined) {
      assert.ok(d.pitchDeg < 0 && d.pitchDeg >= -90, `${d.id} pitch`);
    }
  }
});

test("solar ISO string and telemetry formatters format accurately", () => {
  assert.equal(buildSolarIsoString(0, 6, 21, 2026), "2026-06-21T00:00:00Z");
  assert.equal(buildSolarIsoString(815, 12, 21, 2026), "2026-12-21T13:35:00Z");
  assert.equal(buildSolarIsoString(-60, 3, 21, 2026), "2026-03-21T23:00:00Z");
  assert.equal(formatUtcMinutes(750), "12:30 UTC");
  assert.equal(formatCoordinates(52.3676, 4.9041), "52.3676° N, 4.9041° E");
  assert.equal(formatCoordinates(-33.8568, -112.1125), "33.8568° S, 112.1125° W");
  assert.equal(formatAltitude(640), "640 m");
  assert.equal(formatAltitude(12500), "12.5 km");
  assert.equal(formatAltitude(2_600_000), "2,600 km");
});
