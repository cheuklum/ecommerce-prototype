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

// Everything a single cell needs, derived purely from its coordinates. The grid
// is sheared by `slope` so columns lean at the diagonal angle (the original
// staggered-diagonal scatter), with stable per-cell jitter on top.
function cellAt(c, r, geo) {
  const { cellX, cellY, slope, jitX, jitY } = geo
  const ti = TYPE_TILE[((r % TILE) + TILE) % TILE][((c % TILE) + TILE) % TILE]
  const baseX = c * cellX
  const baseY = r * cellY
  const jx = (hash2(c * 1.3 + 2.1, r * 0.7 + 9.2) * 2 - 1) * jitX
  const jy = (hash2(c * 0.9 + 7.7, r * 1.7 + 3.3) * 2 - 1) * jitY
  return {
    key: `${c}:${r}`,
    type: familiarTypes[ti],
    worldX: baseX + slope * baseY + jx,
    worldY: baseY + jy,
    rot: (hash2(c + 1.1, r + 5.5) * 2 - 1) * 7,
    sizeVar: 0.92 + hash2(c + 3.3, r + 1.9) * 0.16,
  }
}
// ─── /Infinite-canvas layout ─────────────────────────────────────────────────

export default function App() {
  const [view, setView] = useState('experience') // 'experience' | 'grid'
  const [selected, setSelected] = useState(null)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [dragging, setDragging] = useState(false)
  const start = useRef({ x: 0, y: 0 })
  const origin = useRef({ x: 0, y: 0 })
  const moved = useRef(false)

  // TEMP: live-tunable params (panel below)
  const [finalZoom, setFinalZoom] = useState(1.55) // camera scale after the opening zoom
  const [spacing, setSpacing] = useState(1.05) // cell-gap multiplier
  const [diagonalDeg, setDiagonalDeg] = useState(26) // column lean of the scatter
  const [jitterX, setJitterX] = useState(0.5) // organic x offset
  const [jitterY, setJitterY] = useState(2.0) // organic y offset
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

  return (
    <div className="h-screen w-screen overflow-hidden bg-cream relative select-none">
      {/* Logo */}
      <header className="absolute top-0 left-0 z-40 px-8 py-6">
        <img src="/fm&m-logo.png" alt="Familiar Machines & Magic" className="h-8 w-auto" />
      </header>

      <AnimatePresence mode="wait">
        {view === 'experience' ? (
          <ExperienceView
            key="experience"
            finalZoom={finalZoom}
            spacing={spacing}
            diagonalDeg={diagonalDeg}
            jitterX={jitterX}
            jitterY={jitterY}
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
            onGrid={() => { setSelected(null); setView('grid') }}
          />
        ) : (
          <GridView key="grid" onExperience={() => setView('experience')} />
        )}
      </AnimatePresence>

      {/* Detail panel */}
      <AnimatePresence>
        {selected && (
          <DetailPanel familiar={selected} onClose={() => setSelected(null)} />
        )}
      </AnimatePresence>

      {/* TEMP control panel */}
      <TempControlPanel
        finalZoom={finalZoom} setFinalZoom={setFinalZoom}
        spacing={spacing} setSpacing={setSpacing}
        diagonalDeg={diagonalDeg} setDiagonalDeg={setDiagonalDeg}
        jitterX={jitterX} setJitterX={setJitterX}
        jitterY={jitterY} setJitterY={setJitterY}
        playMode={playMode} setPlayMode={setPlayMode}
        videoScale={videoScale} setVideoScale={setVideoScale}
        videoAdjust={videoAdjust} setVideoAdjust={setVideoAdjust}
        labelIso={labelIso} setLabelIso={setLabelIso}
        labelPos={labelPos} setLabelPos={setLabelPos}
      />
    </div>
  )
}

