export default function Navbar({ cartCount, onCartClick }) {
  return (
    <nav className="sticky top-0 z-50 bg-cream border-b border-gold/30 shadow-sm">
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
        <img src="/fm&m-logo.png" alt="Familiar Machines & Magic" className="h-9 w-auto" />

        <button
          onClick={onCartClick}
          className="relative flex items-center gap-2 px-5 py-2 bg-dark-brown text-cream rounded-full text-sm font-semibold hover:bg-deep-brown transition-colors"
        >
          Cart
          {cartCount > 0 && (
            <span className="bg-coral text-dark-brown text-xs font-black rounded-full w-5 h-5 flex items-center justify-center">
              {cartCount}
            </span>
          )}
        </button>
      </div>
    </nav>
  )
}
