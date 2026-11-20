function ProductCard({ producto, agregarAlCarrito }) {
  return (
    <div className="col-md-6 col-lg-4">
      <div className="card h-100 shadow-sm producto-card">
        <div className="producto-imagen">
          {producto.emoji}
        </div>

        <div className="card-body">
          <span className="badge bg-secondary mb-2">
            {producto.categoria}
          </span>

          <h5 className="card-title">{producto.nombre}</h5>

          <p className="fw-bold text-primary">
            S/ {producto.precio.toFixed(2)}
          </p>

          <button
            className="btn btn-primary w-100"
            onClick={() => agregarAlCarrito(producto)}
          >
            Agregar al carrito
          </button>
        </div>
      </div>
    </div>
  );
}

export default ProductCard;
