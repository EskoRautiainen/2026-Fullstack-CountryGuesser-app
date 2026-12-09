// --------------------------------------------------------------------------------------------------------------------
//        HOME GLOBE: turns to the chosen region and lights up its countries
// --------------------------------------------------------------------------------------------------------------------
import { useDeferredValue, useEffect, useState } from "react";
import { ComposableMap, Geographies, Geography, Graticule, Sphere } from "react-simple-maps";
import { REGION_VIEW } from "../game";

const SIZE = 600;

function Globe({ region: selectedRegion }) {
  // The globe is redrawn on every turn. Deferring it lets the setup buttons update first on slow devices.
  const region = useDeferredValue(selectedRegion);
  const [longitude, latitude] = REGION_VIEW[region].coordinates;
  const [geoData, setGeoData] = useState(null);
  const [regionCodes, setRegionCodes] = useState(new Set());

  // globe.json is a light copy of the game map made by scripts/make-globe-map.js. The globe is redrawn on every turn,
  // which took most of a second with the full map.
  useEffect(() => {
    let ignore = false;
    fetch("/globe.json")
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then(data => { if (!ignore) setGeoData(data); })
      .catch(err => console.error("Failed to load the globe map:", err));
    return () => { ignore = true; };
  }, []);

  useEffect(() => {
    let ignore = false;
    fetch(`/api/${region}`)
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then(countries => { if (!ignore) setRegionCodes(new Set(countries.map(c => c.code.toUpperCase()))); })
      .catch(err => console.error("Failed to load countries:", err));
    return () => { ignore = true; };
  }, [region]);

  return (
    <ComposableMap
      className="globe"
      aria-hidden="true"
      width={SIZE}
      height={SIZE}
      projection="geoOrthographic"
      projectionConfig={{ rotate: [-longitude, -latitude, 0], scale: SIZE / 2 - 4 }} // Turns the region to the front
    >
      <Sphere className="globe-sea" />
      <Graticule className="globe-grid" />
      {geoData && (
        <Geographies geography={geoData}>
          {({ geographies }) => geographies.map(geo => (
            <Geography
              key={geo.rsmKey}
              geography={geo}
              className={regionCodes.has(geo.properties["ISO3166-1-Alpha-2"]) ? "globe-land in-region" : "globe-land"}
            />
          ))}
        </Geographies>
      )}
    </ComposableMap>
  );
}

export default Globe;
