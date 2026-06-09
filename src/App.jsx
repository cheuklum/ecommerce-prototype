import { useState, useRef, useCallback, useMemo, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { familiarTypes } from './data/familiars'

const spring = { type: 'spring', stiffness: 260, damping: 22 }

// ─── TEMP: procedural layout for the control panel ──────────────────────────
// Deterministic pseudo-random in [0,1] so jitter stays stable per cell.
function tempRand(i, salt) {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453
  return x - Math.floor(x)
}

// 5×5 grid sheared about center by `diagonalDeg`; `spacing` scales the gap;
// jitter is split x/y; type is a balanced, shuffled mix (no diagonal stripes).
// The center cell (hero) is pinned to exactly (50,50) so — combined with the
// center-anchored figures in ExperienceView — it lands dead-center after zoom.
function buildTempPositions({ diagonalDeg, spacing, jitterX, jitterY }) {
  const cols = 5, rows = 5
  const gap = 20
  const cx = (cols - 1) / 2, cy = (rows - 1) / 2
  const slope = Math.tan((diagonalDeg * Math.PI) / 180)
  const N = cols * rows
  // hero is the lead familiar (Ember); others cycle through all types
  const heroType = Math.max(0, familiarTypes.findIndex((f) => f.lead))
  const pool = Array.from({ length: N }, (_, k) => k % familiarTypes.length)
  for (let k = N - 1; k > 0; k--) {
    const j = Math.floor(tempRand(k, 5) * (k + 1))
    const tmp = pool[k]; pool[k] = pool[j]; pool[j] = tmp
  }
  const out = []
  let i = 0
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const hero = c === 2 && r === 2
      const baseX = 50 + (c - cx) * gap * spacing
      const baseY = 50 + (r - cy) * gap * spacing
      const shear = slope * (baseY - 50)
      out.push({
        x: hero ? 50 : baseX + shear + (tempRand(i, 1) * 2 - 1) * jitterX,
        y: hero ? 50 : baseY + (tempRand(i, 2) * 2 - 1) * jitterY,
        s: 1.0 + tempRand(i, 3) * 0.2,
        r: (tempRand(i, 4) * 2 - 1) * 6,
        t: hero ? heroType : pool[i],
        hero,
      })
      i++
    }
  }
  return out
}
// ─── /TEMP ───────────────────────────────────────────────────────────────────

export default function App() {
  const [view, setView] = useState('experience') // 'experience' | 'grid'
  const [selected, setSelected] = useState(null)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [dragging, setDragging] = useState(false)
  const start = useRef({ x: 0, y: 0 })
  const origin = useRef({ x: 0, y: 0 })
  const moved = useRef(false)

  // TEMP: live-tunable layout params (panel below) — defaults are the baked values
  const [finalZoom, setFinalZoom] = useState(1.55)
  const [spacing, setSpacing] = useState(0.9)
  const [diagonalDeg, setDiagonalDeg] = useState(26)
  const [jitterX, setJitterX] = useState(0.5)
  const [jitterY, setJitterY] = useState(2.0)
  const [playMode, setPlayMode] = useState('hover') // 'auto' | 'hover' — video playback
  const [videoScale, setVideoScale] = useState(1.5) // global size of the animated (video) familiars
  // per-familiar size multiplier (on top of videoScale), seeded from the data
  const [videoAdjust, setVideoAdjust] = useState(() =>
    Object.fromEntries(familiarTypes.map((t) => [t.name, t.videoScaleAdjust ?? 1]))
  )
  // isometric hover-label tuning — iso angle is shared; x/y offsets are per familiar
  const [labelIso, setLabelIso] = useState(-30) // rotation of the ground-plane text
  const [labelPos, setLabelPos] = useState(() =>
    Object.fromEntries(familiarTypes.map((t) => [t.name, { x: t.labelX ?? -28, y: t.labelY ?? 190 }]))
  )
  const positions = useMemo(
    () => buildTempPositions({ diagonalDeg, spacing, jitterX, jitterY }),
    [diagonalDeg, spacing, jitterX, jitterY]
  )
  const familiars = useMemo(
    () => positions.map((pos, i) => ({ id: i + 1, ...familiarTypes[pos.t], ...pos })),
    [positions]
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
            familiars={familiars}
            finalZoom={finalZoom}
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
        positions={positions}
      />
    </div>
  )
}

