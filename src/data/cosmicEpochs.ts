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
    id: 'bang',
    roman: 'I',
    index: 0,
    name: 'The Big Bang',
    shortName: 'Big Bang',
    time: 't = 0 → 10⁻³⁶ s',
    temp: '~10³² K',
    description: 'Singularity detonation — shockwaves and pure energy erupt out of the void.',
    scrollStart: 0.0,
    scrollEnd: 0.14,
    accentHex: '#fff0c4',
    targetSectionId: 'hero',
  },
  {
    id: 'plasma',
    roman: 'II',
    index: 1,
    name: 'Inflation & Plasma',
    shortName: 'Inflation',
    time: 't = 10⁻³² → 1 s',
    temp: '~10¹³ K',
    description: 'Spacetime stretches exponentially while hot quark–gluon plasma cools.',
    scrollStart: 0.14,
    scrollEnd: 0.28,
    accentHex: '#f08256',
    targetSectionId: 'about',
  },
  {
    id: 'cmb',
    roman: 'III',
    index: 2,
    name: 'Cooling & CMB',
    shortName: 'CMB Glow',
    time: 't = 380,000 yr',
    temp: '~3,000 K',
    description: 'The fiery fog clears and releases the Cosmic Microwave Background.',
    scrollStart: 0.28,
    scrollEnd: 0.43,
    accentHex: '#5db9e8',
    targetSectionId: 'research',
  },
  {
    id: 'stars',
    roman: 'IV',
    index: 3,
    name: 'First Stars Ignite',
    shortName: 'First Stars',
    time: 't = 100 → 400 Myr',
    temp: '~60 K',
    description: 'Out of the dark void, thousands of newborn stars spark into light.',
    scrollStart: 0.43,
    scrollEnd: 0.58,
    accentHex: '#9ed2ff',
    targetSectionId: 'publications',
  },
  {
    id: 'web',
    roman: 'V',
    index: 4,
    name: 'Cosmic Web Forms',
    shortName: 'Cosmic Web',
    time: 't = 500 Myr → 2 Gyr',
    temp: '~20 K',
    description: 'Gravity weaves stars into glowing dark-matter filaments and protogalaxies.',
    scrollStart: 0.58,
    scrollEnd: 0.72,
    accentHex: '#7cbcff',
    targetSectionId: 'journey',
  },
  {
    id: 'galaxy',
    roman: 'VI',
    index: 5,
    name: 'Spiral Galaxy Born',
    shortName: 'Galaxy',
    time: 't = 2 → 9 Gyr',
    temp: '~4 K',
    description: 'Billions of stars settle into a grand-design logarithmic spiral galaxy.',
    scrollStart: 0.72,
    scrollEnd: 0.86,
    accentHex: '#d9b5ff',
    targetSectionId: 'global',
  },
  {
    id: 'suns',
    roman: 'VII',
    index: 6,
    name: 'Suns & Solar Systems',
    shortName: 'Suns & Worlds',
    time: 't = 9 → 13.8 Gyr',
    temp: '2.725 K',
    description: 'Luminous suns ignite with orbiting worlds in an accelerating cosmos.',
    scrollStart: 0.86,
    scrollEnd: 1.01,
    accentHex: '#f7cc6f',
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
