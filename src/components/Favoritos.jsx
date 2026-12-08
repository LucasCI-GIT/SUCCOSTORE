
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import ProductCard from './ProductCard';

function Favoritos({
  usuario,
  sistemaFavoritos,
  agregarAlCarrito,
}) {
  const [resultado, setResultado] = useState(null);
  const [recarga, setRecarga] = useState(0);

  const usuarioId = usuario?.id ?? null;

  const favoritos = sistemaFavoritos?.favoritos ?? [];
  const cargandoFavoritos =
    sistemaFavoritos?.cargandoFavoritos ?? false;

  const errorFavoritos =
    sistemaFavoritos?.errorFavoritos ?? '';

  const claveFavoritos = favoritos.join(',');

  useEffect(() => {
    let activo = true;

    async function cargarProductos() {
      try {
        const ids = claveFavoritos.split(',');

        const { data, error } = await supabase
          .from('publicaciones')
          .select(
            'id, titulo, descripcion, categoria, precio, imagen_url'
          )
          .in('id', ids);

        if (!activo) return;

        if (error) throw error;

        const productos = data.map((publicacion) => ({
          ...publicacion,
          nombre: publicacion.titulo,
          precio: Number(publicacion.precio),
          emoji: '🎨',
        }));

        // Mantener el orden de los favoritos
        productos.sort(
          (a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)
        );

        setResultado({
          usuarioId,
          claveFavoritos,
          recarga,
          productos,
          error: '',
        });
      } catch (error) {
        if (!activo) return;

        console.error('Error al cargar productos favoritos:', error);

        setResultado({
          usuarioId,
          claveFavoritos,
          recarga,
          productos: [],
          error: 'No se pudieron cargar tus productos favoritos.',
        });
      }
    }

    if (
      usuarioId &&
      claveFavoritos &&
      !cargandoFavoritos
    ) {
      cargarProductos();
    }

    return () => {
      activo = false;
    };
  }, [
    usuarioId,
    claveFavoritos,
    cargandoFavoritos,
    recarga,
  ]);

  const resultadoActual =
    resultado?.usuarioId === usuarioId &&
    resultado?.claveFavoritos === claveFavoritos &&
    resultado?.recarga === recarga;

  const productos =
    resultadoActual && claveFavoritos
      ? resultado.productos
      : [];

  const errorProductos =
    resultadoActual ? resultado.error : '';

  const cargando =
    cargandoFavoritos ||
    (Boolean(claveFavoritos) && !resultadoActual);

  function reintentar() {
    sistemaFavoritos?.recargarFavoritos();
    setRecarga((actual) => actual + 1);
  }

  return (
    <section className="container py-5">

      {/* Encabezado */}
      <div className="mb-4">
        <h1 className="fw-bold mb-2">
          <span className="text-danger me-2">♥</span>
          Mis favoritos
        </h1>

        <p className="text-secondary">
          Todos tus productos favoritos en un solo lugar.
        </p>
      </div>

      {/* Usuario sin sesión */}
      {!usuario ? (
        <div className="card border-0 shadow-sm rounded-4 p-5 text-center">

          <div className="display-3 mb-3">🔒</div>

          <h3 className="fw-bold">
            Inicia sesión
          </h3>

          <p className="text-secondary">
            Inicia sesión con Google para consultar
            y guardar tus productos favoritos.
          </p>

          <Link
            to="/explorar"
            className="btn btn-primary rounded-pill mx-auto px-4"
          >
            Explorar productos
          </Link>

        </div>
      ) : !sistemaFavoritos ? (
        <div className="alert alert-warning">
          El sistema de favoritos no está disponible.
        </div>
      ) : cargando ? (
        <div className="text-center py-5">

          <div
            className="spinner-border text-primary"
            role="status"
          >
            <span className="visually-hidden">
              Cargando...
            </span>
          </div>

          <p className="text-secondary mt-3">
            Cargando tus favoritos...
          </p>

        </div>
      ) : errorFavoritos || errorProductos ? (
        <div className="alert alert-danger">

          <p className="mb-3">
            {errorFavoritos || errorProductos}
          </p>

          <button
            type="button"
            className="btn btn-outline-danger rounded-pill"
            onClick={reintentar}
          >
            Reintentar
          </button>

        </div>
      ) : productos.length === 0 ? (
        <div className="card border-0 shadow-sm rounded-4 p-5 text-center">

          <div className="display-2 text-danger mb-3">
            ♡
          </div>

          <h3 className="fw-bold">
            Aún no tienes favoritos
          </h3>

          <p className="text-secondary mb-4">
            Explora el catálogo y guarda los productos
            que más te gusten.
          </p>

          <Link
            to="/explorar"
            className="btn btn-primary rounded-pill mx-auto px-4"
          >
            Explorar productos
          </Link>

        </div>
      ) : (
        <>
          {/* Cantidad de favoritos */}
          <p className="text-secondary mb-4">
            {productos.length}{' '}
            {productos.length === 1
              ? 'producto guardado'
              : 'productos guardados'}
          </p>

{/* Productos favoritos */}
<div className="row g-4">
  {productos.map((producto) => (
    <ProductCard
      key={producto.id}
      producto={producto}
      agregarAlCarrito={agregarAlCarrito}
      sistemaFavoritos={sistemaFavoritos}
    />
  ))}
</div>

        </>
      )}
    </section>
  );
}

export default Favoritos;
