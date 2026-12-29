/**
 * MICRO-COSM: Bacterial World — Unified v4.0 Core Bundle (microcosm_bundle.js)
 * Drop-in replacement providing BIOME_BASELINES, maps_data, physics, biochemistry, and genes.
 */

/* 1. BIOME BASELINES */
const BIOME_BASELINES = Object.freeze({
  congo_basin: {
    id: 'congo_basin',
    name: 'Congo Basin & Albertine Rift',
    zones: {
      canopy: {
        abioticBaseline: { tempC: 27, ph: 6.4, o2: 21.0, moisture: 75, light: 95, fungalDom: 15, carryingCap: 45 },
        startingResources: { biomass: 25, glucose: 40, nitrogen: 12, oxygen: 42, atp: 15, waste: 4 }
      },
      spire: {
        abioticBaseline: { tempC: 24, ph: 5.5, o2: 18.0, moisture: 88, light: 35, fungalDom: 75, carryingCap: 55 },
        startingResources: { biomass: 25, glucose: 20, nitrogen: 12, oxygen: 36, atp: 15, waste: 4 }
      },
      rhizosphere: {
        abioticBaseline: { tempC: 23, ph: 6.1, o2: 15.0, moisture: 82, light: 10, fungalDom: 65, carryingCap: 65 },
        startingResources: { biomass: 25, glucose: 20, nitrogen: 25, oxygen: 30, atp: 15, waste: 4 }
      },
      humus: {
        abioticBaseline: { tempC: 24, ph: 5.8, o2: 12.0, moisture: 90, light: 5, fungalDom: 45, carryingCap: 60 },
        startingResources: { biomass: 25, glucose: 20, nitrogen: 12, oxygen: 24, atp: 15, waste: 4 }
      },
      swamp: {
        abioticBaseline: { tempC: 25, ph: 4.9, o2: 3.0, moisture: 100, light: 15, fungalDom: 20, carryingCap: 55 },
        startingResources: { biomass: 25, glucose: 20, nitrogen: 12, oxygen: 6, atp: 15, waste: 12 }
      },
      hydro_vent: {
        abioticBaseline: { tempC: 72, ph: 6.8, o2: 5.0, moisture: 100, light: 0, fungalDom: 10, carryingCap: 40 },
        startingResources: { biomass: 25, glucose: 20, nitrogen: 12, oxygen: 10, atp: 15, waste: 4 }
      }
    }
  }
});

/* 2. MAPS DATA (Gas / Light / Food Layers) */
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
  for (const zId of zoneIds) {
    const g = MAP_GAS_DEFAULTS.initialByZone[zId] || { o2: 12.0, co2: 0.2, ch4: 0.01, h2s: 0.01 };
    mapGas[zId] = { ...g };
    mapLight[zId] = BIOME_BASELINES.congo_basin.zones[zId]?.abioticBaseline?.light ?? 15;
    mapFood[zId] = 1.0;
  }
  return { mapGas, mapLight, mapFood };
}

/* 3. PHYSICS ENGINE */
const PHYSICS_ENGINE = {
  stepGasDiffusion(mapGas, highways, links, dt) {
    if (!mapGas || !links) return;
    const ratios = MAP_GAS_DEFAULTS.diffusionRatio;
    for (const h of links) {
      const bw = Math.max(0, Math.min(1, Number(highways?.[h.id] ?? h.defaultBw ?? 0)));
      if (bw <= 0 || !mapGas[h.a] || !mapGas[h.b]) continue;
      for (const [gas, ratio] of Object.entries(ratios)) {
        const diff = (mapGas[h.a][gas] || 0) - (mapGas[h.b][gas] || 0);
        const flux = diff * bw * 0.06 * ratio * dt;
        mapGas[h.a][gas] = Math.max(0, (mapGas[h.a][gas] || 0) - flux);
        mapGas[h.b][gas] = Math.max(0, (mapGas[h.b][gas] || 0) + flux);
      }
    }
  },

  temperatureFactor(tempC, optC = 27) {
    const diff = Math.abs((Number(tempC) || 25) - (Number(optC) || 27));
    if (diff <= 5) return 1.0;
    if (diff >= 45) return 0.2;
    return Math.max(0.2, 1.0 - ((diff - 5) / 40) * 0.8);
  },

  phFactor(ph, optPh = 6.0, acidResist = 0) {
    const diff = Math.abs((Number(ph) || 6.0) - optPh);
    if (diff <= 0.6) return 1.0;
    const penalty = Math.min(0.75, (diff - 0.6) * 0.28);
    const mitigated = penalty * (1 - Math.max(0, Math.min(0.85, acidResist)));
    return Math.max(0.25, 1.0 - mitigated);
  },

  computeLightPct(baseLight = 95, canopyBiomass = 25) {
    const shade = Math.min(0.65, Math.max(0, (canopyBiomass - 20) * 0.008));
    return Math.max(0, baseLight * (1 - shade));
  }
};

