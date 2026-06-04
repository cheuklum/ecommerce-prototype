import { useState, useRef, useCallback } from 'react'
import { familiars } from './data/familiars'

export default function App() {
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [dragging, setDragging] = useState(false)
  const [hasMoved, setHasMoved] = useState(false)
  const start = useRef({ x: 0, y: 0 })
  const origin = useRef({ x: 0, y: 0 })

  const onPointerDown = useCallback((e) => {
    setDragging(true)
    setHasMoved(false)
    start.current = { x: e.clientX, y: e.clientY }
    origin.current = { ...offset }
  }, [offset])

  const onPointerMove = useCallback((e) => {
    if (!dragging) return
    const dx = e.clientX - start.current.x
    const dy = e.clientY - start.current.y
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) setHasMoved(true)
    setOffset({ x: origin.current.x + dx, y: origin.current.y + dy })
  }, [dragging])

  const onPointerUp = useCallback(() => setDragging(false), [])

  const reset = () => setOffset({ x: 0, y: 0 })

  return (
    <div className="h-screen w-screen overflow-hidden bg-cream relative select-none">
      {/* Header */}
      <header className="absolute top-0 inset-x-0 z-30 flex items-center justify-between px-8 py-6">
        <img src="/fm&m-logo.png" alt="Familiar Machines & Magic" className="h-8 w-auto" />
        <nav className="flex items-center gap-8 text-sm font-medium text-dark-brown">
          <a href="#" className="hover:text-coral transition-colors">collection</a>
          <a href="#" className="hover:text-coral transition-colors">about</a>
          <a href="#" className="hover:text-coral transition-colors">contact</a>
        </nav>
      </header>

      {/* Hero copy */}
      <div className="absolute top-1/2 left-8 md:left-16 -translate-y-1/2 z-20 max-w-md pointer-events-none">
        <p className="font-display font-medium text-dark-brown text-2xl md:text-3xl leading-snug mb-6">
          Our companions are designed to engage all of the senses. Soft textures and lifelike warmth turn every quiet moment into one worth keeping.
        </p>
        <div className="flex gap-3 pointer-events-auto">
          <button className="px-6 py-2.5 bg-dark-brown text-cream rounded-full text-sm font-medium hover:bg-deep-brown transition-colors">
            buy a familiar
          </button>
          <button className="px-6 py-2.5 border border-dark-brown/30 text-dark-brown rounded-full text-sm font-medium hover:bg-dark-brown/5 transition-colors">
            explore collection
          </button>
        </div>
      </div>

      {/* Draggable gallery */}
      <div
        className={`absolute inset-0 z-10 ${dragging ? 'cursor-grabbing' : 'cursor-grab'}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
      >
        <div
          className="absolute"
          style={{
            width: '200%',
            height: '200%',
            left: '-50%',
            top: '-50%',
            transform: `translate(${offset.x}px, ${offset.y}px)`,
            transition: dragging ? 'none' : 'transform 0.4s cubic-bezier(0.22,1,0.36,1)',
          }}
        >
          {familiars.map((f) => (
            <figure
              key={f.id}
              className="absolute group"
              style={{ left: `${f.x}%`, top: `${f.y}%`, transform: `rotate(${f.r}deg) scale(${f.s})` }}
            >
              <img
                src={f.img}
                alt={f.name}
                draggable={false}
                className="w-40 h-40 object-contain drop-shadow-xl pointer-events-none transition-transform duration-300 group-hover:scale-110"
              />
              <figcaption className="text-center mt-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <span className="block text-sm font-medium text-dark-brown">{f.name}</span>
                <span className="block text-xs text-dark-brown/50">{f.edition}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>

      {/* Footer controls */}
      <div className="absolute bottom-0 inset-x-0 z-30 flex items-center justify-between px-8 py-6 pointer-events-none">
        <span className="text-sm font-medium text-dark-brown/60">{familiars.length} Familiars</span>
        <div className="flex items-center gap-4 pointer-events-auto">
          <span className="text-xs text-dark-brown/40 hidden md:inline">drag to explore</span>
          <button
            onClick={reset}
            className="px-5 py-2 border border-dark-brown/20 text-dark-brown rounded-full text-sm font-medium hover:bg-dark-brown/5 transition-colors"
          >
            reset
          </button>
        </div>
      </div>
    </div>
  )
}