function ExperienceView({ finalZoom, spacing, diagonalDeg, jitterX, jitterY, playMode, videoScale, videoAdjust, labelIso, labelPos, offset, dragging, selected, setSelected, moved, onPointerDown, onPointerMove, onPointerUp, onGrid }) {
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
    const rMin = Math.floor((-halfY - offset.y) / cellSize) - 1
    const rMax = Math.ceil((halfY - offset.y) / cellSize) + 1
    const out = []
    for (let r = rMin; r <= rMax; r++) {
      const shear = slope * (r * cellSize)
      const cMin = Math.floor((-halfX - offset.x - shear) / cellSize) - 1
      const cMax = Math.ceil((halfX - offset.x - shear) / cellSize) + 1
      for (let c = cMin; c <= cMax; c++) out.push(cellAt(c, r, geo))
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
      {/* Top toolbar */}
      <motion.div
        className="absolute top-6 left-1/2 -translate-x-1/2 z-40"
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.9, ...spring }}
      >
        <button
          onClick={onGrid}
          className="flex items-center gap-3 bg-white border border-dark-brown/15 rounded-xl px-2 py-2 shadow-sm hover:shadow transition-shadow"
        >
          <span className="grid grid-cols-3 gap-0.5 w-8 h-8 place-content-center px-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <span key={i} className="w-1 h-1 rounded-full bg-dark-brown" />
            ))}
          </span>
          <span className="text-sm font-medium text-dark-brown pr-3">grid view</span>
        </button>
      </motion.div>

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
        initial={{ scale: INTRO_ZOOM }}
        animate={{ scale: finalZoom }}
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
            {cells.map((cell) => {
              const f = cell.type
              const isSelected = selected && selected.key === cell.key
              return (
                <motion.figure
                  key={cell.key}
                  // fixed 176px box (w-44 h-44), center-anchored so worldX/worldY
                  // is the creature's centre relative to the viewport centre.
                  className="absolute w-44 h-44"
                  style={{
                    left: `${size.w / 2 + cell.worldX}px`,
                    top: `${size.h / 2 + cell.worldY}px`,
                    marginLeft: '-88px',
                    marginTop: '-88px',
                  }}
                  initial={{ opacity: 0, scale: 0 }}
                  animate={{ opacity: isSelected ? 0 : 1, scale: isSelected ? 0 : 1 }}
                  exit={{ opacity: 0, scale: 0 }}
                  transition={spring}
                  onPointerEnter={() => setHovered(cell.key)}
                  onPointerLeave={() => setHovered(null)}
                  onClick={() => { if (!moved.current) setSelected({ ...f, key: cell.key }) }}
                >
                  {f.video ? (
                    <HeroVideo
                      src={f.video}
                      mode={playMode}
                      dragging={dragging}
                      hovered={hovered === cell.key}
                      expand={playMode === 'auto'}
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
                        <span className="font-display font-bold text-xs">{f.name}</span>
                        <span className="font-display text-[9px] text-right text-dark-brown/70 mt-0.5">{f.personality}</span>
                      </motion.figcaption>
                    )}
                  </AnimatePresence>
                </motion.figure>
              )
            })}
          </AnimatePresence>
        </div>
      </motion.div>

      {/* Bottom toolbar */}
      <motion.div
        className="absolute bottom-6 left-1/2 -translate-x-1/2 z-40 flex items-stretch"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 2.0, ...spring }}
      >
        <button className="flex items-center gap-2 bg-dark-brown text-cream rounded-l-xl pl-3 pr-4 py-2.5">
          <span className="flex flex-col gap-1">
            <span className="w-4 h-0.5 bg-cream" /><span className="w-4 h-0.5 bg-cream" /><span className="w-4 h-0.5 bg-cream" />
          </span>
          <span className="text-sm font-medium">menu</span>
        </button>
        <button className="flex items-center gap-2 bg-white border border-dark-brown/15 rounded-r-xl pl-3 pr-4 py-2.5 -ml-px">
          <span className="text-dark-brown">⇅</span>
          <span className="text-sm font-medium text-dark-brown">filter</span>
        </button>
      </motion.div>

      {/* Drag hint */}
      <motion.div
        className="absolute bottom-8 right-8 z-40 flex items-center gap-2 text-sm font-medium text-dark-brown/50"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.2 }}
      >
        <span>✛</span> Drag to explore
      </motion.div>
    </motion.div>
  )
}

