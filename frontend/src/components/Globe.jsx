// --------------------------------------------------------------------------------------------------------------------
//        HOME GLOBE: turns to the chosen region and lights up its countries
// --------------------------------------------------------------------------------------------------------------------
import { useDeferredValue, useEffect, useState } from "react";
import { ComposableMap, Geographies, Geography, Graticule, Sphere } from "react-simple-maps";
import { loadGeoData } from "../geoData";

// Globe rotation [-longitude, -latitude] that puts each region in front
const ROTATION = {
  europe: [-15, -48, 0],
  africa: [-18, -2, 0],
  asia: [-88, -30, 0],
};

const SIZE = 600;

function Globe({ region: selectedRegion }) {
  // Redrawing the detailed map takes a moment, so the setup buttons update first and the globe follows
  const region = useDeferredValue(selectedRegion);
  const [geoData, setGeoData] = useState(null);
  const [regionCodes, setRegionCodes] = useState(new Set());

  // Loading the map here also means it is ready when the game starts
  useEffect(() => {
    let ignore = false;
    loadGeoData()
      .then(data => { if (!ignore) setGeoData(data); })
      .catch(err => console.error("Failed to load GeoJSON:", err));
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
      projectionConfig={{ rotate: ROTATION[region], scale: SIZE / 2 - 4 }}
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
