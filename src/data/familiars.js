export const familiarTypes = [
  { img: '/familiar-1.png', name: 'Sol', edition: 'Spotted Mint — v01' },
  { img: '/familiar-2.png', name: 'Indigo', edition: 'Frost Blue — v01' },
  { img: '/familiar-3.png', name: 'Otto', edition: 'Scholar Blue — v02' },
  { img: '/familiar-4.png', name: 'Ember', edition: 'Clay Spine — v02' },
]

// Scatter several Familiars across the canvas at pseudo-random positions/sizes.
const positions = [
  { x: 8, y: 18, s: 1.0, r: -4 },
  { x: 30, y: 8, s: 0.8, r: 6 },
  { x: 52, y: 22, s: 1.15, r: -2 },
  { x: 74, y: 10, s: 0.9, r: 5 },
  { x: 16, y: 52, s: 1.05, r: 3 },
  { x: 40, y: 46, s: 0.75, r: -6 },
  { x: 62, y: 56, s: 1.0, r: 2 },
  { x: 84, y: 44, s: 0.85, r: -3 },
  { x: 24, y: 80, s: 0.95, r: 4 },
  { x: 48, y: 78, s: 1.1, r: -5 },
  { x: 70, y: 84, s: 0.8, r: 3 },
  { x: 90, y: 74, s: 1.0, r: -2 },
]

export const familiars = positions.map((pos, i) => ({
  id: i + 1,
  ...familiarTypes[i % familiarTypes.length],
  ...pos,
}))
