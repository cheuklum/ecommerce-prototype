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
// Spread on a jittered 4-column grid so Familiars never overlap.
const positions = [
  { x: 16, y: 14, s: 1.2, r: -4 },
  { x: 40, y: 12, s: 0.95, r: 6 },
  { x: 62, y: 16, s: 1.3, r: -2 },
  { x: 84, y: 13, s: 1.0, r: 5 },

  { x: 14, y: 38, s: 1.0, r: 3 },
  { x: 38, y: 40, s: 1.25, r: -6 },
  { x: 61, y: 37, s: 0.95, r: 2 },
  { x: 85, y: 39, s: 1.2, r: -3 },

  { x: 17, y: 62, s: 1.3, r: 4 },
  { x: 39, y: 64, s: 1.0, r: -5 },
  { x: 62, y: 61, s: 1.25, r: 3 },
  { x: 84, y: 63, s: 0.95, r: -2 },

  { x: 28, y: 85, s: 1.1, r: 5 },
  { x: 72, y: 86, s: 1.15, r: -4 },
]

export const familiars = positions.map((pos, i) => ({
  id: i + 1,
  ...familiarTypes[i % familiarTypes.length],
  ...pos,
}))
