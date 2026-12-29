/**
 * MICRO-COSM: Bacterial World — Regional Diffusion & Homeostasis (physics.js)
 * Connects BIOME_BASELINES, MAPS_DATA, BIOCHEMISTRY, and GENES cleanly.
 */
const PHYSICS = {
  diffusePools(zonePools, highways, dt, biomeId = 'congo_basin') {
    const base = getBiomeBaseline(biomeId);
    const deltas = {};
    for (const zId of Object.keys(zonePools)) {
      deltas[zId] = {};
    }

    for (const hw of highways || []) {
      const bw = Math.max(0, Math.min(1, Number(hw.bandwidth ?? hw.defaultBw ?? 0)));
      if (bw <= 0) continue;
      const poolA = zonePools[hw.a];
      const poolB = zonePools[hw.b];
      if (!poolA || !poolB) continue;

      const keys = ['glucose', 'nitrogen', 'biomass', 'waste', 'oxygen', 'co2', 'ch4', 'h2s'];
      for (const k of keys) {
        const diff = (poolA[k] || 0) - (poolB[k] || 0);
        const flux = diff * bw * 0.18 * dt;
        deltas[hw.a][k] = (deltas[hw.a][k] || 0) - flux;
        deltas[hw.b][k] = (deltas[hw.b][k] || 0) + flux;
      }
    }

    for (const [zId, d] of Object.entries(deltas)) {
      const pool = zonePools[zId];
      for (const [k, v] of Object.entries(d)) {
        pool[k] = Math.max(0, (pool[k] || 0) + v);
      }
      // Gentle homeostasis & decay toward baseline
      const zBase = base.zones[zId]?.abioticBaseline;
      if (zBase) {
        pool.waste = Math.max(0, (pool.waste || 0) - 0.04 * dt * Math.max(0, (pool.waste || 0) - 6) * 0.1);
        pool.biomass = Math.max(0, (pool.biomass || 0) - 0.015 * dt * Math.max(0, (pool.biomass || 0) - 30) * 0.05);
        pool.glucose = (pool.glucose || 0) + 0.02 * dt;
      }
    }
  },

  stepZone(zoneState, zonePool, organismsInZone, dt, biomeId = 'congo_basin') {
    const zDef = getBiomeBaseline(biomeId).zones[zoneState.id];
    const basePh = zDef ? zDef.abioticBaseline.ph : 6.0;
    const lightPct = MAPS_DATA.getLightProfile(zoneState.id, biomeId, zoneState.canopyShield || 0);

    let phDelta = 0;
    for (const org of organismsInZone) {
      if (!org || org.count <= 0 || org.dormant) continue;
      const mods = GENES.computeModifiers(org.extraTraits || []);
      const quorumMult = org.count >= 10 ? 1.15 : 1.0;
      const netScale = Math.max(0.1, (1 - mods.burden)) * quorumMult * Math.sqrt(org.count) * 0.12 * dt;

      if (org.reactionKey && BIOCHEMISTRY.reactions[org.reactionKey]) {
        const res = BIOCHEMISTRY.evaluateReaction(org.reactionKey, zonePool, lightPct, netScale);
        phDelta += res.deltaPh;
      }

      for (const [res, rate] of Object.entries(mods.bonusRates)) {
        zonePool[res] = (zonePool[res] || 0) + rate * org.count * dt;
      }
      phDelta += mods.phBuffer * dt;
    }

    // Softly relax pH toward baseline so extreme swings stay recoverable
    zoneState.ph = Math.max(3.5, Math.min(8.5, (zoneState.ph ?? basePh) + phDelta + (basePh - (zoneState.ph ?? basePh)) * 0.02 * dt));
    zoneState.o2 = Math.max(0, Math.min(25, zonePool.oxygen ?? (zDef ? zDef.abioticBaseline.o2 : 10)));
    return { lightPct, phDelta };
  }
};