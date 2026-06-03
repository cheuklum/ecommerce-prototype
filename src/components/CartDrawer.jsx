export default function CartDrawer({ cart, onClose, onRemove, onUpdateQty }) {
  const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0)

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-dark-brown/20 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-sm bg-cream h-full shadow-2xl flex flex-col border-l border-gold/20">
        <div className="flex items-center justify-between px-6 py-5 border-b border-gold/20">
          <h2 className="font-display font-medium text-dark-brown text-lg">Your Cart</h2>
          <button onClick={onClose} className="text-dark-brown/40 hover:text-dark-brown text-2xl leading-none transition-colors">&times;</button>
        </div>

        {cart.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-3 text-dark-brown/40 px-6 text-center">
            <span className="text-5xl">🧡</span>
            <p className="font-semibold">Your cart is empty</p>
            <p className="text-sm">Add a Familiar to get started</p>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5">
            {cart.map((item) => (
              <div key={item.id} className="flex gap-3 items-center">
                <img src={item.image} alt={item.name} className="w-16 h-16 rounded-2xl object-cover bg-brand-yellow/20 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-dark-brown text-sm leading-snug truncate">{item.name}</p>
                  <p className="text-dark-brown/50 text-sm font-semibold">${item.price}</p>
                  <div className="flex items-center gap-2 mt-1.5">
                    <button
                      onClick={() => onUpdateQty(item.id, item.qty - 1)}
                      className="w-6 h-6 rounded-full border border-gold/40 text-sm flex items-center justify-center hover:bg-gold/20 text-dark-brown transition-colors"
                    >−</button>
                    <span className="text-sm font-bold text-dark-brown w-4 text-center">{item.qty}</span>
                    <button
                      onClick={() => onUpdateQty(item.id, item.qty + 1)}
                      className="w-6 h-6 rounded-full border border-gold/40 text-sm flex items-center justify-center hover:bg-gold/20 text-dark-brown transition-colors"
                    >+</button>
                  </div>
                </div>
                <button onClick={() => onRemove(item.id)} className="text-gold/60 hover:text-coral text-lg transition-colors flex-shrink-0">×</button>
              </div>
            ))}
          </div>
        )}

        <div className="px-6 py-5 border-t border-gold/20 space-y-3">
          <div className="flex justify-between text-sm font-semibold text-dark-brown/60">
            <span>Subtotal</span>
            <span>${total.toFixed(2)}</span>
          </div>
          <button
            disabled={cart.length === 0}
            className="w-full py-3 bg-dark-brown text-cream rounded-full font-black text-sm hover:bg-deep-brown disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            Checkout
          </button>
          <p className="text-center text-xs text-dark-brown/40 font-medium">The future we deserve is caring.</p>
        </div>
      </div>
    </div>
  )
}
