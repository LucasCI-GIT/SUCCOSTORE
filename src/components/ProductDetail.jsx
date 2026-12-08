
import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';

function ImagenDetalle({ producto }) {
  const [errorImagen, setErrorImagen] = useState(false);

  return (
    <div
      className="rounded-4 overflow-hidden d-flex align-items-center justify-content-center"
      style={{
        minHeight: '350px',
        background: 'linear-gradient(135deg, #eff6ff, #dbeafe)',
      }}
    >
      {producto.imagen_url && !errorImagen ? (
        <img
          src={producto.imagen_url}
          alt={producto.titulo}
          onError={() => setErrorImagen(true)}
          style={{
            width: '100%',
            maxHeight: '500px',
            objectFit: 'contain',
          }}
        />
      ) : (
        <span style={{ fontSize: '100px' }}>🎨</span>
      )}
    </div>
  );
}

function InformacionVendedor({ usuarioId }) {
  const [resultado, setResultado] = useState(null);

  useEffect(() => {
    let activo = true;

    async function cargarVendedor() {
      try {
        const { data, error } = await supabase
          .from('perfiles_publicos')
          .select('nombre_publico')
          .eq('id', usuarioId)
          .maybeSingle();

        if (!activo) return;

        if (error) throw error;

        setResultado({
          vendedor: data,
          error: false,
        });
      } catch (error) {
        if (!activo) return;

        console.error('Error al cargar vendedor:', error);

        setResultado({
          vendedor: null,
          error: true,
        });
      }
    }

    if (usuarioId) {
      cargarVendedor();
    }

    return () => {
      activo = false;
    };
  }, [usuarioId]);

  const cargando = Boolean(usuarioId) && resultado === null;

  const nombreVendedor =
    resultado?.vendedor?.nombre_publico?.trim() || '';

  return (
    <div className="bg-light rounded-4 p-3 mb-4">

      <div className="d-flex align-items-center gap-3">

        {/* Avatar público */}
        <div
          className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center flex-shrink-0"
          style={{
            width: '55px',
            height: '55px',
          }}
        >
          {nombreVendedor ? (
            <span className="fs-4 fw-bold">
              {nombreVendedor.charAt(0).toUpperCase()}
            </span>
          ) : (
            <i className="bi bi-person fs-3" />
          )}
        </div>

        {/* Información pública */}
        <div className="text-break">

          <p className="text-secondary small mb-1">
            Publicado por
          </p>

          {cargando ? (
            <span className="text-secondary small" role="status">
              Cargando vendedor...
            </span>
          ) : (
            <>
              <h6 className="fw-bold mb-1">
                {nombreVendedor || 'Vendedor de SUCCOSTORE'}
              </h6>

              <p className="text-secondary small mb-0">
                {resultado?.error
                  ? 'Información pública no disponible'
                  : nombreVendedor
                    ? 'Vendedor de SUCCOSTORE'
                    : 'Sin perfil público'}
              </p>
            </>
          )}

        </div>

      </div>
    </div>
  );
}

