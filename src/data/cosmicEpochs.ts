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
    time: 't = 10⁻³² → 380 kyr',
    temp: '~10¹³ → 3,000 K',
    description: 'Spacetime stretches as primordial plasma cools into the CMB afterglow.',
    scrollStart: 0.14,
    scrollEnd: 0.27,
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
    description: 'Hydrogen atoms orbit, spiral together, and fuse to spark newborn light.',
    scrollStart: 0.27,
    scrollEnd: 0.42,
    accentHex: '#7fd4ff',
    targetSectionId: 'interlude-atoms',
  },
  {
    id: 'stars',
    roman: 'IV',
    index: 3,
    name: 'First Stars Ignite',
    shortName: 'First Stars',
    time: 't = 100 → 400 Myr',
    temp: '~60 K',
    description: 'Fusion ignites a newborn Sun as thousands of stars sparkle into existence.',
    scrollStart: 0.42,
    scrollEnd: 0.56,
    accentHex: '#9ed2ff',
    targetSectionId: 'interlude-fusion',
  },
  {
    id: 'disk',
    roman: 'V',
    index: 4,
    name: 'Cosmic Web & Dust Disk',
    shortName: 'Dust Disk',
    time: 't = 400 Myr → 2 Gyr',
    temp: '~20 K',
    description: 'Dark-matter filaments weave together while proto-planetary dust circles the Sun.',
    scrollStart: 0.56,
    scrollEnd: 0.70,
    accentHex: '#7cbcff',
    targetSectionId: 'journey',
  },
  {
    id: 'galaxy',
    roman: 'VI',
    index: 5,
    name: 'Galaxy & Worlds Form',
    shortName: 'Galaxy & Planets',
    time: 't = 2 → 9 Gyr',
    temp: '~4 K',
    description: 'A spiral galaxy condenses while dust knots coalesce into orbiting planets.',
    scrollStart: 0.70,
    scrollEnd: 0.85,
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
    description: 'Mature galaxies, a living Sun, and fully formed worlds in motion.',
    scrollStart: 0.85,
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
