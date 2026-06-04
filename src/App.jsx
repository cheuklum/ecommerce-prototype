import { useState, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { familiars, familiarTypes } from './data/familiars'

const spring = { type: 'spring', stiffness: 260, damping: 22 }

export default function App() {
  const [view, setView] = useState('experience') // 'experience' | 'grid'
  const [selected, setSelected] = useState(null)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [dragging, setDragging] = useState(false)
  const start = useRef({ x: 0, y: 0 })
  const origin = useRef({ x: 0, y: 0 })
  const moved = useRef(false)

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
    </div>
  )
}

function ExperienceView({ offset, dragging, selected, setSelected, moved, onPointerDown, onPointerMove, onPointerUp, onGrid }) {
  const [hovered, setHovered] = useState(null)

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
        animate={{ scale: [0.78, 0.78, 1.5] }}
        transition={{ duration: 3.6, times: [0, 0.55, 1], ease: [0.22, 1, 0.36, 1] }}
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
              style={{ left: `${f.x}%`, top: `${f.y}%` }}
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: selected && selected.id === f.id ? 0 : 1, scale: selected && selected.id === f.id ? 0 : f.s }}
              transition={selected && selected.id === f.id ? { ...spring } : { delay: 0.4 + i * 0.06, ...spring }}
              onPointerEnter={() => setHovered(f.id)}
              onPointerLeave={() => setHovered(null)}
              onClick={() => { if (!moved.current) setSelected(f) }}
            >
              <motion.img
                src={f.img}
                alt={f.name}
                draggable={false}
                style={{ rotate: f.r }}
                whileHover={{ scale: 1.12 }}
                transition={spring}
                className="w-44 h-44 object-contain drop-shadow-xl cursor-pointer"
              />
              {/* Isometric ground label */}
              <AnimatePresence>
                {hovered === f.id && !selected && (
                  <motion.figcaption
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="absolute whitespace-nowrap pointer-events-none text-dark-brown flex items-baseline gap-2"
                    style={{ left: '-3.5rem', top: '104%', transform: 'rotate(-26deg) skewX(18deg)', transformOrigin: 'left top' }}
                  >
                    <span className="font-display font-bold text-2xl leading-none">{f.name}</span>
                    <span className="font-display text-lg leading-none text-dark-brown/70">Breed</span>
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
        <h1 className="font-display font-medium text-dark-brown text-6xl md:text-7xl leading-none mb-4">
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
          {/* Hero image */}
          <div className="flex-1 flex items-center justify-center">
            <motion.img
              src={familiar.img}
              alt={familiar.name}
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.2, ...spring }}
              className="max-h-[50vh] w-auto object-contain drop-shadow-2xl"
            />
          </div>
        </div>

        <div className="mt-6">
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