// Looping video for a familiar. Controlled play/pause: parks on frame 1 when it
// shouldn't play (idle in hover mode, or during a drag) and loops when it should.
function HeroVideo({ src, mode, dragging, hovered, expand, baseScale = 1.2 }) {
  const ref = useRef(null)

  useEffect(() => {
    const v = ref.current
    if (!v) return
    if (mode === 'auto') {
      v.loop = true
      if (!dragging) {
        v.play?.().catch(() => {})
      } else {
        v.pause?.()
      }
      return
    }
    // hover mode
    if (dragging) { v.pause?.(); return }
    if (hovered) {
      v.loop = true
      v.play?.().catch(() => {})
    } else {
      // mouse left: don't snap back — stop looping and let the current cycle
      // finish to the last frame (onEnded parks it on frame 1).
      v.loop = false
      if (!v.paused) v.play?.().catch(() => {})
    }
  }, [mode, dragging, hovered])

  const onEnded = () => {
    const v = ref.current
    if (!v) return
    v.pause?.()
    try { v.currentTime = 0 } catch (e) { /* ignore */ }
  }

  return (
    <motion.video
      ref={ref}
      src={src}
      muted
      playsInline
      preload="auto"
      draggable={false}
      onEnded={onEnded}
      initial={{ scale: baseScale }}
      animate={{ scale: baseScale }}
      whileHover={expand ? { scale: baseScale * 1.12 } : undefined}
      transition={spring}
      style={{ willChange: 'transform' }}
      className="w-44 h-44 object-contain cursor-pointer"
    />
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
      className="relative flex flex-col items-center select-none"
    >
      <img
        src={frames[index]}
        alt={alt}
        draggable={false}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerEnter={(e) => setCursor({ x: e.clientX, y: e.clientY, show: true })}
        onPointerLeave={(e) => { setCursor((c) => ({ ...c, show: false })); endDrag(e) }}
        className="max-h-[75vh] w-auto object-contain cursor-none touch-none"
      />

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
    <>
      {/* Close button on the divider */}
      <motion.button
        onClick={onClose}
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        transition={{ delay: 0.5 }}
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-12 h-12 bg-white border border-dark-brown/15 flex items-center justify-center text-dark-brown text-xl hover:bg-cream transition-colors"
      >
        ✕
      </motion.button>

      <motion.aside
        initial={{ x: '-100%' }}
        animate={{ x: 0 }}
        exit={{ x: '-100%' }}
        transition={{ type: 'spring', stiffness: 200, damping: 30, delay: 0.35 }}
        style={{ backgroundColor: '#F6F6EF' }}
        className="absolute top-0 left-0 z-40 w-1/2 h-full bg-white border-r border-dark-brown/10 shadow-2xl px-10 py-20 flex flex-col"
      >
        <h1 className="relative z-10 font-display font-medium text-dark-brown text-6xl md:text-7xl leading-none mb-4">
          {familiar.name}
        </h1>

        <div className="flex-1 flex items-center gap-8 min-h-0">
          {/* Thumbnails */}
          <div className="flex flex-col gap-3">
            {familiarTypes.map((t) => (
              <div
                key={t.name}
                className={`w-16 h-16 rounded-xl border bg-white flex items-center justify-center ${
                  t.name === familiar.name ? 'border-dark-brown' : 'border-dark-brown/15'
                }`}
              >
                <img src={t.img} alt={t.name} className="w-12 h-12 object-contain" />
              </div>
            ))}
          </div>
          {/* Hero — interactive 360 spin if frames exist, else static image */}
          <div className="flex-1 flex items-center justify-center min-w-0">
            {familiar.frames?.length ? (
              <Spin360 frames={familiar.frames} alt={familiar.name} />
            ) : (
              <motion.img
                src={familiar.img}
                alt={familiar.name}
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.2, ...spring }}
                className="max-h-[50vh] w-auto object-contain drop-shadow-2xl"
              />
            )}
          </div>
        </div>

        <div className="relative z-10 mt-6">
          <p className="text-sm text-dark-brown/60 max-w-md leading-relaxed mb-4">{familiar.detail}</p>
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-dark-brown">{familiar.spec}</span>
            <button className="flex items-center gap-2 bg-dark-brown text-cream rounded-xl px-5 py-3 text-sm font-medium hover:bg-deep-brown transition-colors">
              explore collection <span>→</span>
            </button>
          </div>
        </div>
      </motion.aside>
    </>
  )
}

