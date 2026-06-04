import familiar1 from '../assets/familiar-1.png'
import familiar2 from '../assets/familiar-2.png'
import familiar3 from '../assets/familiar-3.png'
import familiar4 from '../assets/familiar-4.png'

export const familiarTypes = [
  {
    img: familiar1,
    name: 'Sol Mint',
    collection: 'Spotted Series',
    spec: 'Familiar ø 28 · v01',
    detail:
      'A sherpa-fleece companion in spotted mint. Sol reads the room — softening its glow when you settle, perking up when you do.',
  },
  {
    img: familiar2,
    name: 'Indigo Frost',
    collection: 'Frost Series',
    spec: 'Familiar ø 26 · v01',
    detail:
      'Deep frost-blue coat with a pale underbelly. Indigo keeps quiet company, leaning into your routines a little more each day.',
  },
  {
    img: familiar3,
    name: 'Otto Scholar',
    collection: 'Scholar Series',
    spec: 'Familiar ø 27 · v02',
    detail:
      'Spectacled and scarfed. Otto is the thoughtful one — gentle nudges, slow blinks, and a head tilt when you smile.',
  },
  {
    img: familiar4,
    name: 'Ember Clay',
    collection: 'Clay Series',
    spec: 'Familiar ø 25 · v02',
    detail:
      'Warm clay coat with a soft spine. Ember runs warm to the touch and wiggles when it senses you are excited.',
  },
]

// Scatter Familiars across the canvas at pseudo-random positions/sizes.
// Loose, organic columns with staggered vertical offsets.
// `t` = familiar image index (balanced across all four).
// `s` = scale, kept within a 0.25 band (1.0–1.2) so sizes feel even.
// `hero: true` marks the creature the camera zooms in on (near center).
const positions = [
  // column ~7
  { x: 6, y: 10, s: 1.05, r: -5, t: 0 },
  { x: 9, y: 40, s: 1.15, r: 4, t: 3 },
  { x: 5, y: 71, s: 1.0, r: -3, t: 1 },
  { x: 10, y: 90, s: 1.1, r: 6, t: 2 },
  // column ~21
  { x: 22, y: 23, s: 1.0, r: 7, t: 2 },
  { x: 19, y: 53, s: 1.2, r: -4, t: 0 },
  { x: 23, y: 84, s: 1.05, r: 3, t: 3 },
  // column ~35
  { x: 36, y: 9, s: 1.15, r: -2, t: 1 },
  { x: 33, y: 38, s: 1.0, r: 5, t: 3 },
  { x: 37, y: 66, s: 1.1, r: -6, t: 0 },
  { x: 34, y: 93, s: 1.0, r: 2, t: 2 },
  // center hero
  { x: 45, y: 42, s: 1.2, r: -2, t: 2, hero: true },
  { x: 50, y: 74, s: 1.05, r: 4, t: 1 },
  { x: 47, y: 13, s: 1.1, r: -5, t: 0 },
  // column ~63
  { x: 64, y: 13, s: 1.0, r: -3, t: 3 },
  { x: 61, y: 45, s: 1.2, r: 5, t: 1 },
  { x: 65, y: 76, s: 1.05, r: -4, t: 2 },
  // column ~77
  { x: 78, y: 25, s: 1.1, r: 4, t: 0 },
  { x: 75, y: 55, s: 1.0, r: -6, t: 3 },
  { x: 79, y: 84, s: 1.15, r: 3, t: 1 },
  // column ~91
  { x: 92, y: 11, s: 1.05, r: -4, t: 2 },
  { x: 89, y: 42, s: 1.15, r: 5, t: 3 },
  { x: 93, y: 72, s: 1.0, r: -3, t: 0 },
]

export const familiars = positions.map((pos, i) => ({
  id: i + 1,
  ...familiarTypes[pos.t],
  ...pos,
}))
