/**
 * MICRO-COSM: Bacterial World — Biome & Zone Baseline Data (Read-Only Control)
 */
const BIOME_BASELINES = Object.freeze({
  congo_basin: {
    id: 'congo_basin',
    name: 'Congo Basin & Albertine Rift',
    status: 'active',
    zones: {
      canopy: {
        id: 'canopy',
        name: 'Canopy',
        short: 'Canopy',
        mapPos: { x: 180, y: 65 },
        desc: 'Sunlit upper foliage rich in photosynthetic sugars and atmospheric O2.',
        abioticBaseline: { tempC: 27, ph: 6.4, o2: 21.0, moisture: 75, light: 95, fungalDom: 15, carryingCap: 45 },
        startingResources: { biomass: 25, glucose: 40, nitrogen: 12, oxygen: 42, atp: 15, waste: 4 }
      },
      spire: {
        id: 'spire',
        name: 'Fungal Spire',
        short: 'Spire',
        mapPos: { x: 325, y: 120 },
        desc: 'Towering fruiting-body hub acting as a major mycelial trade nexus.',
        abioticBaseline: { tempC: 24, ph: 5.5, o2: 18.0, moisture: 88, light: 35, fungalDom: 75, carryingCap: 55 },
        startingResources: { biomass: 25, glucose: 20, nitrogen: 12, oxygen: 36, atp: 15, waste: 4 }
      },
      rhizosphere: {
        id: 'rhizosphere',
        name: 'Rhizosphere',
        short: 'Rhizo',
        mapPos: { x: 175, y: 175 },
        desc: 'Root-fungal interface where mycorrhizal highways exchange N and GLU.',
        abioticBaseline: { tempC: 23, ph: 6.1, o2: 15.0, moisture: 82, light: 10, fungalDom: 65, carryingCap: 65 },
        startingResources: { biomass: 25, glucose: 20, nitrogen: 25, oxygen: 30, atp: 15, waste: 4 }
      },
      humus: {
        id: 'humus',
        name: 'Humus Floor',
        short: 'Humus',
        mapPos: { x: 75, y: 245 },
        desc: 'Nutrient-dense leaf litter engineered by saprotrophs and Bacillus biofilms.',
        abioticBaseline: { tempC: 24, ph: 5.8, o2: 12.0, moisture: 90, light: 5, fungalDom: 45, carryingCap: 60 },
        startingResources: { biomass: 25, glucose: 20, nitrogen: 12, oxygen: 24, atp: 15, waste: 4 }
      },
      swamp: {
        id: 'swamp',
        name: 'Anoxic Swamp',
        short: 'Swamp',
        mapPos: { x: 245, y: 280 },
        desc: 'Waterlogged peat mire ruled by fermenting anaerobes and methanogens.',
        abioticBaseline: { tempC: 25, ph: 4.9, o2: 3.0, moisture: 100, light: 15, fungalDom: 20, carryingCap: 55 },
        startingResources: { biomass: 25, glucose: 20, nitrogen: 12, oxygen: 6, atp: 15, waste: 12 }
      },
      hydro_vent: {
        id: 'hydro_vent',
        name: 'Albertine Rift Vent',
        short: 'Rift Vent',
        mapPos: { x: 370, y: 255 },
        desc: 'Geothermal hot spring along the Congo eastern rift hosting thermophiles.',
        abioticBaseline: { tempC: 72, ph: 6.8, o2: 5.0, moisture: 100, light: 0, fungalDom: 10, carryingCap: 40 },
        startingResources: { biomass: 25, glucose: 20, nitrogen: 12, oxygen: 10, atp: 15, waste: 4 }
      }
    },
    highways: [
      { id: 'canopy_rhizo', a: 'canopy', b: 'rhizosphere', defaultBw: 0.6 },
      { id: 'canopy_spire', a: 'canopy', b: 'spire', defaultBw: 0.4 },
      { id: 'spire_rhizo', a: 'spire', b: 'rhizosphere', defaultBw: 0.8 },
      { id: 'rhizo_humus', a: 'rhizosphere', b: 'humus', defaultBw: 0.7 },
      { id: 'rhizo_swamp', a: 'rhizosphere', b: 'swamp', defaultBw: 0.5 },
      { id: 'humus_swamp', a: 'humus', b: 'swamp', defaultBw: 0.4 },
      { id: 'spire_vent', a: 'spire', b: 'hydro_vent', defaultBw: 0.3 },
      { id: 'swamp_vent', a: 'swamp', b: 'hydro_vent', defaultBw: 0.35 }
    ]
  }
});

function getBiomeBaseline(biomeId = 'congo_basin') {
  return BIOME_BASELINES[biomeId] || BIOME_BASELINES.congo_basin;
}

function cloneZonePools(biomeId = 'congo_basin') {
  const biome = getBiomeBaseline(biomeId);
  const pools = {};
  for (const [zoneId, zone] of Object.entries(biome.zones)) {
    pools[zoneId] = {
      ...zone.startingResources,
      co2: 0.2,
      ch4: 0.01,
      h2s: 0.01
    };
  }
  return pools;
}