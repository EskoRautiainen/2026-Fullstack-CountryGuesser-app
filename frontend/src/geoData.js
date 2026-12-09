// --------------------------------------------------------------------------------------------------------------------
//        WORLD MAP DATA (shared by the home globe and the game map)
// --------------------------------------------------------------------------------------------------------------------

// GeoJSON.json is ~15 MB, so fetch and parse it once and reuse it on every screen.
let geoDataPromise = null;

export function loadGeoData() {
  geoDataPromise ??= fetch("/GeoJSON.json")
    .then(res => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    })
    .catch(err => {
      geoDataPromise = null; // Allow a retry on the next visit
      throw err;
    });
  return geoDataPromise;
}
