/**
 * Cosmic Epochs Metadata
 * Total video duration: 90 seconds at 1.0x speed.
 * Each epoch maps a simulation time window to real cosmological eras,
 * temperatures, observable scales, and narration.
 */

export const TOTAL_DURATION = 90; // seconds

export const EPOCHS = [
  {
    id: 'singularity',
    index: 1,
    start: 0,
    end: 6,
    title: 'The Singularity',
    shortTitle: 'Singularity',
    description:
      'All matter, energy, space, and time compressed into a single infinitely dense point.',
    cosmicAge: 't = 0 s',
    temperature: '10³² K',
    scale: '10⁻³⁵ m',
  },
  {
    id: 'inflation',
    index: 2,
    start: 6,
    end: 16,
    title: 'Cosmic Inflation & Plasma',
    shortTitle: 'Inflation',
    description:
      'Space-time expands faster than light in a fraction of a second, unleashing a searing quark-gluon plasma.',
    cosmicAge: '10⁻³⁶ s → 1 s',
    temperature: '10²⁷ → 10¹⁰ K',
    scale: '10⁻²⁶ m → 1 ly',
  },
  {
    id: 'cmb',
    index: 3,
    start: 16,
    end: 26,
    title: 'Recombination & First Light',
    shortTitle: 'First Light (CMB)',
    description:
      'Electrons bind to nuclei, freeing photons to travel across the cosmos as the Cosmic Microwave Background.',
    cosmicAge: '380,000 yrs',
    temperature: '3,000 K',
    scale: '42 Mly',
  },
  {
    id: 'first-stars',
    index: 4,
    start: 26,
    end: 38,
    title: 'Cosmic Web & First Stars',
    shortTitle: 'First Stars',
    description:
      'Gravity weaves primordial hydrogen into glowing filaments where massive Population III stars ignite.',
    cosmicAge: '200M yrs',
    temperature: '60 K (avg)',
    scale: '300 Mly',
  },
  {
    id: 'milky-way',
    index: 5,
    start: 38,
    end: 52,
    title: 'Birth of the Milky Way',
    shortTitle: 'Milky Way',
    description:
      'Spinning spiral arms coalesce into hundreds of billions of stars; we dive toward the Orion Spur.',
    cosmicAge: '1B → 9B yrs',
    temperature: '2.7 K (CMB)',
    scale: '100,000 ly',
  },
  {
    id: 'solar-nebula',
    index: 6,
    start: 52,
    end: 64,
    title: 'Solar Nebula & Accretion Disk',
    shortTitle: 'Solar Nebula',
    description:
      'A collapsing molecular cloud flattens into a swirling protoplanetary disk as the protosun ignites.',
    cosmicAge: '9.2B yrs (4.6 Gya)',
    temperature: '1,800 K (core)',
    scale: '100 AU',
  },
  {
    id: 'solar-system',
    index: 7,
    start: 64,
    end: 78,
    title: 'Our Solar System',
    shortTitle: 'Solar System',
    description:
      'Eight planets settle into stable orbits around the Sun. We approach the third rocky world.',
    cosmicAge: '13.7B yrs',
    temperature: '5,778 K (Sun)',
    scale: '30 AU',
  },
  {
    id: 'earth',
    index: 8,
    start: 78,
    end: 90,
    title: 'Planet Earth — The Pale Blue Dot',
    shortTitle: 'Earth',
    description:
      'Liquid oceans, a protective atmosphere, and the Moon orbiting in harmony—our home in the cosmos.',
    cosmicAge: '13.8B yrs (Now)',
    temperature: '288 K (15 °C)',
    scale: '12,742 km',
  },
];

export function getEpochAtTime(timeSec) {
  for (let i = EPOCHS.length - 1; i >= 0; i--) {
    if (timeSec >= EPOCHS[i].start) {
      return EPOCHS[i];
    }
  }
  return EPOCHS[0];
}
