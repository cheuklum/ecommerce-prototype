import { useState } from 'react'
import Navbar from './components/Navbar'
import ProductCard from './components/ProductCard'
import CartDrawer from './components/CartDrawer'
import { products, categories } from './data/products'

export default function App() {
  const [cart, setCart] = useState([])
  const [cartOpen, setCartOpen] = useState(false)
  const [activeCategory, setActiveCategory] = useState('All')
  const [search, setSearch] = useState('')

  const filtered = products.filter((p) => {
    const matchesCategory = activeCategory === 'All' || p.category === activeCategory
    const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase())
    return matchesCategory && matchesSearch
  })

  function addToCart(product) {
    setCart((prev) => {
      const existing = prev.find((i) => i.id === product.id)
      if (existing) return prev.map((i) => i.id === product.id ? { ...i, qty: i.qty + 1 } : i)
      return [...prev, { ...product, qty: 1 }]
    })
    setCartOpen(true)
  }

  function removeFromCart(id) {
    setCart((prev) => prev.filter((i) => i.id !== id))
  }

  function updateQty(id, qty) {
    if (qty <= 0) return removeFromCart(id)
    setCart((prev) => prev.map((i) => i.id === id ? { ...i, qty } : i))
  }

  const cartCount = cart.reduce((sum, i) => sum + i.qty, 0)

  return (
    <div className="min-h-screen bg-cream">
      <Navbar cartCount={cartCount} onCartClick={() => setCartOpen(true)} />

      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-coral via-[#FF9E70] to-[#471F1D] text-cream">
        <div className="max-w-6xl mx-auto px-6 py-24 text-center relative z-10">
          <p className="text-sm font-bold uppercase tracking-[0.25em] text-cream/70 mb-4">Version 01 — Now Available</p>
          <h1 className="font-display font-medium text-5xl md:text-7xl leading-tight mb-6">
            The smartest thing our<br />
            <span className="font-script text-brand-yellow text-6xl md:text-8xl">intelligence</span>
            <br />does is care.
          </h1>
          <p className="text-cream/80 text-lg max-w-xl mx-auto mb-10 font-medium leading-relaxed">
            Familiars are AI companions built around your routines — picking up on the small things, getting better over time, like family.
          </p>
          <div className="flex flex-wrap gap-4 justify-center">
            <button
              onClick={() => document.getElementById('shop').scrollIntoView({ behavior: 'smooth' })}
              className="px-8 py-3 bg-cream text-dark-brown rounded-full font-black text-sm hover:bg-brand-yellow transition-colors"
            >
              Shop Now
            </button>
            <button className="px-8 py-3 border-2 border-cream/50 text-cream rounded-full font-bold text-sm hover:bg-cream/10 transition-colors">
              Join the Waitlist
            </button>
          </div>
        </div>
        {/* Decorative blobs */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-brand-yellow/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-deep-brown/20 rounded-full blur-2xl translate-y-1/3 -translate-x-1/4" />
      </section>

      {/* Value props */}
      <section className="bg-dark-brown text-cream py-10">
        <div className="max-w-6xl mx-auto px-6 grid grid-cols-1 sm:grid-cols-3 gap-8 text-center">
          {[
            { label: 'Emotional Awareness', desc: 'Responds to your tone, body language, and daily patterns.' },
            { label: 'Built Around You', desc: 'Learns your routines and gets better at knowing what you need.' },
            { label: 'Always There', desc: 'A gentle nudge, quiet company, or just a tail wiggle.' },
          ].map((item) => (
            <div key={item.label}>
              <p className="font-display font-medium text-coral text-base uppercase tracking-wide mb-1">{item.label}</p>
              <p className="text-cream/60 text-sm leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Shop */}
      <main id="shop" className="max-w-6xl mx-auto px-6 py-16">
        <div className="mb-10">
          <h2 className="font-display font-medium text-dark-brown text-3xl mb-1">Shop Familiars</h2>
          <p className="text-dark-brown/50 font-medium">Companions, accessories, and care plans.</p>
        </div>

        {/* Search + Filter */}
        <div className="flex flex-col sm:flex-row gap-4 mb-8">
          <input
            type="text"
            placeholder="Search..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 px-5 py-2.5 rounded-full border border-gold/30 bg-white focus:outline-none focus:ring-2 focus:ring-coral/40 text-sm text-dark-brown placeholder-dark-brown/30 font-medium"
          />
          <div className="flex gap-2 flex-wrap">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-4 py-2 rounded-full text-sm font-bold transition-colors ${
                  activeCategory === cat
                    ? 'bg-dark-brown text-cream'
                    : 'bg-white border border-gold/30 text-dark-brown/60 hover:bg-brand-yellow/30'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <p className="text-center text-dark-brown/30 py-20 font-semibold">No products found.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((product) => (
              <ProductCard key={product.id} product={product} onAddToCart={addToCart} />
            ))}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-gold/20 py-10 text-center">
        <p className="font-display font-medium text-dark-brown text-sm mb-1">Familiar Machines & Magic™</p>
        <p className="text-dark-brown/40 text-xs font-medium">The future we deserve is caring.</p>
      </footer>

      {cartOpen && (
        <CartDrawer
          cart={cart}
          onClose={() => setCartOpen(false)}
          onRemove={removeFromCart}
          onUpdateQty={updateQty}
        />
      )}
    </div>
  )
}
