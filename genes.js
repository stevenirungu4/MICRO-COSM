/**
 * MICRO-COSM: Bacterial World — Genes, Trait Weights & Behavior Archetypes (genes.js)
 * -----------------------------------------------------------------------------
 * Replaces boolean trait strings with weighted, quantitative gene entries.
 * Fitness costs reflect peer-reviewed plasmid metabolic burden studies
 * (PMC11687550: SOS response + transcriptional overshooting cost).
 * Includes the new 'Surface Mimicry' (capsule disguise) trait inspired by
 * micro-volution-main.
 */

const GENE_LIBRARY = {
  'Oxygenic Photosyn': {
    id: 'Oxygenic Photosyn',
    category: 'Metabolic',
    fitnessCost: 0.08,
    weights: { photoRate: 0.45, o2Gen: 0.35 },
    desc: 'Harvests PAR light into Glucose & O₂ via photosystems I/II.'
  },
  'N2 Fixation': {
    id: 'N2 Fixation',
    category: 'Metabolic',
    fitnessCost: 0.11, // Nitrogenase is famously ATP-expensive
    weights: { nFixRate: 0.50 },
    desc: 'Converts atmospheric N₂ into bioavailable ammonium (high ATP burden).'
  },
  'Nitrogenase': {
    id: 'Nitrogenase',
    category: 'Metabolic',
    fitnessCost: 0.09,
    weights: { nFixRate: 0.35 },
    desc: 'Auxiliary enzyme complex boosting nitrogen fixation efficiency.'
  },
  'Siderophores': {
    id: 'Siderophores',
    category: 'Defense',
    fitnessCost: 0.05,
    weights: { toxinEfflux: 0.25, uptakeBoost: 0.15 },
    desc: 'Chelates scarce iron and boosts uptake under competitive stress.'
  },
  'Efflux Pump': {
    id: 'Efflux Pump',
    category: 'Defense',
    fitnessCost: 0.06,
    weights: { toxinEfflux: 0.40 },
    desc: 'Actively pumps toxic metabolites & antibiotics out of the cell.'
  },
  'EPS Biofilm': {
    id: 'EPS Biofilm',
    category: 'Defense',
    fitnessCost: 0.07,
    weights: { biofilmShield: 0.45, toxinEfflux: 0.20, phageEvade: 0.25 },
    desc: 'Extracellular polysaccharide matrix shielding against acid & phage lysis.'
  },
  'EPS Slime': {
    id: 'EPS Slime',
    category: 'Defense',
    fitnessCost: 0.04,
    weights: { biofilmShield: 0.25 },
    desc: 'Hydrated slime layer retaining moisture and nutrients.'
  },
  'Endospores': {
    id: 'Endospores',
    category: 'Survival',
    fitnessCost: 0.05,
    weights: { acidResist: 0.20, heatOptBonus: 6 },
    desc: 'Dormant armor resisting desiccation, acid spikes, and heat.'
  },
  'Fermentation': {
    id: 'Fermentation',
    category: 'Metabolic',
    fitnessCost: 0.03,
    weights: { methaneYield: 0.20, acidResist: 0.15 },
    desc: 'Generates ATP anaerobically from sugars or organic waste.'
  },
  'Acid Tolerance': {
    id: 'Acid Tolerance',
    category: 'Survival',
    fitnessCost: 0.04,
    weights: { acidResist: 0.45 },
    desc: 'Proton-pumping membranes allowing growth in acidic peat (pH < 5.0).'
  },
  'Acid Buffering': {
    id: 'Acid Buffering',
    category: 'Engineering',
    fitnessCost: 0.05,
    weights: { acidResist: 0.30, phBuffer: 0.015 },
    desc: 'Consumes organic acids to slowly stabilize local soil pH.'
  },
  'Methanogenesis': {
    id: 'Methanogenesis',
    category: 'Metabolic',
    fitnessCost: 0.06,
    weights: { methaneYield: 0.55 },
    desc: 'Converts toxic waste/acids into ATP and rising CH₄ gas.'
  },
  'Heat Shield': {
    id: 'Heat Shield',
    category: 'Survival',
    fitnessCost: 0.07,
    weights: { heatOptBonus: 42 },
    desc: 'Heat-shock chaperones enabling survival near 72°C geothermal vents.'
  },
  'Taq Stability': {
    id: 'Taq Stability',
    category: 'Survival',
    fitnessCost: 0.06,
    weights: { heatOptBonus: 25 },
    desc: 'Thermostable DNA polymerase preventing high-temp denaturation.'
  },
  'Silica Crust': {
    id: 'Silica Crust',
    category: 'Survival',
    fitnessCost: 0.05,
    weights: { heatOptBonus: 18, phageEvade: 0.20 },
    desc: 'Mineralized outer shell deflecting thermal stress and viral docking.'
  },
  'Glomalin': {
    id: 'Glomalin',
    category: 'Engineering',
    fitnessCost: 0.05,
    weights: { biofilmShield: 0.30 },
    desc: 'Sticky glycoprotein stabilizing mycorrhizal soil highways.'
  },
  'Mycelial Cords': {
    id: 'Mycelial Cords',
    category: 'Engineering',
    fitnessCost: 0.04,
    weights: { uptakeBoost: 0.20 },
    desc: 'Long-range hyphal conduits linking distant resource zones.'
  },
  'Citric Acid': {
    id: 'Citric Acid',
    category: 'Offense',
    fitnessCost: 0.04,
    weights: { acidResist: 0.25 },
    desc: 'Organic acid secretion dissolving locked soil minerals.'
  },
  'Lytic Burst': {
    id: 'Lytic Burst',
    category: 'Offense',
    fitnessCost: 0.03,
    weights: { uptakeBoost: 0.30 },
    desc: 'Ruptures host membranes to release viral shunt nutrients.'
  },
  'Phagocytosis': {
    id: 'Phagocytosis',
    category: 'Offense',
    fitnessCost: 0.05,
    weights: { uptakeBoost: 0.25 },
    desc: 'Engulfs bacterial prey directly to recycle nitrogen.'
  },
  'Surface Mimicry': {
    id: 'Surface Mimicry',
    category: 'Stealth',
    fitnessCost: 0.06,
    weights: { phageEvade: 0.65, mimicryEvade: 0.60 },
    desc: 'Capsule disguise mimicking host/benign surfaces to evade T4 Phage & Amoebae.'
  }
};

