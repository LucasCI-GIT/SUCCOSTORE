
import { useState } from 'react';
import { Link } from 'react-router-dom';

function ImagenProducto({ producto }) {
  const [errorImagen, setErrorImagen] = useState(false);

  return (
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
  );
}

function ProductCard({ producto, agregarAlCarrito }) {
  const rutaProducto = `/producto/${producto.id}`;

  return (
    <div className="col-md-6 col-lg-4">
      <div className="card h-100 producto-card">

        {/* Imagen del producto */}
        <Link
          to={rutaProducto}
          className="text-decoration-none d-block"
          aria-label={`Ver detalles de ${producto.nombre}`}
        >
          <ImagenProducto
            key={producto.imagen_url || 'sin-imagen'}
            producto={producto}
          />
        </Link>

        {/* Información */}
        <div className="card-body d-flex flex-column">

          <span className="badge bg-primary-subtle text-primary align-self-start mb-3 rounded-pill px-3 py-2">
            {producto.categoria}
          </span>

          {/* Título del producto */}
          <h5 className="card-title fw-semibold mb-3">
            <Link
              to={rutaProducto}
              className="text-decoration-none text-body"
            >
              {producto.nombre}
            </Link>
          </h5>

          {/* Precio */}
          <p className="fw-bold text-primary fs-5 mb-4">
            S/ {producto.precio.toFixed(2)}
          </p>

          {/* Botones */}
          <div className="mt-auto d-grid gap-2">

            <Link
              to={rutaProducto}
              className="btn btn-outline-primary rounded-pill w-100 py-2 fw-semibold"
            >
              Ver detalles
            </Link>

            <button
              type="button"
              className="btn btn-primary rounded-pill w-100 py-2 fw-semibold"
              onClick={() => agregarAlCarrito(producto)}
            >
              🛒 Agregar al carrito
            </button>

          </div>

        </div>
      </div>
    </div>
  );
}

export default ProductCard;
