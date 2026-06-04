export const familiarTypes = [
  {
    img: '/familiar-1.png',
    name: 'Sol Mint',
    collection: 'Spotted Series',
    spec: 'Familiar ø 28 · v01',
    detail:
      'A sherpa-fleece companion in spotted mint. Sol reads the room — softening its glow when you settle, perking up when you do.',
  },
  {
    img: '/familiar-2.png',
    name: 'Indigo Frost',
    collection: 'Frost Series',
    spec: 'Familiar ø 26 · v01',
    detail:
      'Deep frost-blue coat with a pale underbelly. Indigo keeps quiet company, leaning into your routines a little more each day.',
  },
  {
    img: '/familiar-3.png',
    name: 'Otto Scholar',
    collection: 'Scholar Series',
    spec: 'Familiar ø 27 · v02',
    detail:
      'Spectacled and scarfed. Otto is the thoughtful one — gentle nudges, slow blinks, and a head tilt when you smile.',
  },
  {
    img: '/familiar-4.png',
    name: 'Ember Clay',
    collection: 'Clay Series',
    spec: 'Familiar ø 25 · v02',
    detail:
      'Warm clay coat with a soft spine. Ember runs warm to the touch and wiggles when it senses you are excited.',
  },
]

// Scatter Familiars across the canvas at pseudo-random positions/sizes.
const positions = [
  { x: 30, y: 30, s: 1.5, r: -4 },
  { x: 42, y: 24, s: 1.1, r: 6 },
  { x: 52, y: 34, s: 1.8, r: -2 },
  { x: 63, y: 26, s: 1.25, r: 5 },
  { x: 70, y: 36, s: 1.5, r: -3 },
  { x: 33, y: 44, s: 1.6, r: 3 },
  { x: 45, y: 42, s: 1.0, r: -6 },
  { x: 56, y: 48, s: 1.45, r: 2 },
  { x: 67, y: 46, s: 1.2, r: -3 },
  { x: 31, y: 58, s: 1.35, r: 4 },
  { x: 43, y: 60, s: 1.7, r: -5 },
  { x: 54, y: 56, s: 1.05, r: 3 },
  { x: 65, y: 62, s: 1.5, r: -2 },
  { x: 72, y: 54, s: 1.25, r: 5 },
]

export const familiars = positions.map((pos, i) => ({
  id: i + 1,
  ...familiarTypes[i % familiarTypes.length],
  ...pos,
}))
