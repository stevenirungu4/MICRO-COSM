/**
 * MICRO-COSM: Bacterial World — Environmental Physics Engine (physics.js)
 * -----------------------------------------------------------------------------
 * Models gas diffusion (Fick's law with soil moisture suppression & ACS gas
 * ratios), Beer-Lambert canopy light attenuation, Q10 tropical soil respiration
 * temperature scaling (Hacopian et al. meta-analysis: tropical Q10 = 2.16),
 * and simple pH buffering physics.
 */

const PHYSICS_ENGINE = {
  // Tropical moist forest soil respiration Q10 (PMC13187268 meta-analysis)
  TROPICAL_Q10: 2.16,
  REF_TEMP_C: 24.0,

  /**
   * Q10 temperature multiplier with thermal denaturation above T_opt.
   * Thermophiles (heatOptC >= 60) peak around 72°C instead of 28°C.
   */
  temperatureFactor(tempC, heatOptC = 27.0) {
    const tOpt = heatOptC;
    if (tempC <= tOpt) {
      return Math.max(0.25, Math.min(2.4, Math.pow(this.TROPICAL_Q10, (tempC - this.REF_TEMP_C) / 10.0) * (heatOptC >= 60 ? 0.45 : 1.0)));
    }
    // Denaturation roll-off above optimum temperature
    const over = tempC - tOpt;
    return Math.max(0.1, Math.exp(-(over * over) / (heatOptC >= 60 ? 450 : 220)));
  },

  /**
   * pH activity factor using a bell-like tolerance curve.
   */
  phFactor(ph, optPh = 6.2, acidResist = 0.0) {
    const effectiveWidth = 1.6 + acidResist * 2.2;
    const diff = Math.abs(ph - optPh);
    if (diff <= 0.35) return 1.0;
    return Math.max(0.15, Math.exp(-Math.pow((diff - 0.35) / effectiveWidth, 2)));
  },

  /**
   * Beer-Lambert light attenuation through overlying canopy biomass.
   */
  computeLightPct(baseLightPct, canopyBiomass) {
    const k = (typeof MAP_LIGHT_DEFAULTS !== 'undefined') ? MAP_LIGHT_DEFAULTS.extinctionK : 0.018;
    const atten = Math.exp(-k * Math.max(0, canopyBiomass - 25));
    return Math.max(0, Math.min(100, baseLightPct * atten));
  },

  /**
   * Fick's-law gas diffusion between connected zones.
   * Higher soil moisture reduces air-filled pore space and slows gas exchange.
   */
  stepGasDiffusion(mapGas, highways, links, dt) {
    const ratios = (typeof MAP_GAS_DEFAULTS !== 'undefined')
      ? MAP_GAS_DEFAULTS.diffusionRatio
      : { o2: 1.0, co2: 0.7961, ch4: 0.8495, h2s: 0.76 };

    for (const h of links) {
      const bw = highways[h.id] || 0;
      if (bw <= 0 || !mapGas[h.a] || !mapGas[h.b]) continue;
      const ga = mapGas[h.a];
      const gb = mapGas[h.b];
      const moisturePenalty = (h.a === 'swamp' || h.b === 'swamp') ? 0.55 : 0.88;
      for (const gasKey of Object.keys(ratios)) {
        const diff = (ga[gasKey] - gb[gasKey]) * ratios[gasKey] * bw * moisturePenalty * 0.06 * dt;
        ga[gasKey] = Math.max(0, ga[gasKey] - diff);
        gb[gasKey] = Math.max(0, gb[gasKey] + diff);
      }
    }
  }
};