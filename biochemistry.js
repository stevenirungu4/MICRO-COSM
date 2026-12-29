/**
 * MICRO-COSM: Bacterial World — Biochemistry & Reaction Guide (biochemistry.js)
 * Monod/Michaelis-Menten kinetics and stoichiometric reaction evaluators.
 */
const BIOCHEMISTRY = {
  monod(substrate, km = 8.0, vmax = 1.0) {
    const s = Math.max(0, Number(substrate) || 0);
    return (vmax * s) / (km + s);
  },

  michaelisMenten(substrate, vmax = 1.0, km = 8.0) {
    return this.monod(substrate, km, vmax);
  },

  reactions: {
    oxygenic_photosynthesis: {
      name: 'Oxygenic Photosynthesis',
      equation: '6 CO2 + 6 H2O + Light -> C6H12O6 + 6 O2',
      requiresLight: true,
      km: 6.0,
      inputs: { co2: 0.12 },
      outputs: { glucose: 0.55, oxygen: 0.50, biomass: 0.20 },
      deltaPh: +0.002
    },
    aerobic_respiration: {
      name: 'Aerobic Respiration',
      equation: 'C6H12O6 + 6 O2 -> 6 CO2 + 6 H2O + ATP',
      requiresLight: false,
      km: 10.0,
      inputs: { glucose: 0.20, oxygen: 0.20 },
      outputs: { atp: 0.38, biomass: 0.22, co2: 0.18, waste: 0.12 },
      deltaPh: -0.001
    },
    nitrogen_fixation: {
      name: 'Biological N2 Fixation',
      equation: 'N2 + ATP -> 2 NH3',
      requiresLight: false,
      km: 9.0,
      inputs: { glucose: 0.25 },
      outputs: { nitrogen: 0.55, atp: 0.15 },
      deltaPh: +0.001
    },
    butyric_fermentation: {
      name: 'Butyric Acid Fermentation',
      equation: 'C6H12O6 -> Butyrate + CO2 + ATP',
      requiresLight: false,
      km: 8.0,
      inputs: { glucose: 0.30 },
      outputs: { atp: 0.30, waste: 0.35, co2: 0.20 },
      deltaPh: -0.008
    },
    methanogenesis: {
      name: 'Methanogenesis',
      equation: 'Organic Acids / Waste -> CH4 + CO2 + ATP',
      requiresLight: false,
      km: 7.0,
      inputs: { waste: 0.35 },
      outputs: { atp: 0.35, biomass: 0.15, ch4: 0.25 },
      deltaPh: +0.006
    },
    citric_acid_dissolution: {
      name: 'Citric Acid Mineral Dissolution',
      equation: 'Biomass + O2 -> Glucose + Citric Acid',
      requiresLight: false,
      km: 10.0,
      inputs: { biomass: 0.15 },
      outputs: { glucose: 0.30, waste: 0.25 },
      deltaPh: -0.006
    },
    sulfate_reduction: {
      name: 'Dissimilatory Sulfate Reduction',
      equation: 'SO4(2-) + Organics -> H2S + ATP',
      requiresLight: false,
      km: 8.0,
      inputs: { waste: 0.20 },
      outputs: { atp: 0.25, h2s: 0.30 },
      deltaPh: -0.004
    }
  },

  evaluateReaction(reactionKey, pool, lightPct = 0, rateScale = 1) {
    const rxn = this.reactions[reactionKey];
    if (!rxn) return { throttle: 0, deltaPh: 0 };
    if (rxn.requiresLight && lightPct <= 5) return { throttle: 0, deltaPh: 0 };

    let limiting = 1;
    for (const [res, amt] of Object.entries(rxn.inputs || {})) {
      const avail = Math.max(0, pool[res] || 0);
      const need = amt * rateScale;
      if (need <= 0) continue;
      const sat = this.monod(avail, rxn.km || 8, 1);
      const ratio = Math.min(1, avail / need);
      limiting = Math.min(limiting, sat, ratio);
    }

    if (limiting <= 0.0001) return { throttle: 0, deltaPh: 0 };

    for (const [res, amt] of Object.entries(rxn.inputs || {})) {
      pool[res] = Math.max(0, (pool[res] || 0) - amt * rateScale * limiting);
    }
    for (const [res, amt] of Object.entries(rxn.outputs || {})) {
      pool[res] = (pool[res] || 0) + amt * rateScale * limiting;
    }

    return { throttle: limiting, deltaPh: (rxn.deltaPh || 0) * limiting };
  }
};