// --------------------------------------------------------------------------------------------------------------------
//        MAKE public/globe.json: a light copy of public/GeoJSON.json for the home-screen globe
// --------------------------------------------------------------------------------------------------------------------
// The globe is redrawn from scratch whenever it turns, and the full map (~550 000 points) took most of a second.
// Each ring is simplified with the Douglas-Peucker algorithm, which keeps a subset of the original points in order.
// Moving points instead (snapping them to a grid) pinched narrow coasts into shapes that d3 cannot clip at the
// globe's edge, which filled the whole globe.
//
// Run from frontend/:  node scripts/make-globe-map.js
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const TOLERANCE = 0.1; // Degrees. The 600 px globe shows about 5 px per degree, so this is half a pixel.
const publicDir = join(import.meta.dirname, "..", "public");

// Distance from point p to the line through a and b, in degrees
function distanceToLine([x, y], [x1, y1], [x2, y2]) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const length = Math.hypot(dx, dy);
  if (length === 0) return Math.hypot(x - x1, y - y1);
  return Math.abs(dy * x - dx * y + x2 * y1 - y2 * x1) / length;
}

// Douglas-Peucker: keep the point farthest from the line between the ends if it is farther than TOLERANCE,
// then repeat on both halves. A stack instead of recursion handles lines of any length.
function simplifyLine(points) {
  const keep = new Uint8Array(points.length);
  keep[0] = keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];
  while (stack.length > 0) {
    const [first, last] = stack.pop();
    let farthest = -1;
    let maxDistance = TOLERANCE;
    for (let i = first + 1; i < last; i++) {
      const distance = distanceToLine(points[i], points[first], points[last]);
      if (distance > maxDistance) {
        farthest = i;
        maxDistance = distance;
      }
    }
    if (farthest !== -1) {
      keep[farthest] = 1;
      stack.push([first, farthest], [farthest, last]);
    }
  }
  return points.filter((_, i) => keep[i]);
}

// Twice the signed area of a ring in degrees; its sign tells the ring's winding direction
function signedArea(ring) {
  let sum = 0;
  for (let i = 1; i < ring.length; i++) sum += ring[i - 1][0] * ring[i][1] - ring[i][0] * ring[i - 1][1];
  return sum;
}

// A ring starts and ends on the same point, so it is simplified as two halves split at its middle point.
// Returns null when the ring is too small to keep, or flips, which would make the globe fill everything but it.
function simplifyRing(ring) {
  const middle = Math.floor(ring.length / 2);
  const out = [...simplifyLine(ring.slice(0, middle + 1)), ...simplifyLine(ring.slice(middle)).slice(1)];
  if (out.length < 4) return null; // A closed ring needs three corners plus the closing point
  if (Math.sign(signedArea(out)) !== Math.sign(signedArea(ring))) return null;
  return out;
}

// Polygons that vanish are dropped, but a country always keeps its largest one so it stays on the globe
function simplifyPolygons(polygons) {
  const kept = polygons
    .map(rings => [simplifyRing(rings[0]), ...rings.slice(1).map(simplifyRing).filter(Boolean)])
    .filter(rings => rings[0]);
  if (kept.length > 0) return kept;

  const largest = polygons.reduce((a, b) => (Math.abs(signedArea(b[0])) > Math.abs(signedArea(a[0])) ? b : a));
  return [[largest[0]]];
}

const source = JSON.parse(readFileSync(join(publicDir, "GeoJSON.json"), "utf8"));
let pointsBefore = 0;
let pointsAfter = 0;
const countPoints = (polygons) => polygons.flat().reduce((n, ring) => n + ring.length, 0);

const features = source.features.map(({ properties, geometry }) => {
  const polygons = geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
  const simplified = simplifyPolygons(polygons);
  pointsBefore += countPoints(polygons);
  pointsAfter += countPoints(simplified);
  return {
    type: "Feature",
    properties: { name: properties.name, "ISO3166-1-Alpha-2": properties["ISO3166-1-Alpha-2"] },
    geometry: { type: "MultiPolygon", coordinates: simplified },
  };
});

writeFileSync(join(publicDir, "globe.json"), JSON.stringify({ type: "FeatureCollection", features }));
console.log(`globe.json: ${features.length} countries, ${pointsBefore} -> ${pointsAfter} points`);
