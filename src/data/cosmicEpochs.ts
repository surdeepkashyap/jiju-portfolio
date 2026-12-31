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
    scrollEnd: 0.125,
    accentHex: '#fff0c4',
    targetSectionId: 'hero',
  },
  {
    id: 'plasma',
    roman: 'II',
    index: 1,
    name: 'Inflation & Plasma',
    shortName: 'Inflation',
    time: 't = 10⁻³² → 380 kyr',
    temp: '~10¹³ → 3,000 K',
    description: 'Spacetime stretches as primordial plasma cools into the CMB afterglow.',
    scrollStart: 0.125,
    scrollEnd: 0.25,
    accentHex: '#f08256',
    targetSectionId: 'about',
  },
  {
    id: 'atoms',
    roman: 'III',
    index: 2,
    name: 'Atoms Spiral & Fuse',
    shortName: 'Atomic Fusion',
    time: 't = 380 kyr → 100 Myr',
    temp: '~3,000 → 60 K',
    description: 'Two quantum atoms orbit, spiral closer, and fuse together.',
    scrollStart: 0.25,
    scrollEnd: 0.375,
    accentHex: '#7fd4ff',
    targetSectionId: 'research',
  },
  {
    id: 'dust',
    roman: 'IV',
    index: 3,
    name: 'Planetary Dust Ring',
    shortName: 'Dust Ring',
    time: 't = 100 → 250 Myr',
    temp: '~80 K',
    description: 'After atomic fusion, a swirling proto-planetary dust ring fills the void.',
    scrollStart: 0.375,
    scrollEnd: 0.5,
    accentHex: '#f0b868',
    targetSectionId: 'interlude-fusion',
  },
  {
    id: 'sun',
    roman: 'V',
    index: 4,
    name: 'A Sun Is Born',
    shortName: 'Sun Born',
    time: 't = 250 → 500 Myr',
    temp: '~5,800 K core',
    description: 'Gravity compresses the central dust until a radiant golden Sun ignites.',
    scrollStart: 0.5,
    scrollEnd: 0.625,
    accentHex: '#ffcb66',
    targetSectionId: 'journey',
  },
  {
    id: 'planets',
    roman: 'VI',
    index: 5,
    name: 'Planets & Moons Form',
    shortName: 'Planets & Moons',
    time: 't = 500 Myr → 4.5 Gyr',
    temp: '~290 K',
    description: 'Rocky worlds, a blue ocean planet, ringed giants, and moons coalesce around the Sun.',
    scrollStart: 0.625,
    scrollEnd: 0.75,
    accentHex: '#8bc8ff',
    targetSectionId: 'global',
  },
  {
    id: 'binary',
    roman: 'VII',
    index: 6,
    name: 'Another Sun Ignites',
    shortName: 'Twin Suns',
    time: 't = 4.5 → 8 Gyr',
    temp: '~7,400 K blue star',
    description: 'A second luminous blue-white companion sun ignites beside the solar system.',
    scrollStart: 0.75,
    scrollEnd: 0.875,
    accentHex: '#99d4ff',
    targetSectionId: 'interlude-suns',
  },
  {
    id: 'galaxy',
    roman: 'VIII',
    index: 7,
    name: 'Many Suns Form a Galaxy',
    shortName: 'Galaxy Born',
    time: 't = 8 → 13.8 Gyr',
    temp: '2.725 K',
    description: 'Countless suns gather around the pair, swirling seamlessly into a spiral galaxy.',
    scrollStart: 0.875,
    scrollEnd: 1.01,
    accentHex: '#f7cc6f',
    targetSectionId: 'interlude-finale',
  },
];

export function getEpochAtProgress(progress: number): CosmicEpoch {
  const p = Math.min(1, Math.max(0, progress));
  return (
    COSMIC_EPOCHS.find((e) => p >= e.scrollStart && p < e.scrollEnd) ??
    COSMIC_EPOCHS[COSMIC_EPOCHS.length - 1]
  );
}
