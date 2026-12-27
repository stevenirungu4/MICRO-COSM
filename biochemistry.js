/**
 * MICRO-COSM: Bacterial World — Biochemistry & Reaction Guide (biochemistry.js)
 * -----------------------------------------------------------------------------
 * Research-grounded stoichiometry & Michaelis-Menten uptake kinetics for core
 * microbial pathways. Easily extensible as new biomes (Amazon, Urban, Trench)
 * are added.
 */

const BIOCHEMISTRY = {
  /**
   * Michaelis-Menten substrate saturation curve: v = Vmax * [S] / (Km + [S])
   */
  michaelisMenten(substrate, vmax = 1.0, km = 8.0) {
    const s = Math.max(0, substrate || 0);
    return (vmax * s) / (km + s);
  },

  /**
   * Core biochemical reaction catalog (simplified stoichiometry scaled per tick)
   */
  reactions: {
    oxygenic_photosynthesis: {
      name: 'Oxygenic Photosynthesis',
      equation: '6 CO₂ + 6 H₂O + Light → C₆H₁₂O₆ + 6 O₂',
      requiresLight: true,
      inputs:  { co2: 0.12 },
      outputs: { glucose: 0.55, oxygen: 0.50, biomass: 0.20 },
      deltaPh: +0.002
    },
    aerobic_respiration: {
      name: 'Aerobic Respiration',
      equation: 'C₆H₁₂O₆ + 6 O₂ → 6 CO₂ + 6 H₂O + ATP',
      requiresLight: false,
      inputs:  { glucose: 0.20, oxygen: 0.20 },
      outputs: { atp: 0.38, biomass: 0.22, co2: 0.18, waste: 0.12 },
      deltaPh: -0.001
    },
    nitrogen_fixation: {
      name: 'Biological N₂ Fixation',
      equation: 'N₂ + 8 H⁺ + 8 e⁻ + 16 ATP → 2 NH₃ + H₂',
      requiresLight: false,
      inputs:  { glucose: 0.25 },
      outputs: { nitrogen: 0.55, atp: 0.15 },
      deltaPh: +0.001
    },
    butyric_fermentation: {
      name: 'Butyric Acid Fermentation',
      equation: 'C₆H₁₂O₆ → Butyrate + 2 CO₂ + 2 H₂ + ATP',
      requiresLight: false,
      inputs:  { glucose: 0.30 },
      outputs: { atp: 0.30, waste: 0.35, co2: 0.20 },
      deltaPh: -0.008
    },
    methanogenesis: {
      name: 'Hydrogenotrophic / Acetoclastic Methanogenesis',
      equation: 'Organic Acids / Waste → CH₄ + CO₂ + ATP',
      requiresLight: false,
      inputs:  { waste: 0.35 },
      outputs: { atp: 0.35, biomass: 0.15, ch4: 0.25 },
      deltaPh: +0.006
    },
    citric_acid_dissolution: {
      name: 'Citric Acid Mineral Dissolution',
      equation: 'Biomass + O₂ → Glucose + Citric Acid (H⁺)',
      requiresLight: false,
      inputs:  { biomass: 0.15 },
      outputs: { glucose: 0.30, waste: 0.25 },
      deltaPh: -0.006
    },
    sulfate_reduction: {
      name: 'Dissimilatory Sulfate Reduction (Urban / Vent Ready)',
      equation: 'SO₄²⁻ + Organics → H₂S + CO₂ + ATP',
      requiresLight: false,
      inputs:  { waste: 0.20 },
      outputs: { atp: 0.25, h2s: 0.30 },
      deltaPh: -0.004
    }
  }
};