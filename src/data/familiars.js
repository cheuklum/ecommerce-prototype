export const familiarTypes = [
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
]

// Scatter Familiars across the canvas at pseudo-random positions/sizes.
// Loose, organic columns: staggered vertical offsets + wide size variance,
// so it scatters naturally instead of reading like a grid.
const positions = [
  // column ~7
  { x: 6, y: 10, s: 0.7, r: -5 },
  { x: 9, y: 40, s: 1.25, r: 4 },
  { x: 5, y: 71, s: 0.5, r: -3 },
  { x: 10, y: 90, s: 1.0, r: 6 },
  // column ~21
  { x: 22, y: 23, s: 0.5, r: 7 },
  { x: 19, y: 53, s: 1.35, r: -4 },
  { x: 23, y: 84, s: 0.8, r: 3 },
  // column ~35
  { x: 36, y: 9, s: 1.15, r: -2 },
  { x: 33, y: 38, s: 0.55, r: 5 },
  { x: 37, y: 65, s: 1.3, r: -6 },
  { x: 34, y: 93, s: 0.45, r: 2 },
  // column ~49
  { x: 50, y: 27, s: 0.9, r: 4 },
  { x: 47, y: 57, s: 0.5, r: -5 },
  { x: 51, y: 85, s: 1.2, r: 3 },
  // column ~63
  { x: 64, y: 13, s: 0.6, r: -3 },
  { x: 61, y: 44, s: 1.3, r: 5 },
  { x: 65, y: 75, s: 0.7, r: -4 },
  // column ~77
  { x: 78, y: 25, s: 1.05, r: 4 },
  { x: 75, y: 55, s: 0.5, r: -6 },
  { x: 79, y: 83, s: 1.3, r: 3 },
  // column ~91
  { x: 92, y: 11, s: 0.75, r: -4 },
  { x: 89, y: 41, s: 1.15, r: 5 },
  { x: 93, y: 72, s: 0.55, r: -3 },
]

export const familiars = positions.map((pos, i) => ({
  id: i + 1,
  ...familiarTypes[i % familiarTypes.length],
  ...pos,
}))
