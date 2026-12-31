export interface CosmicEpoch {
  id: string;
  roman: string;
  index: number;
  name: string;
  shortName: string;
  time: string;
  temp: string;
  description: string;
  scrollStart: number;
  scrollEnd: number;
  accentHex: string;
  targetSectionId: string;
}

export const COSMIC_EPOCHS: CosmicEpoch[] = [
  {
    id: 'planck',
    roman: 'I',
    index: 0,
    name: 'Singularity & Planck Epoch',
    shortName: 'Big Bang Origin',
    time: 't = 0 → 10⁻⁴³ s',
    temp: '~10³² K',
    description: 'Primordial energy burst at the origin of spacetime behind the spiral galaxy.',
    scrollStart: 0.0,
    scrollEnd: 0.14,
    accentHex: '#fff0c4',
    targetSectionId: 'hero',
  },
  {
    id: 'inflation',
    roman: 'II',
    index: 1,
    name: 'Cosmic Inflation',
    shortName: 'Inflation',
    time: 't = 10⁻³⁶ → 10⁻³² s',
    temp: '~10²⁷ K',
    description: 'Exponential stretching of spacetime and quantum fluctuation seeds.',
    scrollStart: 0.14,
    scrollEnd: 0.28,
    accentHex: '#f6c36c',
    targetSectionId: 'about',
  },
  {
    id: 'qgp',
    roman: 'III',
    index: 2,
    name: 'Quark–Gluon Plasma',
    shortName: 'QGP Soup',
    time: 't = 10⁻⁶ → 1 s',
    temp: '~10¹³ K',
    description: 'Dense relativistic plasma of free quarks, gluons, and radiation.',
    scrollStart: 0.28,
    scrollEnd: 0.42,
    accentHex: '#f07c5a',
    targetSectionId: 'research',
  },
  {
    id: 'bbn',
    roman: 'IV',
    index: 3,
    name: 'Nucleosynthesis (BBN)',
    shortName: 'BBN',
    time: 't = 3 → 20 min',
    temp: '~10⁹ K',
    description: 'Forging primordial hydrogen, helium, and lithium nuclei.',
    scrollStart: 0.42,
    scrollEnd: 0.56,
    accentHex: '#f0b868',
    targetSectionId: 'publications',
  },
  {
    id: 'cmb',
    roman: 'V',
    index: 4,
    name: 'Recombination & CMB',
    shortName: 'CMB Shell',
    time: 't = 380,000 yr',
    temp: '~3,000 K',
    description: 'Atoms form and the Universe becomes transparent, releasing the CMB.',
    scrollStart: 0.56,
    scrollEnd: 0.72,
    accentHex: '#5db9e8',
    targetSectionId: 'journey',
  },
  {
    id: 'web',
    roman: 'VI',
    index: 5,
    name: 'First Stars & Cosmic Web',
    shortName: 'Cosmic Web',
    time: 't = 400 Myr → 1 Gyr',
    temp: '~20–60 K',
    description: 'Dark-matter filaments ignite with the first luminous stars and protogalaxies.',
    scrollStart: 0.72,
    scrollEnd: 0.86,
    accentHex: '#7cbcff',
    targetSectionId: 'global',
  },
  {
    id: 'present',
    roman: 'VII',
    index: 6,
    name: 'Dark Energy Era',
    shortName: 'Present Universe',
    time: 't = 13.8 Gyr',
    temp: '2.725 K',
    description: 'Mature spiral galaxies accelerating under dark energy today.',
    scrollStart: 0.86,
    scrollEnd: 1.01,
    accentHex: '#f5d08a',
    targetSectionId: 'contact',
  },
];

export function getEpochAtProgress(progress: number): CosmicEpoch {
  const p = Math.min(1, Math.max(0, progress));
  return (
    COSMIC_EPOCHS.find((e) => p >= e.scrollStart && p < e.scrollEnd) ??
    COSMIC_EPOCHS[COSMIC_EPOCHS.length - 1]
  );
}
