/**
 * MICRO-COSM: Bacterial World — Plasmid & Trait Catalog (genes.js)
 * Modifiers include both ecological benefits and metabolic/fitness trade-offs.
 */
const GENE_CATALOG = Object.freeze({
  acid_tolerance: {
    id: 'acid_tolerance',
    name: 'Acid Tolerance',
    burden: 0.08,
    acidResist: 0.45,
    phBuffer: 0.003,
    phageEvasion: 0.0,
    heatBonusC: 0,
    bonusRates: {}
  },
  eps_biofilm: {
    id: 'eps_biofilm',
    name: 'EPS Biofilm',
    burden: 0.14,
    acidResist: 0.30,
    toxinShield: 0.50,
    phageEvasion: 0.35,
    heatBonusC: 4,
    bonusRates: {}
  },
  heat_shield: {
    id: 'heat_shield',
    name: 'Heat Shield',
    burden: 0.10,
    acidResist: 0.05,
    toxinShield: 0.15,
    phageEvasion: 0.0,
    heatBonusC: 28,
    bonusRates: {}
  },
  n2_fixation: {
    id: 'n2_fixation',
    name: 'N2 Fixation',
    burden: 0.16,
    acidResist: 0.0,
    toxinShield: 0.0,
    phageEvasion: 0.0,
    heatBonusC: 0,
    bonusRates: { nitrogen: 0.06 }
  },
  surface_mimicry: {
    id: 'surface_mimicry',
    name: 'Surface Mimicry',
    burden: 0.12,
    acidResist: 0.0,
    toxinShield: 0.10,
    phageEvasion: 0.60,
    heatBonusC: 0,
    bonusRates: {}
  },
  siderophores: {
    id: 'siderophores',
    name: 'Siderophores',
    burden: 0.09,
    acidResist: 0.0,
    toxinShield: 0.25,
    phageEvasion: 0.05,
    heatBonusC: 0,
    bonusRates: { atp: 0.04 }
  }
});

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