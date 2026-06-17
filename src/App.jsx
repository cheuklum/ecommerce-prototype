import { useState, useRef, useCallback, useMemo, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { familiarTypes } from './data/familiars'

const spring = { type: 'spring', stiffness: 260, damping: 22 }

// ─── Infinite-canvas layout ─────────────────────────────────────────────────
// The world is an unbounded grid of cells. Each cell deterministically derives
// its familiar type, jitter, rotation and size from its (col,row) coordinates,
// so the world is stable as you drag back and forth — yet only the cells inside
// the viewport (plus a small buffer ring) are ever mounted. A cell springs in
// the moment it enters that ring, which reads as the creature "spawning".

// Cheap, stable pseudo-random in [0,1] keyed on two coordinates.
function hash2(a, b) {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453
  return x - Math.floor(x)
}

// A toroidal tile of type indices with NO two orthogonally-adjacent cells equal
// (seams included, so it tiles the plane seamlessly). Diagonals are avoided too
// whenever a type is free. With 7 types and at most 4 orthogonal neighbours a
// valid pick always exists, so adjacency is guaranteed, not best-effort.
function buildTypeTile(N, size) {
  const g = Array.from({ length: size }, () => Array(size).fill(-1))
  const at = (c, r) => g[((r % size) + size) % size][((c % size) + size) % size]
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const ortho = new Set(
        [at(c - 1, r), at(c + 1, r), at(c, r - 1), at(c, r + 1)].filter((v) => v >= 0)
      )
      const diag = new Set(
        [at(c - 1, r - 1), at(c + 1, r - 1), at(c - 1, r + 1), at(c + 1, r + 1)].filter((v) => v >= 0)
      )
      const base = Math.floor(hash2(c, r) * N)
      let pick = -1
      let fallback = -1
      for (let k = 0; k < N; k++) {
        const cand = (base + k) % N
        if (ortho.has(cand)) continue
        if (fallback < 0) fallback = cand // orthogonally valid
        if (!diag.has(cand)) { pick = cand; break } // also clears diagonals
      }
      g[r][c] = pick >= 0 ? pick : fallback
    }
  }
  return g
}

const TYPE_TILE = buildTypeTile(familiarTypes.length, 12)
const TILE = TYPE_TILE.length
const BASE_CELL = 280 // px between cell centres at spacing 1×
const INTRO_ZOOM = 0.78 // camera scale at the start of the opening zoom

// Swap where two breeds appear on the canvas. Keyed by breed name (survives
// reordering); a bijection, so no two identical familiars ever become adjacent.
const POS_SWAPS = [
  ['Spotted Longhair', 'Cloud Merino'],
  ['Snowdrift Longhair', 'Clay Ridgeback'],
]
const TYPE_SWAP = familiarTypes.map((_, i) => i)
for (const [a, b] of POS_SWAPS) {
  const ia = familiarTypes.findIndex((t) => t.breed === a)
  const ib = familiarTypes.findIndex((t) => t.breed === b)
  if (ia >= 0 && ib >= 0) [TYPE_SWAP[ia], TYPE_SWAP[ib]] = [TYPE_SWAP[ib], TYPE_SWAP[ia]]
}

// Pet names — every creature on the canvas gets one (stable per cell), so two
// familiars of the same breed still read as distinct individuals.
const NAMES = [
  'Luna', 'Milo', 'Nori', 'Pip', 'Hazel', 'Oji', 'Suki', 'Bean', 'Wren', 'Tofu',
  'Mochi', 'Yuzu', 'Cleo', 'Otis', 'Fig', 'Juniper', 'Pesto', 'Maple', 'Cocoa', 'Olive',
  'Sesame', 'Dumpling', 'Waffle', 'Pickle', 'Tater', 'Noodle', 'Bramble', 'Fern', 'Dewey', 'Ash',
  'Poppy', 'Sage', 'Coral', 'Bunny', 'Pumpkin', 'Acorn', 'Bobbin', 'Truffle', 'Gus', 'Momo',
  'Kiki', 'Remy', 'Pia', 'Bodhi', 'Cricket', 'Sprout', 'Gizmo', 'Plum',
]

// Everything a single cell needs, derived purely from its coordinates. The grid
// is sheared by `slope` so columns lean at the diagonal angle (the original
// staggered-diagonal scatter), with stable per-cell jitter on top.
function cellAt(c, r, geo) {
  const { cellX, cellY, slope, jitX, jitY } = geo
  const ti = TYPE_SWAP[TYPE_TILE[((r % TILE) + TILE) % TILE][((c % TILE) + TILE) % TILE]]
  const baseX = c * cellX
  const baseY = r * cellY
  const jx = (hash2(c * 1.3 + 2.1, r * 0.7 + 9.2) * 2 - 1) * jitX
  const jy = (hash2(c * 0.9 + 7.7, r * 1.7 + 3.3) * 2 - 1) * jitY
  return {
    key: `${c}:${r}`,
    type: familiarTypes[ti],
    // random-but-stable individual name, independent of breed
    name: NAMES[Math.floor(hash2(c * 5.7 + 1.3, r * 3.1 + 4.9) * NAMES.length) % NAMES.length],
    worldX: baseX + slope * baseY + jx,
    worldY: baseY + jy,
    rot: (hash2(c + 1.1, r + 5.5) * 2 - 1) * 7,
    sizeVar: 0.92 + hash2(c + 3.3, r + 1.9) * 0.16,
    // stable, scattered pop-in delay so neighbours never spring up in unison
    popDelay: hash2(c * 2.7 + 4.3, r * 1.9 + 8.1) * 0.5,
  }
}
// ─── /Infinite-canvas layout ─────────────────────────────────────────────────