/* 4. BIOCHEMISTRY */
const BIOCHEMISTRY = {
  michaelisMenten(substrate, vmax = 1.0, km = 6.0) {
    const s = Math.max(0, Number(substrate) || 0);
    return (vmax * s) / (km + s);
  }
};

/* 5. GENES & BEHAVIOR ARCHETYPES */
const BEHAVIOR_ARCHETYPES = Object.freeze({
  'Producer':         { color: '#34d399', badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40' },
  'Alchemist':        { color: '#38bdf8', badge: 'bg-sky-500/15 text-sky-300 border-sky-500/40' },
  'Biofilm Defender': { color: '#fbbf24', badge: 'bg-amber-500/15 text-amber-300 border-amber-500/40' },
  'Acidifier':        { color: '#fb7185', badge: 'bg-rose-500/15 text-rose-300 border-rose-500/40' },
  'Lytic Hunter':     { color: '#c084fc', badge: 'bg-purple-500/15 text-purple-300 border-purple-500/40' },
  'Grazer':           { color: '#2dd4bf', badge: 'bg-teal-500/15 text-teal-300 border-teal-500/40' }
});

const GENE_LIBRARY = Object.freeze({
  'Surface Mimicry':   { fitnessCost: 0.08, phageEvade: 0.55 },
  'EPS Biofilm':       { fitnessCost: 0.10, biofilmShield: 0.45, acidResist: 0.25, phageEvade: 0.25 },
  'EPS Slime':         { fitnessCost: 0.06, biofilmShield: 0.30, acidResist: 0.15 },
  'Acid Tolerance':    { fitnessCost: 0.05, acidResist: 0.45, phBuffer: 0.015 },
  'Acid Buffering':    { fitnessCost: 0.05, acidResist: 0.25, phBuffer: 0.03 },
  'Heat Shield':       { fitnessCost: 0.07, heatOptBonus: 38 },
  'Taq Stability':     { fitnessCost: 0.05, heatOptBonus: 20 },
  'Silica Crust':      { fitnessCost: 0.08, heatOptBonus: 18, biofilmShield: 0.25 },
  'N2 Fixation':       { fitnessCost: 0.10, nFixRate: 1.0 },
  'Nitrogenase':       { fitnessCost: 0.07, nFixRate: 0.6 },
  'Oxygenic Photosyn': { fitnessCost: 0.08, photoRate: 1.0 },
  'Siderophores':      { fitnessCost: 0.05, toxinEfflux: 0.35 },
  'Efflux Pump':       { fitnessCost: 0.06, toxinEfflux: 0.45 },
  'Methanogenesis':    { fitnessCost: 0.07, methaneYield: 1.0 },
  'Fermentation':      { fitnessCost: 0.04, acidResist: 0.2 }
});

function computeTraitProfile(innateTraits = [], extraTraits = []) {
  const profile = {
    fitnessCost: 0,
    acidResist: 0,
    heatOptBonus: 0,
    toxinEfflux: 0,
    biofilmShield: 0,
    nFixRate: 0,
    photoRate: 0,
    methaneYield: 0,
    phBuffer: 0,
    phageEvade: 0
  };
  for (const trait of [...innateTraits, ...extraTraits]) {
    const g = GENE_LIBRARY[trait];
    if (!g) continue;
    profile.fitnessCost = Math.min(0.45, profile.fitnessCost + (g.fitnessCost || 0));
    profile.acidResist = Math.min(0.85, profile.acidResist + (g.acidResist || 0));
    profile.heatOptBonus += g.heatOptBonus || 0;
    profile.toxinEfflux = Math.min(0.85, profile.toxinEfflux + (g.toxinEfflux || 0));
    profile.biofilmShield = Math.min(0.85, profile.biofilmShield + (g.biofilmShield || 0));
    profile.nFixRate += g.nFixRate || 0;
    profile.photoRate += g.photoRate || 0;
    profile.methaneYield += g.methaneYield || 0;
    profile.phBuffer += g.phBuffer || 0;
    profile.phageEvade = Math.min(0.85, profile.phageEvade + (g.phageEvade || 0));
  }
  return profile;
}

/* 6. O2 / GAS SYNC HELPER (call at the end of simulationTick) */
function syncMicrocosmO2(state) {
  if (!state?.regionData) return;
  for (const [zId, rd] of Object.entries(state.regionData)) {
    const o2 = Math.max(0, Math.min(25, rd.resources?.oxygen || 0));
    rd.o2 = o2;
    if (state.mapGas?.[zId]) state.mapGas[zId].o2 = o2;
  }
}