function ProductDetail({
  agregarAlCarrito,
  sistemaFavoritos,
}) {

  const { id } = useParams();

  const [resultado, setResultado] = useState(null);
  const [mensaje, setMensaje] = useState('');
  const [avisoFavorito, setAvisoFavorito] = useState(null);

  useEffect(() => {
    let activo = true;

    async function cargarProducto() {
      try {
        const { data, error } = await supabase
          .from('publicaciones')
          .select(
            'id, usuario_id, titulo, descripcion, categoria, precio, imagen_url'
          )
          .eq('id', id)
          .maybeSingle();

        if (!activo) return;

        if (error) throw error;

        setResultado({
          id,
          producto: data,
          error: '',
        });

      } catch (error) {
        if (!activo) return;

        console.error('Error al cargar producto:', error);

        setResultado({
          id,
          producto: null,
          error: 'No se pudo cargar el producto.',
        });
      }
    }

    cargarProducto();

    return () => {
      activo = false;
    };
  }, [id]);

  const cargando = resultado?.id !== id;
  const producto = cargando ? null : resultado.producto;
  const error = cargando ? '' : resultado.error;


// Estado del favorito
const esFavorito = producto
  ? sistemaFavoritos?.esFavorito(producto.id) ?? false
  : false;

const procesandoFavorito =
  sistemaFavoritos?.procesandoFavorito === producto?.id;

const favoritoBloqueado =
  !producto ||
  !sistemaFavoritos ||
  sistemaFavoritos.cargandoFavoritos ||
  Boolean(sistemaFavoritos.procesandoFavorito);

// Agregar o eliminar de favoritos
async function manejarFavorito() {
  if (favoritoBloqueado) return;

  setAvisoFavorito(null);

  const respuesta =
    await sistemaFavoritos.alternarFavorito(producto.id);

  setAvisoFavorito({
    id: producto.id,
    ok: respuesta.ok,
    mensaje: respuesta.mensaje,
  });
}


  function agregarProducto() {
    if (!producto) return;

    agregarAlCarrito({
      ...producto,
      nombre: producto.titulo,
      precio: Number(producto.precio),
      emoji: '🎨',
    });

    setMensaje(id);
  }

  return (
    <section className="container py-5">

      {/* Volver al catálogo */}
      <Link
        to="/explorar"
        className="btn btn-outline-secondary rounded-pill mb-4 px-4"
      >
        ← Volver al catálogo
      </Link>

      {/* Estado de carga */}
      {cargando && (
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
            Cargando producto...
          </p>
        </div>
      )}

      {/* Error de conexión */}
      {!cargando && error && (
        <div className="alert alert-danger">
          {error}
        </div>
      )}

      {/* Producto no encontrado */}
      {!cargando && !error && !producto && (
        <div className="card border-0 shadow-sm rounded-4 p-5 text-center">
          <div className="fs-1 mb-3">📦</div>

          <h3 className="fw-bold">
            Producto no encontrado
          </h3>

          <p className="text-secondary mb-0">
            Es posible que esta publicación haya sido eliminada.
          </p>
        </div>
      )}

      {/* Detalles del producto */}
      {!cargando && !error && producto && (
        <div className="card border-0 shadow-sm rounded-4 p-4 p-lg-5">

          <div className="row g-5 align-items-start">

            {/* Imagen */}
            <div className="col-lg-6">
              <ImagenDetalle
                key={producto.imagen_url || 'sin-imagen'}
                producto={producto}
              />
            </div>

            {/* Información */}
            <div className="col-lg-6">

              <span className="badge bg-primary-subtle text-primary rounded-pill px-3 py-2 mb-3">
                {producto.categoria}
              </span>

              <h1 className="fw-bold mb-3">
                {producto.titulo}
              </h1>

              <p className="text-secondary mb-4">
                📁 Producto digital
              </p>

              <h2 className="text-primary fw-bold mb-4">
                S/ {Number(producto.precio).toFixed(2)}
              </h2>

              {/* Información pública del vendedor */}
              <InformacionVendedor
                key={`${producto.id}-${producto.usuario_id}`}
                usuarioId={producto.usuario_id}
              />

              <hr className="my-4" />

              <h5 className="fw-bold mb-3">
                Descripción del producto
              </h5>

              <p
                className="text-secondary mb-4"
                style={{
                  whiteSpace: 'pre-wrap',
                  overflowWrap: 'anywhere',
                }}
              >
                {producto.descripcion}
              </p>

              {/* Agregar al carrito */}
              <button
                type="button"
                className="btn btn-primary btn-lg rounded-pill w-100 fw-semibold py-3"
                onClick={agregarProducto}
              >
                🛒 Agregar al carrito
              </button>

              {mensaje === id && (
                <div
                  className="alert alert-success mt-3"
                  role="status"
                >
                  ¡Producto agregado al carrito correctamente!
                </div>
              )}


{/* Botón de favoritos */}
<button
  type="button"
  className={`btn ${
    esFavorito
      ? 'btn-outline-danger'
      : 'btn-outline-secondary'
  } rounded-pill w-100 mt-3 py-3 fw-semibold d-flex align-items-center justify-content-center gap-2`}
  onClick={manejarFavorito}
  disabled={favoritoBloqueado}
  aria-pressed={esFavorito}
>
  {procesandoFavorito ? (
    <span
      className="spinner-border spinner-border-sm"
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
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
    </svg>
  )}

  {procesandoFavorito
    ? 'Actualizando...'
    : esFavorito
      ? 'Quitar de favoritos'
      : 'Guardar en favoritos'}
</button>

{/* Aviso de favoritos */}
{avisoFavorito?.id === producto.id && (
  <div
    className={`alert ${
      avisoFavorito.ok
        ? 'alert-success'
        : 'alert-warning'
    } mt-3`}
    role="status"
  >
    {avisoFavorito.mensaje}
  </div>
)}


              <Link
                to="/carrito"
                className="btn btn-outline-primary rounded-pill w-100 mt-3 py-2"
              >
                Ver mi carrito
              </Link>

            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default ProductDetail;