export default function App() {
  const [view, setView] = useState('world') // 'world' | 'grid'
  const [selected, setSelected] = useState(null)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [dragging, setDragging] = useState(false)
  const start = useRef({ x: 0, y: 0 })
  const origin = useRef({ x: 0, y: 0 })
  const moved = useRef(false)
  const spacingTouched = useRef(false) // once the user drags the Spacing slider, stop auto-tracking the breakpoint

  // TEMP: live-tunable params (panel below)
  const [finalZoom, setFinalZoom] = useState(1.55) // camera scale after the opening zoom
  // looser scatter on laptop, denser on mobile (narrow viewports)
  const [spacing, setSpacing] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 1.05 : 1.3
  )
  const [diagonalDeg, setDiagonalDeg] = useState(26) // column lean of the scatter
  const [jitterX, setJitterX] = useState(0.5) // organic x offset
  const [jitterY, setJitterY] = useState(4.0) // organic y offset
  const [cameraY, setCameraY] = useState(90) // vertical camera offset (px on screen; negative = up)
  const [playMode, setPlayMode] = useState('hover') // 'auto' | 'hover' — video playback
  const [videoScale, setVideoScale] = useState(1.5) // global size of the animated familiars
  // per-familiar size multiplier (on top of videoScale), seeded from the data
  const [videoAdjust, setVideoAdjust] = useState(() =>
    Object.fromEntries(familiarTypes.map((t) => [t.name, t.videoScaleAdjust ?? 1]))
  )
  // isometric hover-label tuning — iso angle is shared; x/y offsets are per familiar
  const [labelIso, setLabelIso] = useState(-30) // rotation of the ground-plane text
  const [labelPos, setLabelPos] = useState(() =>
    Object.fromEntries(familiarTypes.map((t) => [t.name, { x: t.labelX ?? -28, y: t.labelY ?? 190 }]))
  )

  // Keep Spacing in sync with the viewport breakpoint as the window resizes,
  // until the user overrides it with the slider.
  useEffect(() => {
    const onResize = () => {
      if (spacingTouched.current) return
      setSpacing(window.innerWidth < 768 ? 1.05 : 1.3)
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const setSpacingManual = useCallback((v) => { spacingTouched.current = true; setSpacing(v) }, [])

  const onPointerDown = useCallback((e) => {
    if (selected) return
    setDragging(true)
    moved.current = false
    start.current = { x: e.clientX, y: e.clientY }
    origin.current = { ...offset }
  }, [offset, selected])

  const onPointerMove = useCallback((e) => {
    if (!dragging) return
    const dx = e.clientX - start.current.x
    const dy = e.clientY - start.current.y
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) moved.current = true
    setOffset({ x: origin.current.x + dx, y: origin.current.y + dy })
  }, [dragging])

  const onPointerUp = useCallback(() => setDragging(false), [])

  const [menuOpen, setMenuOpen] = useState(false)
  const tabs = ['Meet Familiars', 'Platform Vision', 'Our Team']
  const toGrid = view === 'world'
  const toggleView = () => { setSelected(null); setView(toGrid ? 'grid' : 'world') }

  return (
    <div className="h-screen w-screen overflow-hidden bg-cream relative select-none">
      {/* Persistent header — logo, page tabs and cart, shared by both views.
          The strip itself ignores pointer events so the canvas stays draggable
          underneath; only the actual controls capture clicks. */}
      <header className="absolute top-0 left-0 right-0 z-40 flex items-center px-6 md:px-8 py-5 pointer-events-none">
        <img src="/fm&m-logo.png" alt="Familiar Machines & Magic" className="h-12 w-auto shrink-0" />

        {/* Tabs — inline pill on desktop, pushed to the right next to the cart */}
        <nav className="ml-auto hidden md:flex items-center gap-1 bg-white border border-dark-brown/15 rounded-lg px-2 py-2 shadow-sm pointer-events-auto">
          {tabs.map((t) => (
            <button
              key={t}
              className="px-4 py-1.5 text-sm font-medium text-dark-brown rounded-md hover:bg-cream transition-colors"
            >
              {t}
            </button>
          ))}
        </nav>

        {/* Tabs — hamburger on mobile; opens the side sheet below the header.
            Hidden while open (the sheet has its own hamburger at the same spot). */}
        <button
          onClick={() => setMenuOpen((o) => !o)}
          className={`ml-auto md:hidden w-11 h-11 rounded-lg bg-white border border-dark-brown/15 shadow-sm flex flex-col items-center justify-center gap-[5px] pointer-events-auto ${menuOpen ? 'opacity-0' : ''}`}
          aria-label="Menu"
        >
          <span className="w-5 h-0.5 bg-dark-brown" />
          <span className="w-5 h-0.5 bg-dark-brown" />
          <span className="w-5 h-0.5 bg-dark-brown" />
        </button>

        {/* Cart — in the header on desktop; lives in the menu sheet on mobile */}
        <button
          className="ml-3 hidden md:flex w-12 h-12 rounded-lg items-center justify-center text-white shadow-sm hover:brightness-105 transition pointer-events-auto"
          style={{ backgroundColor: '#E07A5F' }}
          aria-label="Cart"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="9" cy="21" r="1" />
            <circle cx="20" cy="21" r="1" />
            <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
          </svg>
        </button>
      </header>

      {/* Mobile menu — full-height side sheet holding the tabs and the cart */}
      <AnimatePresence>
        {menuOpen && (
          <div className="fixed inset-0 z-50 md:hidden">
            {/* tap anywhere outside the sheet to close (no dimming) */}
            <button aria-label="Close menu" onClick={() => setMenuOpen(false)} className="absolute inset-0 w-full h-full cursor-default" />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 34 }}
              className="absolute top-0 right-0 h-full w-[72%] max-w-xs bg-cream shadow-2xl rounded-l-2xl"
            >
              {/* hamburger — closes the menu; sits where the header one was */}
              <button
                onClick={() => setMenuOpen(false)}
                aria-label="Menu"
                className="absolute top-5 right-6 w-11 h-11 flex flex-col items-center justify-center gap-[5px]"
              >
                <span className="w-5 h-0.5 bg-dark-brown" />
                <span className="w-5 h-0.5 bg-dark-brown" />
                <span className="w-5 h-0.5 bg-dark-brown" />
              </button>

              {/* tabs — dividers span the full sheet width, text inset */}
              <nav className="flex flex-col pt-24">
                {tabs.map((t) => (
                  <button
                    key={t}
                    onClick={() => setMenuOpen(false)}
                    className="w-full px-7 py-5 text-2xl font-display font-medium text-dark-brown text-left border-b border-dark-brown/10 first:border-t"
                  >
                    {t}
                  </button>
                ))}
              </nav>
              {/* cart — sits at the same level as the Grid view button */}
              <button
                className="absolute bottom-8 right-6 w-14 h-14 rounded-lg flex items-center justify-center text-white shadow-sm"
                style={{ backgroundColor: '#E07A5F' }}
                aria-label="Cart"
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="9" cy="21" r="1" />
                  <circle cx="20" cy="21" r="1" />
                  <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
                </svg>
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {view === 'world' ? (
          <ExperienceView
            key="world"
            finalZoom={finalZoom}
            spacing={spacing}
            diagonalDeg={diagonalDeg}
            jitterX={jitterX}
            jitterY={jitterY}
            cameraY={cameraY}
            playMode={playMode}
            videoScale={videoScale}
            videoAdjust={videoAdjust}
            labelIso={labelIso}
            labelPos={labelPos}
            offset={offset}
            dragging={dragging}
            selected={selected}
            setSelected={setSelected}
            moved={moved}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
          />
        ) : (
          <GridView key="grid" />
        )}
      </AnimatePresence>

      {/* Persistent view toggle — same fixed-size button in both views; the icon
          and label scale out/in when the view flips. */}
      <button
        onClick={toggleView}
        className="absolute bottom-8 left-1/2 -translate-x-1/2 z-40 w-40 h-14 flex items-center justify-center bg-white border border-dark-brown/15 rounded-lg shadow-sm hover:shadow transition-shadow overflow-hidden"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={view}
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.5, opacity: 0 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="flex items-center gap-3"
          >
            {toGrid ? (
              <span className="grid grid-cols-3 grid-rows-3 gap-[3px]">
                {Array.from({ length: 9 }).map((_, i) => (
                  <span key={i} className="w-1.5 h-1.5 rounded-[2px] bg-dark-brown" />
                ))}
              </span>
            ) : (
              <span className="grid grid-cols-3 gap-[3px] place-content-center">
                {Array.from({ length: 5 }).map((_, i) => (
                  <span key={i} className="w-1.5 h-1.5 rounded-full bg-dark-brown" />
                ))}
              </span>
            )}
            <span className="text-sm font-medium text-dark-brown whitespace-nowrap">{toGrid ? 'Grid view' : 'World view'}</span>
          </motion.span>
        </AnimatePresence>
      </button>

      {/* Detail panel */}
      <AnimatePresence>
        {selected && (
          <DetailPanel familiar={selected} onClose={() => setSelected(null)} />
        )}
      </AnimatePresence>

      {/* TEMP control panel */}
      <TempControlPanel
        finalZoom={finalZoom} setFinalZoom={setFinalZoom}
        spacing={spacing} setSpacing={setSpacingManual}
        diagonalDeg={diagonalDeg} setDiagonalDeg={setDiagonalDeg}
        jitterX={jitterX} setJitterX={setJitterX}
        jitterY={jitterY} setJitterY={setJitterY}
        cameraY={cameraY} setCameraY={setCameraY}
        playMode={playMode} setPlayMode={setPlayMode}
        videoScale={videoScale} setVideoScale={setVideoScale}
        videoAdjust={videoAdjust} setVideoAdjust={setVideoAdjust}
        labelIso={labelIso} setLabelIso={setLabelIso}
        labelPos={labelPos} setLabelPos={setLabelPos}
      />
    </div>
  )
}

function ExperienceView({ finalZoom, spacing, diagonalDeg, jitterX, jitterY, cameraY, playMode, videoScale, videoAdjust, labelIso, labelPos, offset, dragging, selected, setSelected, moved, onPointerDown, onPointerMove, onPointerUp }) {
  const [hovered, setHovered] = useState(null)
  const [introDone, setIntroDone] = useState(false)
  const [size, setSize] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }))

  useEffect(() => {
    const on = () => setSize({ w: window.innerWidth, h: window.innerHeight })
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])

  // Sheared-grid geometry from the layout controls. Jitter sliders are in the
  // original ~percent units (gap = 20), converted to px against the cell size.
  const cellSize = BASE_CELL * spacing
  const slope = Math.tan((diagonalDeg * Math.PI) / 180)
  const geo = {
    cellX: cellSize,
    cellY: cellSize,
    slope,
    jitX: (jitterX / 20) * cellSize,
    jitY: (jitterY / 20) * cellSize,
  }
  const WORLD_MARGIN = 200 // world-space buffer ring (≈ one creature) so spawns never pop

  // Only the cells inside the viewport (+ buffer) are built. The camera scales
  // by `zoom`, so the world span the viewport covers is size/(2·zoom); we cull
  // at the opening (most zoomed-out) scale until the intro finishes, so the wide
  // opening frame never shows empty edges. Each row's column band is shifted by
  // the shear so the leaning columns stay covered.
  const zoom = introDone ? finalZoom : INTRO_ZOOM
  const cells = useMemo(() => {
    const halfX = size.w / (2 * zoom) + WORLD_MARGIN
    const halfY = size.h / (2 * zoom) + WORLD_MARGIN
    // A cell's centre on screen is viewport-centre + zoom·(world + offset). It's
    // "in frame" when that centre sits inside the viewport — that's what gates the
    // pop-in, so the scale-up plays *after* the familiar has crossed into view
    // (it's mounted earlier, off-screen in the buffer, but stays at scale 0).
    const inFrame = (wx, wy) => {
      const sx = size.w / 2 + zoom * (wx + offset.x)
      const sy = size.h / 2 + zoom * (wy + offset.y)
      return sx >= 0 && sx <= size.w && sy >= 0 && sy <= size.h
    }
    const rMin = Math.floor((-halfY - offset.y) / cellSize) - 1
    const rMax = Math.ceil((halfY - offset.y) / cellSize) + 1
    const out = []
    for (let r = rMin; r <= rMax; r++) {
      const shear = slope * (r * cellSize)
      const cMin = Math.floor((-halfX - offset.x - shear) / cellSize) - 1
      const cMax = Math.ceil((halfX - offset.x - shear) / cellSize) + 1
      for (let c = cMin; c <= cMax; c++) {
        const cl = cellAt(c, r, geo)
        cl.inView = inFrame(cl.worldX, cl.worldY)
        out.push(cl)
      }
    }
    return out
  }, [offset.x, offset.y, size.w, size.h, cellSize, slope, geo.jitX, geo.jitY, zoom])

  return (
    <motion.div
      className="absolute inset-0"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 0.85, transition: { duration: 0.4 } }}
    >
      {/* Camera: opening zoom — hold zoomed-out, then ease in to finalZoom. Once
          that first run completes, switch to a snappy spring so live finalZoom
          tweaks respond immediately without replaying the hold. */}
      <motion.div
        className={`absolute inset-0 z-10 ${dragging ? 'cursor-grabbing' : 'cursor-grab'}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
        style={{ transformOrigin: '50% 50%' }}
        initial={{ scale: INTRO_ZOOM, y: cameraY }}
        animate={{ scale: finalZoom, y: cameraY }}
        transition={introDone
          ? { type: 'spring', stiffness: 140, damping: 24 }
          : { delay: 2, duration: 1.6, ease: [0.22, 1, 0.36, 1] }}
        onAnimationComplete={() => setIntroDone(true)}
      >
        {/* World layer: translated by the drag offset; children live in world
            coordinates anchored at the viewport centre. */}
        <div
          className="absolute inset-0"
          style={{
            transform: `translate(${offset.x}px, ${offset.y}px)`,
            transition: dragging ? 'none' : 'transform 0.45s cubic-bezier(0.22,1,0.36,1)',
          }}
        >
          <AnimatePresence>
            {cells.map((cell) => (
              <FamiliarFigure
                key={cell.key}
                cell={cell}
                size={size}
                selected={selected}
                hovered={hovered}
                setHovered={setHovered}
                setSelected={setSelected}
                moved={moved}
                dragging={dragging}
                playMode={playMode}
                videoScale={videoScale}
                videoAdjust={videoAdjust}
                labelIso={labelIso}
                labelPos={labelPos}
              />
            ))}
          </AnimatePresence>
        </div>
      </motion.div>

      {/* Drag hint */}
      <motion.div
        className="absolute bottom-8 left-8 z-40 flex items-center gap-2 text-sm font-medium text-dark-brown/50 pointer-events-none"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.2 }}
      >
        <span>✛</span> Drag to explore
      </motion.div>
    </motion.div>
  )
}

// One familiar on the infinite canvas. It mounts while still off-screen in the
// buffer ring (held at scale 0) and only springs up once `cell.inView` first
// turns true — i.e. after it has crossed into the viewport — so the user
// actually sees the scale-up. `shown` latches so it never re-pops or shrinks
// back while it stays mounted.
function FamiliarFigure({ cell, size, selected, hovered, setHovered, setSelected, moved, dragging, playMode, videoScale, videoAdjust, labelIso, labelPos }) {
  const f = cell.type
  const [shown, setShown] = useState(false)
  useEffect(() => {
    if (cell.inView) setShown(true)
  }, [cell.inView])

  const isSelected = selected && selected.key === cell.key
  const visible = shown && !isSelected

  return (
    <motion.figure
      // fixed 176px box (w-44 h-44), center-anchored so worldX/worldY is the
      // creature's centre relative to the viewport centre.
      className="absolute w-44 h-44"
      style={{
        left: `${size.w / 2 + cell.worldX}px`,
        top: `${size.h / 2 + cell.worldY}px`,
        marginLeft: '-88px',
        marginTop: '-88px',
      }}
      initial={{ opacity: 0, scale: 0 }}
      animate={{ opacity: visible ? 1 : 0, scale: visible ? 1 : 0 }}
      exit={{ opacity: 0, scale: 0 }}
      transition={{ ...spring, delay: visible ? cell.popDelay : 0 }}
      onPointerEnter={() => setHovered(cell.key)}
      onPointerLeave={() => setHovered(null)}
      onClick={() => { if (!moved.current) setSelected({ ...f, key: cell.key, name: cell.name, typeName: f.name }) }}
    >
      {f.video ? (
        <HeroVideo
          idleSrc={f.idle ?? f.video}
          moveSrc={f.video}
          hovered={hovered === cell.key}
          inView={cell.inView}
          baseScale={videoScale * (videoAdjust[f.name] ?? 1) * cell.sizeVar}
        />
      ) : (
        <motion.img
          src={f.img}
          alt={f.name}
          draggable={false}
          style={{ rotate: cell.rot }}
          whileHover={{ scale: 1.12 }}
          transition={spring}
          className="w-44 h-44 object-contain drop-shadow-xl cursor-pointer"
        />
      )}
      {/* Isometric ground label */}
      <AnimatePresence>
        {hovered === cell.key && !selected && (
          <motion.figcaption
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="absolute z-20 whitespace-nowrap pointer-events-none text-dark-brown flex flex-col leading-none"
            style={{ left: `${labelPos[f.name]?.x ?? -28}px`, top: `${labelPos[f.name]?.y ?? 190}px`, transform: `rotate(${labelIso}deg) skewX(18deg)`, transformOrigin: 'left top' }}
          >
            <span className="font-display font-bold text-xs">"{cell.name}"</span>
            <span className="font-display text-[9px] text-right text-dark-brown/70 mt-0.5">{f.breed}</span>
          </motion.figcaption>
        )}
      </AnimatePresence>
    </motion.figure>
  )
}

// Per-familiar video. Two transparent layers given identical treatment: an idle
// "breathing" loop and the "move" clip. They hand off on whole cycles — hovering
// lets the idle finish its current loop, then the move takes over; un-hovering
// lets the move finish, then idle resumes. Only in-frame familiars decode video.
function HeroVideo({ idleSrc, moveSrc, hovered, inView, baseScale = 1.2 }) {
  const idleRef = useRef(null)
  const moveRef = useRef(null)
  const [phase, setPhase] = useState('idle') // which clip is currently active
  const hoveredRef = useRef(hovered)
  hoveredRef.current = hovered

  // restart whichever clip just became active from its first frame, reset speed
  useEffect(() => {
    const v = (phase === 'idle' ? idleRef : moveRef).current
    if (v) {
      try { v.currentTime = 0 } catch (e) { /* not ready */ }
      v.playbackRate = 1
    }
  }, [phase])

  // idle: loops at rest; on hover, speeds up to finish the current cycle quickly
  useEffect(() => {
    const v = idleRef.current
    if (!v) return
    if (phase !== 'idle') { v.pause?.(); return }
    v.loop = !hovered
    v.playbackRate = hovered ? 4 : 1
    if (inView) v.play?.().catch(() => {})
    else v.pause?.()
  }, [phase, hovered, inView])

  const onIdleEnded = () => {
    if (hoveredRef.current) setPhase('move')
    else { const v = idleRef.current; if (v) { try { v.currentTime = 0 } catch (e) {} v.play?.().catch(() => {}) } }
  }

  // move: loops while hovered; once un-hovered, finishes its cycle and `ended`
  // returns us to idle
  useEffect(() => {
    const v = moveRef.current
    if (!v) return
    if (phase !== 'move') { v.pause?.(); return }
    v.loop = hovered
    if (inView) v.play?.().catch(() => {})
    else v.pause?.()
  }, [phase, hovered, inView])

  const onMoveEnded = () => {
    if (!hoveredRef.current) setPhase('idle')
    else { const v = moveRef.current; if (v) { try { v.currentTime = 0 } catch (e) {} v.play?.().catch(() => {}) } }
  }

  // Cross-fade without a coverage gap: the incoming clip fades IN on top while
  // the outgoing one stays fully opaque underneath, then fades out only after
  // it's been covered. Total opacity never dips, so the cream canvas can't flash
  // through between the two clips. Tweens (not springs) so opacity never
  // overshoots below 1 mid-transition.
  const fadeIn = { duration: 0.22, ease: 'easeOut' }
  const fadeOut = { duration: 0.22, ease: 'easeIn', delay: 0.22 }
  const layer = 'absolute inset-0 w-44 h-44 object-contain cursor-pointer'
  const layerProps = (active) => ({
    style: { scale: baseScale, willChange: 'opacity', zIndex: active ? 2 : 1 },
    animate: { opacity: active ? 1 : 0 },
    transition: active ? fadeIn : fadeOut,
    className: layer,
  })
  return (
    <div className="relative w-44 h-44">
      <motion.video
        ref={idleRef} src={idleSrc} muted playsInline preload="auto" draggable={false}
        onEnded={onIdleEnded} initial={false} {...layerProps(phase === 'idle')}
      />
      <motion.video
        ref={moveRef} src={moveSrc} muted playsInline preload="auto" draggable={false}
        onEnded={onMoveEnded} initial={false} {...layerProps(phase === 'move')}
      />
    </div>
  )
}

// Drag-to-rotate 360 viewer. Horizontal drag scrubs through the frame sequence.
function Spin360({ frames, alt }) {
  const [index, setIndex] = useState(0)
  const [cursor, setCursor] = useState({ x: 0, y: 0, show: false })
  const drag = useRef(null)

  // preload every frame so scrubbing never flickers
  useEffect(() => {
    const imgs = frames.map((src) => {
      const im = new Image()
      im.src = src
      return im
    })
    return () => imgs.forEach((im) => { im.src = '' })
  }, [frames])

  const onPointerDown = (e) => {
    drag.current = { x: e.clientX, index }
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }
  const onPointerMove = (e) => {
    setCursor({ x: e.clientX, y: e.clientY, show: true })
    if (!drag.current) return
    const dx = e.clientX - drag.current.x
    const pxPerFrame = 8 // ~576px drag = one full turn (72 frames)
    // subtract so the creature rotates the same direction you drag
    let next = drag.current.index - Math.round(dx / pxPerFrame)
    next = ((next % frames.length) + frames.length) % frames.length
    setIndex(next)
  }
  const endDrag = (e) => {
    if (!drag.current) return
    e.currentTarget.releasePointerCapture?.(e.pointerId)
    drag.current = null
  }

  return (
    <motion.div
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ delay: 0.2, ...spring }}
      className="relative w-full flex flex-col items-center select-none"
    >
      {/* portrait frames (540×960) cropped to a square so the creature fills it
          and the empty top/bottom is trimmed — much tighter vertical spacing */}
      <div className="aspect-square w-4/5 max-w-[54vh] mx-auto overflow-hidden">
        <img
          src={frames[index]}
          alt={alt}
          draggable={false}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerEnter={(e) => setCursor({ x: e.clientX, y: e.clientY, show: true })}
          onPointerLeave={(e) => { setCursor((c) => ({ ...c, show: false })); endDrag(e) }}
          className="w-full h-full object-cover cursor-none touch-none"
          style={{ objectPosition: '50% 60%' }}
        />
      </div>

      {/* custom "Drag" cursor that follows the pointer over the frames */}
      {cursor.show && (
        <div
          className="fixed z-[60] pointer-events-none flex items-center justify-center rounded-full text-sm font-medium"
          style={{
            left: cursor.x, top: cursor.y, transform: 'translate(-50%, -50%)',
            width: 96, height: 96, backgroundColor: '#F6F6EF', color: '#561815',
            boxShadow: '0 10px 30px rgba(86,24,21,0.18)',
          }}
        >
          Drag
        </div>
      )}
    </motion.div>
  )
}

function DetailPanel({ familiar, onClose }) {
  return (
    <motion.aside
      initial={{ x: '-100%' }}
      animate={{ x: 0 }}
      exit={{ x: '-100%' }}
      transition={{ type: 'spring', stiffness: 200, damping: 30, delay: 0.35 }}
      style={{ backgroundColor: '#F6F6EF' }}
      // full screen on mobile, half on desktop
      className="absolute top-0 left-0 z-40 w-full md:w-1/2 h-full bg-white border-r border-dark-brown/10 shadow-2xl"
    >
      {/* Close button — rides the panel edge, stays put while the content scrolls */}
      <button
        onClick={onClose}
        className="absolute z-50 w-12 h-12 rounded-md bg-white border border-dark-brown/15 flex items-center justify-center text-dark-brown text-xl hover:bg-cream transition-colors top-4 right-4 md:top-1/2 md:right-0 md:translate-x-1/2 md:-translate-y-1/2"
      >
        ✕
      </button>

      {/* Scrollable content — the 360 stays full-size; details flow below it */}
      <div className="h-full overflow-y-auto px-6 md:px-10 py-20">
        <h1 className="relative z-10 font-display font-medium text-dark-brown text-6xl md:text-7xl leading-none mb-4">
          "{familiar.name}"
        </h1>

        {/* Hero — interactive 360 spin if frames exist, else static image.
            Pulled up under the title so it overlaps the image's empty top. */}
        <div className="flex items-center justify-center -mt-4 mb-2">
          {familiar.frames?.length ? (
            <Spin360 frames={familiar.frames} alt={familiar.name} />
          ) : (
            <motion.img
              src={familiar.img}
              alt={familiar.name}
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.2, ...spring }}
              className="max-h-[82vh] max-w-full w-auto object-contain drop-shadow-2xl"
            />
          )}
        </div>

        {/* Details + CTA */}
        <div className="relative z-10 mt-6">
          <p className="text-sm text-dark-brown/60 leading-relaxed mb-5">
            {(familiar.detail || '').replaceAll(familiar.typeName ?? familiar.name, familiar.name)}
          </p>
          <dl className="border-t border-dark-brown/10 mb-6">
            {[
              ['Personality', familiar.personality],
              ['Breed', familiar.breed],
              ['Size', familiar.size],
              ['Temper', familiar.temper],
            ].map(([k, v]) => (
              <div key={k} className="flex items-center justify-between py-2.5 border-b border-dark-brown/10">
                <dt className="text-sm text-dark-brown/50">{k}</dt>
                <dd className="text-sm font-medium text-dark-brown">{v}</dd>
              </div>
            ))}
          </dl>
          <button className="w-full flex items-center justify-center gap-2 bg-dark-brown text-cream rounded-lg px-5 py-4 text-sm font-medium hover:bg-deep-brown transition-colors">
            bring it home <span>→</span>
          </button>
        </div>
      </div>
    </motion.aside>
  )
}

function GridView() {
  return (
    <motion.div
      className="absolute inset-0 z-20 overflow-y-auto bg-cream px-8 pt-24 pb-28"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      {/* Title */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="max-w-5xl pt-10 pb-12"
      >
        <h1 className="font-display font-medium text-dark-brown text-6xl md:text-8xl leading-[0.95] mb-6">
          Meet our<br />Familiars
        </h1>
        <p className="text-dark-brown/60 max-w-md leading-relaxed">
          Every Familiar is designed to engage all of the senses. Soft textures and lifelike warmth turn quiet moments into ones worth keeping.
        </p>
      </motion.div>

      {/* Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {familiarTypes.map((t, i) => (
          <motion.div
            key={t.name}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3 + i * 0.08, ...spring }}
            className="group aspect-square rounded-3xl border border-dark-brown/10 bg-cream flex flex-col items-center justify-center p-8 hover:shadow-lg transition-shadow cursor-pointer"
          >
            <img
              src={t.img}
              alt={t.name}
              className="w-2/3 h-2/3 object-contain drop-shadow-xl group-hover:scale-105 transition-transform"
            />
            <div className="text-center mt-4">
              <p className="font-display font-medium text-dark-brown text-lg">"{t.name}"</p>
              <p className="text-sm text-dark-brown/50">{t.collection}</p>
            </div>
          </motion.div>
        ))}
      </div>
    </motion.div>
  )
}

// ─── TEMP: floating, collapsible tuning panel ────────────────────────────────
function TempControlPanel({ finalZoom, setFinalZoom, spacing, setSpacing, diagonalDeg, setDiagonalDeg, jitterX, setJitterX, jitterY, setJitterY, cameraY, setCameraY, playMode, setPlayMode, videoScale, setVideoScale, videoAdjust, setVideoAdjust, labelIso, setLabelIso, labelPos, setLabelPos }) {
  const [collapsed, setCollapsed] = useState(true)

  const rows = [
    { label: 'Final zoom', value: finalZoom, set: setFinalZoom, min: 0.8, max: 2.5, step: 0.05, fmt: (v) => v.toFixed(2) + '×' },
    { label: 'Spacing', value: spacing, set: setSpacing, min: 0.5, max: 2.0, step: 0.05, fmt: (v) => v.toFixed(2) + '×' },
    { label: 'Diagonal', value: diagonalDeg, set: setDiagonalDeg, min: 0, max: 45, step: 1, fmt: (v) => v + '°' },
    { label: 'Jitter X', value: jitterX, set: setJitterX, min: 0, max: 10, step: 0.5, fmt: (v) => v.toFixed(1) },
    { label: 'Jitter Y', value: jitterY, set: setJitterY, min: 0, max: 10, step: 0.5, fmt: (v) => v.toFixed(1) },
    { label: 'Camera Y', value: cameraY, set: setCameraY, min: -200, max: 200, step: 1, fmt: (v) => v + 'px' },
    { label: 'Video size', value: videoScale, set: setVideoScale, min: 0.8, max: 3, step: 0.05, fmt: (v) => v.toFixed(2) + '×' },
    { label: 'Iso angle', value: labelIso, set: setLabelIso, min: -60, max: 20, step: 1, fmt: (v) => v + '°' },
  ]

  return (
    <div
      style={{
        position: 'fixed', top: 8, right: 8, zIndex: 9999,
        width: collapsed ? 'auto' : 240, borderRadius: collapsed ? 8 : 12,
        background: 'rgba(28,22,18,0.92)', color: '#F6F6EF',
        font: '12px/1.4 ui-sans-serif, system-ui, sans-serif',
        boxShadow: '0 8px 24px rgba(0,0,0,0.25)', backdropFilter: 'blur(6px)',
        overflow: 'hidden',
        display: 'flex', flexDirection: 'column',
        maxHeight: 'calc(100vh - 24px)',
      }}
    >
      <button
        onClick={() => setCollapsed((c) => !c)}
        style={{
          width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: collapsed ? 4 : 8,
          padding: collapsed ? '5px 9px' : '14px 16px 10px', border: 'none', background: 'transparent',
          color: 'inherit', cursor: 'pointer', whiteSpace: 'nowrap',
          fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', fontSize: collapsed ? 9 : 10, opacity: collapsed ? 0.6 : 0.7,
        }}
      >
        <span>{collapsed ? 'temp' : 'Layout controls · temp'}</span>
        <span style={{ fontSize: collapsed ? 10 : 12, opacity: 0.9 }}>{collapsed ? '▸' : '▾'}</span>
      </button>

      {!collapsed && (
        <div style={{ padding: '0 16px 14px', overflowY: 'auto', minHeight: 0 }}>
          {rows.map((r) => (
            <label key={r.label} style={{ display: 'block', marginBottom: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span>{r.label}</span>
                <span style={{ opacity: 0.8, fontVariantNumeric: 'tabular-nums' }}>{r.fmt(r.value)}</span>
              </div>
              <input
                type="range" min={r.min} max={r.max} step={r.step} value={r.value}
                onChange={(e) => r.set(parseFloat(e.target.value))}
                style={{ width: '100%', accentColor: '#E07A5F', cursor: 'pointer' }}
              />
            </label>
          ))}

          {/* video playback toggle */}
          <div style={{ marginBottom: 12 }}>
            <div style={{ marginBottom: 5 }}>Familiar video</div>
            <div style={{ display: 'flex', gap: 6 }}>
              {[['auto', 'Auto loop'], ['hover', 'On hover']].map(([mode, label]) => (
                <button
                  key={mode}
                  onClick={() => setPlayMode(mode)}
                  style={{
                    flex: 1, padding: '6px 0', borderRadius: 6, border: 'none', cursor: 'pointer',
                    fontSize: 11, fontWeight: 600,
                    background: playMode === mode ? '#E07A5F' : 'rgba(255,255,255,0.1)',
                    color: playMode === mode ? '#fff' : '#F6F6EF',
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* per-familiar size (× global Video size) and hover-label offset */}
          <div style={{ marginBottom: 4 }}>
            <div style={{ marginBottom: 6, fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.04em', opacity: 0.55 }}>
              Familiar size &amp; label
            </div>
            {familiarTypes.filter((t) => t.video).map((t) => {
              const sz = videoAdjust[t.name] ?? 1
              const pos = labelPos[t.name] ?? { x: -28, y: 190 }
              const setLab = (key) => (e) =>
                setLabelPos((p) => ({ ...p, [t.name]: { ...(p[t.name] ?? { x: -28, y: 190 }), [key]: parseFloat(e.target.value) } }))
              const sub = { display: 'flex', justifyContent: 'space-between', fontSize: 11, opacity: 0.7 }
              const slider = { width: '100%', accentColor: '#E07A5F', cursor: 'pointer' }
              return (
                <div key={t.name} style={{ marginBottom: 12 }}>
                  <div style={{ fontWeight: 600, marginBottom: 4 }}>{t.name}</div>
                  <div style={{ ...sub, marginBottom: 2 }}><span>size</span><span>{sz.toFixed(2)}×</span></div>
                  <input
                    type="range" min={0.5} max={1.6} step={0.05} value={sz}
                    onChange={(e) => setVideoAdjust((a) => ({ ...a, [t.name]: parseFloat(e.target.value) }))}
                    style={slider}
                  />
                  <div style={{ ...sub, margin: '4px 0 2px' }}><span>label x</span><span>{pos.x}px</span></div>
                  <input type="range" min={-160} max={80} step={2} value={pos.x} onChange={setLab('x')} style={slider} />
                  <div style={{ ...sub, margin: '4px 0 2px' }}><span>label y</span><span>{pos.y}px</span></div>
                  <input type="range" min={0} max={260} step={2} value={pos.y} onChange={setLab('y')} style={slider} />
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
// ─── /TEMP ───────────────────────────────────────────────────────────────────