function GridView({ onExperience }) {
  return (
    <motion.div
      className="absolute inset-0 z-20 overflow-y-auto bg-cream px-8 pb-20"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      {/* Toolbar */}
      <div className="sticky top-0 pt-6 flex justify-center z-10">
        <button
          onClick={onExperience}
          className="flex items-center gap-3 bg-white border border-dark-brown/15 rounded-xl px-2 py-2 shadow-sm"
        >
          <span className="grid grid-cols-3 gap-0.5 w-8 h-8 place-content-center px-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <span key={i} className="w-1 h-1 rounded-full bg-dark-brown" />
            ))}
          </span>
          <span className="text-sm font-medium text-dark-brown pr-3">experience view</span>
        </button>
      </div>

      {/* Title */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="max-w-5xl pt-10 pb-12"
      >
        <h1 className="font-display font-medium text-dark-brown text-6xl md:text-8xl leading-[0.95] mb-6">
          Explore the<br />Familiar collection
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
            className="group aspect-square rounded-3xl border border-dark-brown/10 bg-white flex flex-col items-center justify-center p-8 hover:shadow-lg transition-shadow cursor-pointer"
          >
            <img
              src={t.img}
              alt={t.name}
              className="w-2/3 h-2/3 object-contain drop-shadow-xl group-hover:scale-105 transition-transform"
            />
            <div className="text-center mt-4">
              <p className="font-display font-medium text-dark-brown text-lg">{t.name}</p>
              <p className="text-sm text-dark-brown/50">{t.collection}</p>
            </div>
          </motion.div>
        ))}
      </div>
    </motion.div>
  )
}

// ─── TEMP: floating, collapsible tuning panel ────────────────────────────────
function TempControlPanel({ finalZoom, setFinalZoom, spacing, setSpacing, diagonalDeg, setDiagonalDeg, jitterX, setJitterX, jitterY, setJitterY, playMode, setPlayMode, videoScale, setVideoScale, videoAdjust, setVideoAdjust, labelIso, setLabelIso, labelPos, setLabelPos }) {
  const [collapsed, setCollapsed] = useState(false)

  const rows = [
    { label: 'Final zoom', value: finalZoom, set: setFinalZoom, min: 0.8, max: 2.5, step: 0.05, fmt: (v) => v.toFixed(2) + '×' },
    { label: 'Spacing', value: spacing, set: setSpacing, min: 0.5, max: 2.0, step: 0.05, fmt: (v) => v.toFixed(2) + '×' },
    { label: 'Diagonal', value: diagonalDeg, set: setDiagonalDeg, min: 0, max: 45, step: 1, fmt: (v) => v + '°' },
    { label: 'Jitter X', value: jitterX, set: setJitterX, min: 0, max: 10, step: 0.5, fmt: (v) => v.toFixed(1) },
    { label: 'Jitter Y', value: jitterY, set: setJitterY, min: 0, max: 10, step: 0.5, fmt: (v) => v.toFixed(1) },
    { label: 'Video size', value: videoScale, set: setVideoScale, min: 0.8, max: 3, step: 0.05, fmt: (v) => v.toFixed(2) + '×' },
    { label: 'Iso angle', value: labelIso, set: setLabelIso, min: -60, max: 20, step: 1, fmt: (v) => v + '°' },
  ]

  return (
    <div
      style={{
        position: 'fixed', top: 12, right: 12, zIndex: 9999,
        width: 240, borderRadius: 12,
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
          width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: collapsed ? '12px 16px' : '14px 16px 10px', border: 'none', background: 'transparent',
          color: 'inherit', cursor: 'pointer',
          fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', fontSize: 10, opacity: 0.7,
        }}
      >
        <span>Layout controls · temp</span>
        <span style={{ fontSize: 12, opacity: 0.9 }}>{collapsed ? '▸' : '▾'}</span>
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
