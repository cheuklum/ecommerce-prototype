export default function ProductCard({ product, onAddToCart }) {
  return (
    <div className="bg-white rounded-3xl overflow-hidden border border-gold/20 hover:shadow-lg hover:shadow-coral/10 transition-all duration-300 flex flex-col">
      <div className="aspect-square overflow-hidden bg-brand-yellow/20">
        <img
          src={product.image}
          alt={product.name}
          className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
        />
      </div>
      <div className="p-5 flex flex-col flex-1">
        <span className="text-xs font-semibold text-coral uppercase tracking-widest">{product.category}</span>
        <h3 className="font-display font-medium text-dark-brown text-lg mt-1 leading-snug">{product.name}</h3>
        <p className="text-sm text-dark-brown/60 mt-1 flex-1 leading-relaxed">{product.description}</p>
        <div className="flex items-center gap-1 mt-3">
          <span className="text-coral text-sm">★</span>
          <span className="text-sm font-semibold text-dark-brown">{product.rating}</span>
          <span className="text-sm text-dark-brown/40">({product.reviews})</span>
        </div>
        <div className="flex items-center justify-between mt-4">
          <span className="text-xl font-black text-dark-brown">
            {product.price % 1 === 0 ? `$${product.price.toFixed(0)}` : `$${product.price}`}
            {product.category === 'Care Plans' && <span className="text-sm font-semibold text-dark-brown/50">/mo</span>}
          </span>
          <button
            onClick={() => onAddToCart(product)}
            className="px-5 py-2 bg-coral text-white text-sm font-bold rounded-full hover:bg-dark-brown active:scale-95 transition-all duration-200"
          >
            Add to Cart
          </button>
        </div>
      </div>
    </div>
  )
}
