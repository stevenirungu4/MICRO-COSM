/**
 * MICRO-COSM: Bacterial World — Regional Diffusion, Gas Sync & Homeostasis (physics.js)
 */
const PHYSICS = {
  TROPICAL_Q10: 2.16,
  REF_TEMP_C: 24.0,

  temperatureFactor(tempC, heatOptC = 27.0) {
    const t = Number(tempC) || 25;
    const opt = Number(heatOptC) || 27;
    if (t <= opt) {
      const scale = opt >= 60 ? 0.45 : 1.0;
      return Math.max(0.25, Math.min(2.4, Math.pow(this.TROPICAL_Q10, (t - this.REF_TEMP_C) / 10.0) * scale));
    }
    const over = t - opt;
    return Math.max(0.1, Math.exp(-(over * over) / (opt >= 60 ? 450 : 220)));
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
  },

  stepGasDiffusion(mapGas, highways, links, dt) {
    if (!mapGas || !Array.isArray(links)) return;
    const ratios = (typeof MAP_GAS_DEFAULTS !== 'undefined' && MAP_GAS_DEFAULTS.diffusionRatio) || {
      o2: 1.0, co2: 0.7961, ch4: 0.8495, h2s: 0.76
    };
    for (const h of links) {
      const rawBw = highways && typeof highways === 'object' && !Array.isArray(highways)
        ? highways[h.id]
        : h.defaultBw;
      const bw = Math.max(0, Math.min(1, Number(rawBw ?? h.defaultBw ?? 0)));
      if (bw <= 0 || !mapGas[h.a] || !mapGas[h.b]) continue;
      for (const [gas, ratio] of Object.entries(ratios)) {
        const diff = (mapGas[h.a][gas] || 0) - (mapGas[h.b][gas] || 0);
        const flux = diff * bw * 0.06 * ratio * dt;
        mapGas[h.a][gas] = Math.max(0, (mapGas[h.a][gas] || 0) - flux);
        mapGas[h.b][gas] = Math.max(0, (mapGas[h.b][gas] || 0) + flux);
      }
    }
  },

  diffusePools(zonePools, highways, dt, biomeId = 'congo_basin') {
    const base = typeof getBiomeBaseline === 'function'
      ? getBiomeBaseline(biomeId)
      : BIOME_BASELINES.congo_basin;
    const deltas = {};
    for (const zId of Object.keys(zonePools)) deltas[zId] = {};

    const links = Array.isArray(highways) ? highways : (base.highways || []);
    for (const hw of links) {
      const bw = Math.max(0, Math.min(1, Number(hw.bandwidth ?? hw.defaultBw ?? 0)));
      if (bw <= 0) continue;
      const poolA = zonePools[hw.a];
      const poolB = zonePools[hw.b];
      if (!poolA || !poolB) continue;

      for (const k of ['glucose', 'nitrogen', 'biomass', 'waste', 'oxygen', 'co2', 'ch4', 'h2s']) {
        const diff = (poolA[k] || 0) - (poolB[k] || 0);
        const flux = diff * bw * 0.18 * dt;
        deltas[hw.a][k] = (deltas[hw.a][k] || 0) - flux;
        deltas[hw.b][k] = (deltas[hw.b][k] || 0) + flux;
      }
    }

    for (const [zId, d] of Object.entries(deltas)) {
      const pool = zonePools[zId];
      if (!pool) continue;
      for (const [k, v] of Object.entries(d)) {
        pool[k] = Math.max(0, (pool[k] || 0) + v);
      }
      const zBase = base.zones[zId]?.abioticBaseline;
      if (zBase) {
        pool.waste = Math.max(0, (pool.waste || 0) - 0.04 * dt * Math.max(0, (pool.waste || 0) - 6) * 0.1);
        pool.biomass = Math.max(0, (pool.biomass || 0) - 0.015 * dt * Math.max(0, (pool.biomass || 0) - 30) * 0.05);
        pool.glucose = (pool.glucose || 0) + 0.02 * dt;
      }
    }
  },

  stepZone(zoneState, zonePool, organismsInZone, dt, biomeId = 'congo_basin') {
    const base = typeof getBiomeBaseline === 'function'
      ? getBiomeBaseline(biomeId)
      : BIOME_BASELINES.congo_basin;
    const zDef = base.zones[zoneState.id];
    const basePh = zDef ? zDef.abioticBaseline.ph : 6.0;
    const lightPct = typeof MAPS_DATA !== 'undefined'
      ? MAPS_DATA.getLightProfile(zoneState.id, biomeId, zoneState.canopyShield || 0)
      : this.computeLightPct(zDef?.abioticBaseline?.light ?? 0, zonePool.biomass ?? 25);

    let phDelta = 0;
    for (const org of organismsInZone || []) {
      if (!org || org.count <= 0 || org.dormant) continue;
      const mods = typeof GENES !== 'undefined'
        ? GENES.computeModifiers(org.extraTraits || [])
        : { burden: 0, bonusRates: {}, phBuffer: 0 };
      const quorumMult = org.count >= 10 ? 1.15 : 1.0;
      const netScale = Math.max(0.1, (1 - mods.burden)) * quorumMult * Math.sqrt(org.count) * 0.12 * dt;

      if (org.reactionKey && typeof BIOCHEMISTRY !== 'undefined' && BIOCHEMISTRY.reactions?.[org.reactionKey]) {
        const res = BIOCHEMISTRY.evaluateReaction(org.reactionKey, zonePool, lightPct, netScale);
        phDelta += res.deltaPh;
      }

      for (const [res, rate] of Object.entries(mods.bonusRates || {})) {
        zonePool[res] = (zonePool[res] || 0) + rate * org.count * dt;
      }
      phDelta += (mods.phBuffer || 0) * dt;
    }

    zoneState.ph = Math.max(3.5, Math.min(8.5, (zoneState.ph ?? basePh) + phDelta + (basePh - (zoneState.ph ?? basePh)) * 0.02 * dt));
    zoneState.o2 = Math.max(0, Math.min(45, zonePool.oxygen ?? (zDef ? zDef.abioticBaseline.o2 : 10)));
    return { lightPct, phDelta };
  }
};

const PHYSICS_ENGINE = PHYSICS;

function syncMicrocosmO2(state) {
  if (!state?.regionData) return;
  for (const [zId, rd] of Object.entries(state.regionData)) {
    const o2 = Math.max(0, Math.min(45, rd.resources?.oxygen ?? rd.o2 ?? 0));
    rd.o2 = o2;
    if (state.mapGas?.[zId]) {
      state.mapGas[zId].o2 = Math.min(25, o2);
      for (const g of ['co2', 'ch4', 'h2s']) {
        if (typeof rd.resources?.[g] === 'number') {
          state.mapGas[zId][g] = Math.max(0, rd.resources[g]);
        }
      }
    }
  }
}