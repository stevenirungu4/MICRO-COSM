/**
 * MICRO-COSM: Bacterial World — Spatial Map Layers (maps_data.js)
 * -----------------------------------------------------------------------------
 * Inspired by petri-dish-master's separated MapGas, MapLight, and MapFood layers.
 * Keeps gas, light, and nutrient pools cleanly separated from UI rendering and
 * initialized from BIOME_BASELINES (read-only control).
 */

const MAP_GAS_DEFAULTS = {
  // Relative gas diffusion coefficients vs O2 (ACS Environ. Sci. Technol., 2011)
  diffusionRatio: {
    o2: 1.0000,
    co2: 0.7961,
    ch4: 0.8495,
    h2s: 0.7600
  },
  initialByZone: {
    canopy:      { o2: 21.0, co2: 0.04, ch4: 0.002, h2s: 0.000 },
    spire:       { o2: 18.0, co2: 0.12, ch4: 0.010, h2s: 0.002 },
    rhizosphere: { o2: 15.0, co2: 0.35, ch4: 0.020, h2s: 0.005 },
    humus:       { o2: 12.0, co2: 0.60, ch4: 0.050, h2s: 0.010 },
    swamp:       { o2: 3.0,  co2: 1.80, ch4: 0.850, h2s: 0.180 },
    hydro_vent:  { o2: 5.0,  co2: 2.20, ch4: 0.450, h2s: 1.400 }
  }
};

const MAP_LIGHT_DEFAULTS = {
  // Beer-Lambert extinction coefficient (k) for canopy shading
  extinctionK: 0.018,
  initialByZone: {
    canopy:      { parPct: 95, uvIndex: 6.5 },
    spire:       { parPct: 35, uvIndex: 1.8 },
    rhizosphere: { parPct: 10, uvIndex: 0.2 },
    humus:       { parPct: 5,  uvIndex: 0.1 },
    swamp:       { parPct: 15, uvIndex: 0.8 },
    hydro_vent:  { parPct: 0,  uvIndex: 0.0 }
  }
};

const MAP_FOOD_DEFAULTS = {
  initialByZone: {
    canopy:      { biomass: 25, glucose: 40, nitrogen: 12, atp: 15, waste: 4 },
    spire:       { biomass: 25, glucose: 20, nitrogen: 12, atp: 15, waste: 4 },
    rhizosphere: { biomass: 25, glucose: 20, nitrogen: 25, atp: 15, waste: 4 },
    humus:       { biomass: 25, glucose: 20, nitrogen: 12, atp: 15, waste: 4 },
    swamp:       { biomass: 25, glucose: 20, nitrogen: 12, atp: 15, waste: 12 },
    hydro_vent:  { biomass: 25, glucose: 20, nitrogen: 12, atp: 15, waste: 4 }
  }
};

function createInitialMapLayers(zoneIds) {
  const mapGas = {};
  const mapLight = {};
  const mapFood = {};
  zoneIds.forEach(z => {
    mapGas[z]   = { ...(MAP_GAS_DEFAULTS.initialByZone[z]   || { o2: 15, co2: 0.2, ch4: 0.01, h2s: 0 }) };
    mapLight[z] = { ...(MAP_LIGHT_DEFAULTS.initialByZone[z] || { parPct: 20, uvIndex: 1 }) };
    mapFood[z]  = { ...(MAP_FOOD_DEFAULTS.initialByZone[z]  || { biomass: 20, glucose: 20, nitrogen: 10, atp: 12, waste: 4 }) };
  });
  return { mapGas, mapLight, mapFood };
}