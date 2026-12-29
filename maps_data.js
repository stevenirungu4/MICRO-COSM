/**
 * MICRO-COSM: Bacterial World — Spatial Map Layers (maps_data.js)
 */
const MAP_GAS_DEFAULTS = Object.freeze({
  diffusionRatio: { o2: 1.0, co2: 0.7961, ch4: 0.8495, h2s: 0.76 },
  initialByZone: {
    canopy:      { o2: 21.0, co2: 0.04, ch4: 0.002, h2s: 0.000 },
    spire:       { o2: 18.0, co2: 0.12, ch4: 0.010, h2s: 0.002 },
    rhizosphere: { o2: 15.0, co2: 0.35, ch4: 0.020, h2s: 0.005 },
    humus:       { o2: 12.0, co2: 0.60, ch4: 0.050, h2s: 0.010 },
    swamp:       { o2: 3.0,  co2: 1.80, ch4: 0.850, h2s: 0.180 },
    hydro_vent:  { o2: 5.0,  co2: 2.20, ch4: 0.450, h2s: 1.400 }
  }
});

function createInitialMapLayers(zoneIds = Object.keys(BIOME_BASELINES.congo_basin.zones)) {
  const mapGas = {};
  const mapLight = {};
  const mapFood = {};
  const zones = BIOME_BASELINES.congo_basin.zones;

  for (const zId of zoneIds) {
    const g = MAP_GAS_DEFAULTS.initialByZone[zId] || { o2: 12.0, co2: 0.2, ch4: 0.01, h2s: 0.01 };
    mapGas[zId] = { ...g };
    mapLight[zId] = zones[zId]?.abioticBaseline?.light ?? 15;
    mapFood[zId] = 1.0;
  }
  return { mapGas, mapLight, mapFood };
}

const MAPS_DATA = {
  getGasState(biomeId = 'congo_basin') {
    const base = typeof getBiomeBaseline === 'function'
      ? getBiomeBaseline(biomeId)
      : BIOME_BASELINES.congo_basin;
    const out = {};
    for (const zoneId of Object.keys(base.zones)) {
      out[zoneId] = { ...(MAP_GAS_DEFAULTS.initialByZone[zoneId] || { o2: 10, co2: 0.2, ch4: 0, h2s: 0 }) };
    }
    return out;
  },

  getLightProfile(zoneId, biomeId = 'congo_basin', canopyShield = 0) {
    const base = typeof getBiomeBaseline === 'function'
      ? getBiomeBaseline(biomeId)
      : BIOME_BASELINES.congo_basin;
    const zone = base.zones[zoneId];
    const baseLight = zone ? zone.abioticBaseline.light : 0;
    const clampedShield = Math.max(0, Math.min(0.85, Number(canopyShield) || 0));
    return Math.max(0, baseLight * (1 - clampedShield));
  },

  getFoodScore(zonePool = {}) {
    return (zonePool.glucose || 0) * 1.0 + (zonePool.nitrogen || 0) * 1.2 + (zonePool.biomass || 0) * 0.6;
  },

  getDominantLensKey(zonePool = {}, mode = 'food') {
    const entries = mode === 'gas'
      ? [
          ['oxygen', zonePool.oxygen || 0],
          ['co2', zonePool.co2 || 0],
          ['ch4', zonePool.ch4 || 0],
          ['h2s', zonePool.h2s || 0]
        ]
      : [
          ['glucose', zonePool.glucose || 0],
          ['nitrogen', zonePool.nitrogen || 0],
          ['biomass', zonePool.biomass || 0],
          ['waste', zonePool.waste || 0]
        ];
    entries.sort((a, b) => b[1] - a[1]);
    return entries[0][0];
  }
};