/**
 * MICRO-COSM: Bacterial World — Plasmid & Trait Catalog (genes.js)
 */
const BEHAVIOR_ARCHETYPES = Object.freeze({
  'Producer':         { color: '#34d399', badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40' },
  'Alchemist':        { color: '#38bdf8', badge: 'bg-sky-500/15 text-sky-300 border-sky-500/40' },
  'Biofilm Defender': { color: '#fbbf24', badge: 'bg-amber-500/15 text-amber-300 border-amber-500/40' },
  'Acidifier':        { color: '#fb7185', badge: 'bg-rose-500/15 text-rose-300 border-rose-500/40' },
  'Lytic Hunter':     { color: '#c084fc', badge: 'bg-purple-500/15 text-purple-300 border-purple-500/40' },
  'Grazer':           { color: '#2dd4bf', badge: 'bg-teal-500/15 text-teal-300 border-teal-500/40' }
});

const GENE_CATALOG = Object.freeze({
  acid_tolerance:  { id: 'acid_tolerance',  name: 'Acid Tolerance',  burden: 0.08, acidResist: 0.45, biofilmShield: 0.10, toxinShield: 0.10, phageEvasion: 0.00, heatBonusC: 0,  phBuffer: 0.003, bonusRates: {} },
  eps_biofilm:     { id: 'eps_biofilm',     name: 'EPS Biofilm',     burden: 0.14, acidResist: 0.30, biofilmShield: 0.55, toxinShield: 0.35, phageEvasion: 0.35, heatBonusC: 4,  phBuffer: 0.001, bonusRates: {} },
  heat_shield:     { id: 'heat_shield',     name: 'Heat Shield',     burden: 0.10, acidResist: 0.05, biofilmShield: 0.10, toxinShield: 0.15, phageEvasion: 0.00, heatBonusC: 28, phBuffer: 0.000, bonusRates: {} },
  n2_fixation:     { id: 'n2_fixation',     name: 'N2 Fixation',     burden: 0.16, acidResist: 0.00, biofilmShield: 0.00, toxinShield: 0.00, phageEvasion: 0.00, heatBonusC: 0,  phBuffer: 0.000, bonusRates: { nitrogen: 0.06 } },
  surface_mimicry: { id: 'surface_mimicry', name: 'Surface Mimicry', burden: 0.12, acidResist: 0.00, biofilmShield: 0.05, toxinShield: 0.10, phageEvasion: 0.60, heatBonusC: 0,  phBuffer: 0.000, bonusRates: {} },
  siderophores:    { id: 'siderophores',    name: 'Siderophores',    burden: 0.09, acidResist: 0.00, biofilmShield: 0.10, toxinShield: 0.40, phageEvasion: 0.05, heatBonusC: 0,  phBuffer: 0.000, bonusRates: { atp: 0.04 } }
});

const GENE_LIBRARY = Object.freeze(
  Object.fromEntries(Object.values(GENE_CATALOG).map(g => [g.name, g]))
);

const GENES = {
  normalizeId(traitName = '') {
    const key = String(traitName).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
    if (GENE_CATALOG[key]) return key;
    if (key.includes('acid')) return 'acid_tolerance';
    if (key.includes('eps') || key.includes('biofilm') || key.includes('slime')) return 'eps_biofilm';
    if (key.includes('heat') || key.includes('taq') || key.includes('silica')) return 'heat_shield';
    if (key.includes('n2') || key.includes('nitrogen')) return 'n2_fixation';
    if (key.includes('mimic') || key.includes('disguise')) return 'surface_mimicry';
    if (key.includes('sidero') || key.includes('efflux')) return 'siderophores';
    return null;
  },

  computeModifiers(traits = []) {
    const mods = {
      burden: 0,
      acidResist: 0,
      biofilmShield: 0,
      toxinShield: 0,
      phageEvasion: 0,
      heatBonusC: 0,
      phBuffer: 0,
      bonusRates: {}
    };
    for (const raw of traits || []) {
      const id = this.normalizeId(raw);
      const gene = id ? GENE_CATALOG[id] : null;
      if (!gene) continue;
      mods.burden += gene.burden || 0;
      mods.acidResist = Math.min(0.85, mods.acidResist + (gene.acidResist || 0));
      mods.biofilmShield = Math.min(0.85, mods.biofilmShield + (gene.biofilmShield || 0));
      mods.toxinShield = Math.min(0.85, mods.toxinShield + (gene.toxinShield || 0));
      mods.phageEvasion = Math.min(0.85, mods.phageEvasion + (gene.phageEvasion || 0));
      mods.heatBonusC += gene.heatBonusC || 0;
      mods.phBuffer += gene.phBuffer || 0;
      for (const [res, rate] of Object.entries(gene.bonusRates || {})) {
        mods.bonusRates[res] = (mods.bonusRates[res] || 0) + rate;
      }
    }
    mods.burden = Math.min(0.65, mods.burden);
    return mods;
  }
};

function computeTraitProfile(innateTraits = [], extraTraits = []) {
  const mods = GENES.computeModifiers([...innateTraits, ...extraTraits]);
  return {
    fitnessCost: mods.burden,
    acidResist: mods.acidResist,
    toxinEfflux: mods.toxinShield,
    biofilmShield: mods.biofilmShield,
    phageEvade: mods.phageEvasion,
    heatOptBonus: mods.heatBonusC,
    phBuffer: mods.phBuffer,
    bonusRates: mods.bonusRates
  };
}