// Behavior archetype metadata (inspired by micro-volution-main enemy groupings)
const BEHAVIOR_ARCHETYPES = {
  'Producer':         { color: '#34d399', badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' },
  'Biofilm Defender': { color: '#38bdf8', badge: 'bg-sky-500/20 text-sky-300 border-sky-500/40' },
  'Acidifier':        { color: '#fb7185', badge: 'bg-rose-500/20 text-rose-300 border-rose-500/40' },
  'Alchemist':        { color: '#fbbf24', badge: 'bg-amber-500/20 text-amber-300 border-amber-500/40' },
  'Lytic Hunter':     { color: '#c084fc', badge: 'bg-purple-500/20 text-purple-300 border-purple-500/40' },
  'Grazer':           { color: '#fb923c', badge: 'bg-orange-500/20 text-orange-300 border-orange-500/40' }
};

/**
 * Computes combined quantitative trait weights & net plasmid fitness burden.
 */
function computeTraitProfile(innateTraits = [], extraTraits = []) {
  const all = [...new Set([...innateTraits, ...extraTraits])];
  const profile = {
    fitnessCost: 0,
    photoRate: 0, o2Gen: 0, nFixRate: 0,
    toxinEfflux: 0, uptakeBoost: 0, biofilmShield: 0,
    acidResist: 0, phBuffer: 0, methaneYield: 0,
    heatOptBonus: 0, phageEvade: 0, mimicryEvade: 0
  };
  for (const t of all) {
    const g = GENE_LIBRARY[t];
    if (!g) continue;
    // Extra (HGT/engineered) plasmids pay a slightly higher transient SOS burden
    const burdenMult = extraTraits.includes(t) && !innateTraits.includes(t) ? 1.15 : 1.0;
    profile.fitnessCost += (g.fitnessCost || 0) * burdenMult;
    for (const [k, v] of Object.entries(g.weights || {})) {
      profile[k] = (profile[k] || 0) + v;
    }
  }
  return profile;
}