import familiar1 from '../assets/familiar-1.png'
import familiar2 from '../assets/familiar-2.png'
import familiar3 from '../assets/familiar-3.png'
import familiar4 from '../assets/familiar-4.png'
import emberStretch from '../assets/familiar-4-stretch.webm' // bg keyed to transparent (VP9 alpha)

// 360° spin frames (drag-to-rotate in the detail panel). Sorted by filename so
// they play in rotation order. Add a similar set + `frames` field to give any
// other familiar a spin viewer.
const ember360 = Object.entries(
  import.meta.glob('../assets/familiar-4-360-spin/*.jpg', { eager: true, import: 'default' })
)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([, url]) => url)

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
    frames: ember360,
    video: emberStretch, // plays in the experience view when this is the center hero
  },
]

// 5×5 staggered diagonal scatter, baked from the tuning panel:
// diagonal 26°, spacing 0.90×, jitter x 0.5 / y 2.0. Columns lean ~26° and
// every creature carries a small organic offset. Types are a balanced,
// randomly-shuffled mix (7/6/6/6) so no breed clumps or stripes.
// The hero is pinned to exactly (50, 50); paired with center-anchored figures
// in App.jsx, that lands it dead-center of the viewport after the final zoom,
// independent of zoom level or screen size.
// `t` = familiar image index · `s` = scale (1.0–1.2 band) · `hero` = camera focus.
const positions = [
  { x: -3.9, y: 12.1, s: 1.05, r: -3, t: 1 },
  { x: 14.7, y: 12.3, s: 1.08, r: 4, t: 2 },
  { x: 32.5, y: 13.5, s: 1.06, r: 0, t: 2 },
  { x: 50.4, y: 13.3, s: 1.18, r: -6, t: 3 },
  { x: 68.2, y: 15.8, s: 1.12, r: -5, t: 0 },
  { x: 5.5, y: 32.2, s: 1.18, r: -3, t: 1 },
  { x: 23.5, y: 32.3, s: 1.14, r: 6, t: 3 },
  { x: 41.2, y: 32.3, s: 1.02, r: -1, t: 1 },
  { x: 59.2, y: 32.3, s: 1.17, r: -6, t: 0 },
  { x: 77.2, y: 32.3, s: 1.01, r: 0, t: 3 },
  { x: 13.5, y: 49.5, s: 1.06, r: 1, t: 0 },
  { x: 32.1, y: 51.7, s: 1.15, r: 3, t: 2 },
  { x: 50, y: 50, s: 1.13, r: 2, t: 3, hero: true },
  { x: 67.9, y: 48.8, s: 1.03, r: -6, t: 3 },
  { x: 86.3, y: 51, s: 1.01, r: -1, t: 0 },
  { x: 22.6, y: 68.7, s: 1.04, r: -2, t: 2 },
  { x: 40.7, y: 69.8, s: 1.1, r: -3, t: 1 },
  { x: 58.5, y: 67.8, s: 1.09, r: 0, t: 0 },
  { x: 77.3, y: 69.7, s: 1.03, r: -2, t: 0 },
  { x: 95, y: 68, s: 1.01, r: 5, t: 2 },
  { x: 31.9, y: 86.1, s: 1.03, r: 4, t: 0 },
  { x: 49.9, y: 86, s: 1.12, r: -1, t: 1 },
  { x: 67.1, y: 84.4, s: 1.16, r: 5, t: 1 },
  { x: 85.7, y: 84.3, s: 1.04, r: -1, t: 2 },
  { x: 104, y: 85.6, s: 1.04, r: 3, t: 3 },
]

export const familiars = positions.map((pos, i) => ({
  id: i + 1,
  ...familiarTypes[pos.t],
  ...pos,
}))
