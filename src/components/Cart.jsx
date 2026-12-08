
import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';

function ImagenProducto({ producto }) {
  const [errorImagen, setErrorImagen] = useState(false);

  return (
    <div
      className="rounded-3 d-flex align-items-center justify-content-center flex-shrink-0 overflow-hidden"
      style={{
        width: '70px',
        height: '70px',
        background: 'linear-gradient(135deg, #eff6ff, #dbeafe)',
        fontSize: '30px'
      }}
    >
      {producto.imagen_url && !errorImagen ? (
        <img
          src={producto.imagen_url}
          alt={producto.nombre || producto.titulo}
          className="w-100 h-100"
          style={{ objectFit: 'cover' }}
          onError={() => setErrorImagen(true)}
        />
      ) : (
        producto.emoji || '🎨'
      )}
    </div>
  );
}

function Cart({
  carrito,
  quitarDelCarrito,
  vaciarCarrito,
  usuario
}) {
  const [revision, setRevision] = useState(null);
  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState('');
  const [pedido, setPedido] = useState(null);
  const [registroPendiente, setRegistroPendiente] =
    useState(false);

  const bloqueoCompra = useRef(false);

const entornoLocal =
  import.meta.env.DEV &&
  import.meta.env.MODE === 'testing' &&
  import.meta.env.VITE_SUPABASE_URL ===
    'http://127.0.0.1:54321';

const entornoDemo =
  import.meta.env.VITE_APP_DEMO === 'true' &&
  import.meta.env.VITE_SUPABASE_URL ===
    'https://rnraddjiyviegwyifzhr.supabase.co';

const comprasHabilitadas = entornoLocal || entornoDemo;

  const total = carrito.reduce(
    (suma, producto) => suma + Number(producto.precio),
    0
  );

  const firmaCarrito = JSON.stringify(
    carrito.map((producto) => producto.id)
  );

  const revisionValida =
    revision &&
    revision.usuarioId === usuario?.id &&
    revision.firma === firmaCarrito;

  const pedidoVisible =
    pedido && pedido.usuario_id === usuario?.id;

  function eliminarProducto(indice) {
    if (bloqueoCompra.current) return;

    quitarDelCarrito(indice);
    setRevision(null);
    setError('');
  }

  function limpiarCarrito() {
    if (bloqueoCompra.current) return;

    const confirmar = window.confirm(
      '¿Estás seguro de que deseas vaciar el carrito?'
    );

    if (confirmar) {
      vaciarCarrito();
      setRevision(null);
      setError('');
    }
  }

  async function obtenerProductosActualizados(ids) {
    const { data, error: errorConsulta } = await supabase
      .from('publicaciones')
      .select('id, titulo, precio')
      .in('id', ids);

    if (errorConsulta) {
      throw new Error(
        'No se pudieron verificar los productos.'
      );
    }

    if (!data || data.length !== ids.length) {
      throw new Error(
        'Uno o más productos ya no están disponibles.'
      );
    }

    if (
      data.some(
        (producto) =>
          producto.precio === null ||
          !Number.isFinite(Number(producto.precio)) ||
          Number(producto.precio) < 0
      )
    ) {
      throw new Error(
        'Uno o más productos tienen un precio inválido.'
      );
    }

    return ids.map((id) =>
      data.find((producto) => producto.id === id)
    );
  }

  async function finalizarCompra() {
    if (
      !usuario ||
      !comprasHabilitadas ||
      carrito.length === 0 ||
      bloqueoCompra.current ||
      registroPendiente
    ) {
      return;
    }

    if (carrito.length > 50) {
      setError('El máximo es de 50 productos por pedido.');
      return;
    }

    bloqueoCompra.current = true;
    setProcesando(true);
    setError('');
    setPedido(null);
    setRevision(null);

    try {
      const ids = carrito.map((producto) => producto.id);

      const productos =
        await obtenerProductosActualizados(ids);

      const totalActualizado = productos.reduce(
        (suma, producto) =>
          suma + Number(producto.precio),
        0
      );

      setRevision({
        usuarioId: usuario.id,
        firma: firmaCarrito,
        productos,
        total: totalActualizado
      });

    } catch (err) {
      setError(err.message);
    } finally {
      bloqueoCompra.current = false;
      setProcesando(false);
    }
  }

  async function confirmarPedido() {
    if (
      !usuario ||
      !comprasHabilitadas ||
      !revisionValida ||
      bloqueoCompra.current ||
      registroPendiente
    ) {
      return;
    }

    bloqueoCompra.current = true;
    setProcesando(true);
    setError('');

    let registroIniciado = false;
    let pedidoId = null;

    try {
      const ids = revision.productos.map(
        (producto) => producto.id
      );

      // Verificar nuevamente los precios.
      const productos =
        await obtenerProductosActualizados(ids);

      const preciosCambiaron = productos.some(
        (producto, indice) =>
          Number(producto.precio) !==
          Number(revision.productos[indice].precio)
      );

      if (preciosCambiaron) {
        const nuevoTotal = productos.reduce(
          (suma, producto) =>
            suma + Number(producto.precio),
          0
        );

        setRevision({
          ...revision,
          productos,
          total: nuevoTotal
        });

        setError(
          'Los precios cambiaron. Revisa el nuevo total antes de confirmar.'
        );

        return;
      }

      // Verificar la sesión antes de registrar.
      const {
        data: { user },
        error: errorSesion
      } = await supabase.auth.getUser();

      if (errorSesion || user?.id !== usuario.id) {
        throw new Error(
          'Tu sesión cambió. Vuelve a iniciar sesión.'
        );
      }

      // Registrar el pedido en Supabase.
      registroIniciado = true;

      const { data, error: errorPedido } =
        await supabase.rpc('crear_pedido', {
          p_publicaciones: ids
        });

      if (errorPedido) {
        // P0001 corresponde a las validaciones SQL
        // de nuestra función, que revierten el pedido.
        if (errorPedido.code === 'P0001') {
          registroIniciado = false;
        }

        throw new Error(
          errorPedido.message ||
          'No se pudo registrar el pedido.'
        );
      }

      if (!data) {
        throw new Error(
          'No se recibió el identificador del pedido.'
        );
      }

      pedidoId = data;

      // Consultar el pedido registrado.
      const {
        data: pedidoRegistrado,
        error: errorConsulta
      } = await supabase
        .from('pedidos')
        .select(
          'id, usuario_id, total, estado, fecha_creacion'
        )
        .eq('id', pedidoId)
        .single();

      if (errorConsulta || !pedidoRegistrado) {
        throw new Error(
          'El pedido fue registrado, pero no se pudo consultar su comprobante.'
        );
      }

      // Mostrar el comprobante.
      setPedido({
        ...pedidoRegistrado,
        cantidad: ids.length
      });

      setRevision(null);

      // Vaciar únicamente después de confirmar el registro.
      vaciarCarrito();

    } catch (err) {
      if (registroIniciado) {
        setRegistroPendiente(true);
        setRevision(null);

        setError(
          pedidoId
            ? `Pedido registrado con código ${pedidoId}. No repitas la compra hasta verificarlo.`
            : 'No se pudo confirmar el resultado del registro. Verifica tus pedidos antes de volver a comprar.'
        );
      } else {
        setError(err.message);
      }
    } finally {
      bloqueoCompra.current = false;
      setProcesando(false);
    }
  }

  return (
    <section id="carrito" className="container my-4">

      {/* Encabezado */}
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <h2 className="fw-bold mb-2">
            🛒 Mi carrito
          </h2>

          <p className="text-secondary mb-0">
            Revisa los productos digitales que has seleccionado.
          </p>
        </div>

        {carrito.length > 0 && (
          <button
            type="button"
            className="btn btn-outline-danger rounded-pill"
            onClick={limpiarCarrito}
            disabled={procesando}
          >
            <i className="bi bi-trash me-2" />
            Vaciar carrito
          </button>
        )}
      </div>

      {/* Mensajes de error */}
      {error && (
        <div className="alert alert-warning" role="alert">
          <i className="bi bi-exclamation-triangle me-2" />
          {error}
        </div>
      )}

      {/* Comprobante de compra */}
      {pedidoVisible && (
        <div className="card border-success shadow-sm rounded-4 p-4 mb-4">

          <div className="text-center mb-4">
            <div className="display-4 text-success mb-3">
              <i className="bi bi-check-circle-fill" />
            </div>

            <h3 className="fw-bold text-success">
              ¡Compra realizada con éxito!
            </h3>

            <p className="text-secondary">
              Tu pedido simulado ha sido registrado correctamente.
            </p>
          </div>

          <div className="bg-body-tertiary rounded-3 p-3">

            <p className="text-break">
              <strong>Código del pedido:</strong><br />
              {pedido.id}
            </p>

            <p>
              <strong>Fecha:</strong>{' '}
              {new Date(
                pedido.fecha_creacion
              ).toLocaleString('es-PE')}
            </p>

            <p>
              <strong>Productos:</strong> {pedido.cantidad}
            </p>

            <p>
              <strong>Estado:</strong>{' '}
              <span className="badge bg-success">
                Simulado
              </span>
            </p>

            <hr />

            <div className="d-flex justify-content-between">
              <strong>Total registrado:</strong>

              <span className="fw-bold text-success fs-4">
                S/ {Number(pedido.total).toFixed(2)}
              </span>
            </div>

          </div>

          <p className="text-secondary small mt-3">
            Este comprobante corresponde a una demostración
            académica. No se ha realizado ningún cobro real.
          </p>

          <div className="text-center">
            <Link
              to="/explorar"
              className="btn btn-success rounded-pill px-4"
            >
              Seguir explorando
            </Link>
          </div>

        </div>
      )}

      {carrito.length === 0 ? (

        !pedidoVisible && (
          <div className="card border-0 shadow-sm rounded-4 p-5 text-center">

            <div className="fs-1 mb-3">🛍️</div>

            <h5 className="fw-bold mb-2">
              Tu carrito está vacío
            </h5>

            <p className="text-secondary mb-4">
              Explora los trabajos disponibles y agrega
              los que más te interesen.
            </p>

            <div>
              <Link
                to="/explorar"
                className="btn btn-primary rounded-pill px-4"
              >
                Explorar productos
              </Link>
            </div>

          </div>
        )

      ) : (

        <div className="row g-4">

          {/* Lista de productos */}
          <div className="col-lg-8">

            <div className="card border-0 shadow-sm rounded-4 p-4">

              <h5 className="fw-bold mb-4">
                Productos seleccionados ({carrito.length})
              </h5>

              {carrito.map((producto, indice) => (
                <div
                  key={producto.id}
                  className="d-flex align-items-center gap-3 border-bottom py-3"
                >

                  <ImagenProducto
                    key={`${producto.id}-${producto.imagen_url}`}
                    producto={producto}
                  />

                  <div
                    className="flex-grow-1"
                    style={{ minWidth: 0 }}
                  >
                    <Link
                      to={`/producto/${producto.id}`}
                      className="text-decoration-none text-body"
                    >
                      <h6 className="fw-bold mb-1 text-break">
                        {producto.nombre || producto.titulo}
                      </h6>
                    </Link>

                    <p className="text-secondary small mb-1">
                      Producto digital
                    </p>

                    <p className="text-primary fw-semibold mb-0">
                      S/ {Number(producto.precio).toFixed(2)}
                    </p>
                  </div>

                  <button
                    type="button"
                    className="btn btn-outline-danger btn-sm rounded-pill"
                    onClick={() => eliminarProducto(indice)}
                    disabled={procesando}
                    aria-label={`Quitar ${producto.nombre || producto.titulo}`}
                  >
                    <i className="bi bi-trash" />
                  </button>

                </div>
              ))}

              <div className="mt-4">
                <Link
                  to="/explorar"
                  className="btn btn-outline-primary rounded-pill"
                >
                  <i className="bi bi-arrow-left me-2" />
                  Seguir explorando
                </Link>
              </div>

            </div>
          </div>

          {/* Resumen del pedido */}
          <div className="col-lg-4">

            <div classNamEl registroe="card border-0 shadow-sm rounded-4 p-4">

              <h5 className="fw-bold mb-4">
                Resumen del pedido
              </h5>

              <div className="d-flex justify-content-between mb-3">
                <span className="text-secondary">
                  Productos
                </span>

                <span className="fw-semibold">
                  {carrito.length}
                </span>
              </div>

              <div className="d-flex justify-content-between mb-3">
                <span className="text-secondary">
                  Subtotal
                </span>

                <span>
                  S/ {total.toFixed(2)}
                </span>
              </div>

              <hr />

              <div className="d-flex justify-content-between align-items-center">
                <span className="fw-bold">
                  Total estimado
                </span>

                <span className="fw-bold text-primary fs-4">
                  S/ {total.toFixed(2)}
                </span>
              </div>

              {!usuario && (
                <div className="alert alert-warning small mt-4 mb-0">
                  Inicia sesión para finalizar tu compra.
                </div>
              )}

              {!comprasHabilitadas && (
                <div className="alert alert-warning small mt-3 mb-0">
                  El registro de pedidos está disponible
                  únicamente en los entornos local y académico.
                </div>
              )}

              <button
                type="button"
                className="btn btn-primary btn-lg rounded-pill w-100 mt-4"
                disabled={
                  !usuario ||
                  !comprasHabilitadas ||
                  procesando ||
                  registroPendiente
                }
                onClick={finalizarCompra}
              >
                {procesando ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" />
                    Procesando...
                  </>
                ) : (
                  <>
                    <i className="bi bi-bag-check me-2" />
                    Finalizar compra
                  </>
                )}
              </button>

              <div className="alert alert-info rounded-3 small mt-3 mb-0">
                <i className="bi bi-info-circle me-2" />
                Compra simulada para demostración académica.
                No se realizará ningún cobro real.
              </div>

            </div>
          </div>

          {/* Revisión de compra */}
          {revisionValida && usuario && (
            <div className="col-12">

              <div className="card border-0 shadow-sm rounded-4 p-4">

                <h5 className="fw-bold mb-3">
                  <i className="bi bi-clipboard-check me-2" />
                  Revisa tu pedido
                </h5>

                <p className="text-secondary">
                  Comprueba los productos y sus precios actualizados
                  antes de confirmar tu compra.
                </p>

                <p>
                  <strong>Comprador:</strong>{' '}
                  {usuario.user_metadata?.full_name ||
                    usuario.email}
                </p>

                {revision.productos.map((producto) => (
                  <div
                    key={producto.id}
                    className="d-flex justify-content-between gap-3 border-bottom py-2"
                  >
                    <span className="text-break">
                      {producto.titulo}
                    </span>

                    <span className="fw-semibold text-nowrap">
                      S/ {Number(producto.precio).toFixed(2)}
                    </span>
                  </div>
                ))}

                <p className="mt-3">
                  <strong>Productos:</strong>{' '}
                  {revision.productos.length}
                </p>

                <p className="fs-5">
                  <strong>Total actualizado:</strong>{' '}
                  S/ {revision.total.toFixed(2)}
                </p>

                <div className="alert alert-info small">
                  Al confirmar, se registrará un pedido simulado.
                  No se realizará ningún pago real.
                </div>

                <div className="d-flex flex-wrap gap-2">

                  <button
                    type="button"
                    className="btn btn-success rounded-pill"
                    onClick={confirmarPedido}
                    disabled={procesando || registroPendiente}
                  >
                    {procesando ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2" />
                        Registrando pedido...
                      </>
                    ) : (
                      <>
                        <i className="bi bi-check-circle me-2" />
                        Confirmar pedido
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    className="btn btn-outline-secondary rounded-pill"
                    disabled={procesando}
                    onClick={() => {
                      setRevision(null);
                      setError('');
                    }}
                  >
                    Cancelar
                  </button>

                </div>

              </div>
            </div>
          )}

        </div>
      )}

    </section>
  );
}

export default Cart;