function ExperienceView({ familiars, finalZoom, playMode, videoScale, videoAdjust, labelIso, labelPos, offset, dragging, selected, setSelected, moved, onPointerDown, onPointerMove, onPointerUp, onGrid }) {
  const [hovered, setHovered] = useState(null)
  const [introDone, setIntroDone] = useState(false)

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

      {/* Draggable canvas — zoom-in intro */}
      <motion.div
        className={`absolute inset-0 z-10 ${dragging ? 'cursor-grabbing' : 'cursor-grab'}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
        initial={{ scale: 0.78 }}
        animate={{ scale: finalZoom }}
        // Intro: hold zoomed-out for 2s, then ease in to finalZoom. Once that
        // first run completes, switch to a snappy spring so live zoom-slider
        // tweaks respond immediately without replaying the 2s hold.
        transition={introDone
          ? { type: 'spring', stiffness: 140, damping: 24 }
          : { delay: 2, duration: 1.6, ease: [0.22, 1, 0.36, 1] }}
        onAnimationComplete={() => setIntroDone(true)}
      >
        <div
          className="absolute"
          style={{
            width: '155%', height: '155%', left: '-27.5%', top: '-27.5%',
            transform: `translate(${offset.x}px, ${offset.y}px)`,
            transition: dragging ? 'none' : 'transform 0.45s cubic-bezier(0.22,1,0.36,1)',
          }}
        >
          {familiars.map((f, i) => (
            <motion.figure
              key={f.id}
              className="absolute"
              // center-anchored (image is 176px → shift by half) so f.x/f.y is the
              // creature's center; the hero at (50,50) lands dead-center on zoom.
              style={{ left: `${f.x}%`, top: `${f.y}%`, marginLeft: '-88px', marginTop: '-88px' }}
              initial={{ opacity: 0, scale: 0 }}
              // figure pops to scale 1 (uniform); per-familiar size comes from the
              // video's baseScale, so every instance matches the layout-control size.
              animate={{ opacity: selected && selected.id === f.id ? 0 : 1, scale: selected && selected.id === f.id ? 0 : 1 }}
              transition={selected && selected.id === f.id ? { ...spring } : { delay: 0.4 + i * 0.06, ...spring }}
              onPointerEnter={() => setHovered(f.id)}
              onPointerLeave={() => setHovered(null)}
              onClick={() => { if (!moved.current) setSelected(f) }}
            >
              {f.video ? (
                // Every video-bearing familiar plays its looping stretch. Parked
                // on frame 1 whenever it shouldn't play (during the intro zoom and
                // idle in hover mode) so every transition into playback is
                // seamless. Paused during drags; expands on hover in auto mode.
                <HeroVideo
                  src={f.video}
                  mode={playMode}
                  introDone={introDone}
                  dragging={dragging}
                  hovered={hovered === f.id}
                  expand={playMode === 'auto'}
                  baseScale={videoScale * (videoAdjust[f.name] ?? 1)}
                />
              ) : (
                <motion.img
                  src={f.img}
                  alt={f.name}
                  draggable={false}
                  style={{ rotate: f.r }}
                  whileHover={{ scale: 1.12 }}
                  transition={spring}
                  className="w-44 h-44 object-contain drop-shadow-xl cursor-pointer"
                />
              )}
              {/* Isometric ground label */}
              <AnimatePresence>
                {hovered === f.id && !selected && (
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
          ))}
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

// Center-hero looping video. Controlled play/pause: stays on frame 1 whenever
// `playing` is false (during the intro zoom, or when not hovered in hover mode),
// and plays/loops when true. Scaled 1.2x but the 176px box is unchanged so the
// figure stays centered.
function HeroVideo({ src, mode, introDone, dragging, hovered, expand, baseScale = 1.2 }) {
  const ref = useRef(null)

  useEffect(() => {
    const v = ref.current
    if (!v) return
    if (mode === 'auto') {
      // loop once the intro zoom finishes; hold in place during drag; park on
      // frame 1 during the intro.
      v.loop = true
      if (introDone && !dragging) {
        v.play?.().catch(() => {})
      } else {
        v.pause?.()
        if (!introDone) { try { v.currentTime = 0 } catch (e) { /* not ready */ } }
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
      // finish to the last frame (onEnded parks it on frame 1). If already idle,
      // stay put.
      v.loop = false
      if (!v.paused) v.play?.().catch(() => {})
    }
  }, [mode, introDone, dragging, hovered])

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
function TempControlPanel({ finalZoom, setFinalZoom, spacing, setSpacing, diagonalDeg, setDiagonalDeg, jitterX, setJitterX, jitterY, setJitterY, playMode, setPlayMode, videoScale, setVideoScale, videoAdjust, setVideoAdjust, labelIso, setLabelIso, labelPos, setLabelPos, positions }) {
  const [collapsed, setCollapsed] = useState(false)
  const [copied, setCopied] = useState(false)

  const copyPositions = () => {
    const body = positions
      .map(
        (p) =>
          `  { x: ${p.x.toFixed(1)}, y: ${p.y.toFixed(1)}, s: ${p.s.toFixed(2)}, r: ${p.r.toFixed(0)}, t: ${p.t}${p.hero ? ', hero: true' : ''} },`
      )
      .join('\n')
    navigator.clipboard.writeText(`const positions = [\n${body}\n]`)
    setCopied(true)
    setTimeout(() => setCopied(false), 1200)
  }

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

          {/* hero video playback toggle */}
          <div style={{ marginBottom: 12 }}>
            <div style={{ marginBottom: 5 }}>Hero video</div>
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
          <div style={{ marginBottom: 12 }}>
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

          <button
            onClick={copyPositions}
            style={{
              width: '100%', marginTop: 2, padding: '7px 0', borderRadius: 8, border: 'none',
              background: copied ? '#81B29A' : '#E07A5F', color: '#fff', fontWeight: 600,
              fontSize: 12, cursor: 'pointer',
            }}
          >
            {copied ? 'Copied ✓' : 'Copy positions[]'}
          </button>
        </div>
      )}
    </div>
  )
}
// ─── /TEMP ───────────────────────────────────────────────────────────────────
