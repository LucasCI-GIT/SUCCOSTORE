
import { useState, useEffect } from 'react';

function ProductCard({ producto, agregarAlCarrito }) {
  const [errorImagen, setErrorImagen] = useState(false);

  // Reiniciar el estado si cambia la imagen
  useEffect(() => {
    setErrorImagen(false);
  }, [producto.imagen_url]);

  return (
    <div className="col-md-6 col-lg-4">
      <div className="card h-100 producto-card">

        {/* Imagen del producto */}
        <div
          className="producto-imagen overflow-hidden"
          style={{
            height: '220px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {producto.imagen_url && !errorImagen ? (
            <img
              src={producto.imagen_url}
              alt={producto.nombre}
              loading="lazy"
              onError={() => setErrorImagen(true)}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
              }}
            />
          ) : (
            <span>{producto.emoji || '🎨'}</span>
          )}
        </div>

        {/* Información */}
        <div className="card-body d-flex flex-column">

          <span className="badge bg-primary-subtle text-primary align-self-start mb-3 rounded-pill px-3 py-2">
            {producto.categoria}
          </span>

          <h5 className="card-title fw-semibold mb-3">
            {producto.nombre}
          </h5>

          <p className="fw-bold text-primary fs-5 mb-4">
            S/ {producto.precio.toFixed(2)}
          </p>

          <button
            type="button"
            className="btn btn-primary rounded-pill w-100 mt-auto py-2 fw-semibold"
            onClick={() => agregarAlCarrito(producto)}
          >
            🛒 Agregar al carrito
          </button>

        </div>
      </div>
    </div>
  );
}

export default ProductCard;
