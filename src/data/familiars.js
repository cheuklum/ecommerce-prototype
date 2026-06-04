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
  { x: 6, y: 16, s: 1.0, r: -4 },
  { x: 28, y: 6, s: 0.7, r: 6 },
  { x: 50, y: 20, s: 1.25, r: -2 },
  { x: 72, y: 8, s: 0.85, r: 5 },
  { x: 90, y: 24, s: 1.0, r: -3 },
  { x: 14, y: 48, s: 1.1, r: 3 },
  { x: 38, y: 44, s: 0.6, r: -6 },
  { x: 60, y: 52, s: 0.95, r: 2 },
  { x: 82, y: 46, s: 0.8, r: -3 },
  { x: 8, y: 78, s: 0.9, r: 4 },
  { x: 30, y: 82, s: 1.15, r: -5 },
  { x: 52, y: 76, s: 0.7, r: 3 },
  { x: 74, y: 84, s: 1.0, r: -2 },
  { x: 94, y: 72, s: 0.85, r: 5 },
]

export const familiars = positions.map((pos, i) => ({
  id: i + 1,
  ...familiarTypes[i % familiarTypes.length],
  ...pos,
}))
