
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

function ProductCard({
  producto,
  agregarAlCarrito,
  sistemaFavoritos,
}) {
  const rutaProducto = `/producto/${producto.id}`;

  const [aviso, setAviso] = useState('');

  // Comprobar si el producto está en favoritos
  const esFavorito =
    sistemaFavoritos?.esFavorito(producto.id) ?? false;

  const procesando =
    sistemaFavoritos?.procesandoFavorito === producto.id;

  const bloqueado =
    !sistemaFavoritos ||
    sistemaFavoritos.cargandoFavoritos ||
    Boolean(sistemaFavoritos.procesandoFavorito);

  // Agregar o eliminar de favoritos
  async function manejarFavorito() {
    if (bloqueado) return;

    setAviso('');

    const resultado =
      await sistemaFavoritos.alternarFavorito(producto.id);

    if (!resultado.ok) {
      setAviso(resultado.mensaje);
    }
  }

  return (
    <div className="col-md-6 col-lg-4">
      <div className="card h-100 producto-card">

        {/* Imagen y botón de favoritos */}
        <div className="position-relative">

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

          {/* Botón de favoritos */}
          <button
            type="button"
            className="btn btn-light rounded-circle shadow-sm position-absolute top-0 end-0 m-3 d-flex align-items-center justify-content-center"
            style={{
              width: '42px',
              height: '42px',
            }}
            onClick={manejarFavorito}
            disabled={bloqueado}
            aria-pressed={esFavorito}
            aria-label={
              esFavorito
                ? 'Eliminar de favoritos'
                : 'Agregar a favoritos'
            }
            title={
              esFavorito
                ? 'Eliminar de favoritos'
                : 'Agregar a favoritos'
            }
          >
            {procesando ? (
              <span
                className="spinner-border spinner-border-sm text-danger"
                role="status"
                aria-label="Actualizando favorito"
              />
            ) : (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill={esFavorito ? '#dc3545' : 'none'}
                stroke={esFavorito ? '#dc3545' : '#6c757d'}
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
            )}
          </button>

        </div>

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

          {/* Aviso de favoritos */}
          {aviso && (
            <div
              className="alert alert-warning small py-2 mb-3"
              role="alert"
            >
              {aviso}
            </div>
          )}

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
