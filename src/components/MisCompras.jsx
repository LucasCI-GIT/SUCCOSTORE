
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';

function HistorialCompras({ usuarioId }) {
  const [pedidos, setPedidos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let activo = true;

    async function cargarPedidos() {
      try {
        const { data, error: errorConsulta } =
          await supabase
            .from('pedidos')
            .select(`
              id,
              total,
              estado,
              fecha_creacion,
              detalle_pedidos (
                id,
                publicacion_id,
                titulo_producto,
                precio_unitario
              )
            `)
            .eq('usuario_id', usuarioId)
            .order('fecha_creacion', {
              ascending: false
            });

        if (errorConsulta) {
          throw errorConsulta;
        }

        if (activo) {
          setPedidos(data || []);
        }

      } catch {
        if (activo) {
          setError(
            'No se pudo cargar el historial de compras.'
          );
        }
      } finally {
        if (activo) {
          setCargando(false);
        }
      }
    }

    cargarPedidos();

    return () => {
      activo = false;
    };
  }, [usuarioId]);

  if (cargando) {
    return (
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
          Cargando tus compras...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="alert alert-danger" role="alert">
        {error}
      </div>
    );
  }

  if (pedidos.length === 0) {
    return (
      <div className="card border-0 shadow-sm rounded-4 p-5 text-center">

        <div className="display-4 mb-3">🛍️</div>

        <h5 className="fw-bold">
          Todavía no tienes compras
        </h5>

        <p className="text-secondary">
          Explora nuestro catálogo y descubre
          los productos digitales disponibles.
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
    );
  }

  return (
    <div className="row g-4">

      {pedidos.map((pedido) => (
        <div className="col-12" key={pedido.id}>

          <div className="card border-0 shadow-sm rounded-4 p-4">

            {/* Encabezado del pedido */}
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">

              <div>
                <h5 className="fw-bold mb-1">
                  Pedido #{pedido.id.slice(0, 8).toUpperCase()}
                </h5>

                <p className="text-secondary small mb-0">
                  {new Date(
                    pedido.fecha_creacion
                  ).toLocaleString('es-PE')}
                </p>
              </div>

              <span className="badge bg-success rounded-pill px-3 py-2">
                {pedido.estado === 'simulado'
                  ? 'Compra simulada'
                  : pedido.estado}
              </span>

            </div>

            <p className="small text-secondary text-break">
              Código: {pedido.id}
            </p>

            <hr />

            {/* Productos del pedido */}
            {(pedido.detalle_pedidos || []).map(
              (producto) => (
                <div
                  key={producto.id}
                  className="d-flex align-items-center gap-3 border-bottom py-3"
                >

                  <div
                    className="bg-body-tertiary rounded-3 d-flex align-items-center justify-content-center flex-shrink-0"
                    style={{
                      width: '55px',
                      height: '55px',
                      fontSize: '24px'
                    }}
                  >
                    📦
                  </div>

                  <div
                    className="flex-grow-1"
                    style={{ minWidth: 0 }}
                  >

                    <h6 className="fw-bold mb-1 text-break">
                      {producto.titulo_producto}
                    </h6>

                    <p className="small text-secondary mb-1">
                      Producto digital
                    </p>

                    {producto.publicacion_id ? (
                      <Link
                        to={`/producto/${producto.publicacion_id}`}
                        className="small text-decoration-none"
                      >
                        Ver publicación
                      </Link>
                    ) : (
                      <span className="small text-secondary">
                        Publicación no disponible
                      </span>
                    )}

                  </div>

                  <span className="fw-semibold text-nowrap">
                    S/ {Number(
                      producto.precio_unitario
                    ).toFixed(2)}
                  </span>

                </div>
              )
            )}

            {/* Total del pedido */}
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-4">

              <div>
                <p className="text-secondary small mb-1">
                  Productos adquiridos
                </p>

                <strong>
                  {pedido.detalle_pedidos?.length || 0}
                </strong>
              </div>

              <div className="text-end">

                <p className="text-secondary small mb-1">
                  Total del pedido
                </p>

                <span className="fw-bold text-primary fs-4">
                  S/ {Number(pedido.total).toFixed(2)}
                </span>

              </div>

            </div>

          </div>

        </div>
      ))}

    </div>
  );
}

function MisCompras({ usuario }) {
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

  return (
    <section className="container my-4">

      <div className="mb-4">

        <h2 className="fw-bold mb-2">
          🛍️ Mis compras
        </h2>

        <p className="text-secondary">
          Consulta el historial de tus pedidos
          y productos digitales adquiridos.
        </p>

      </div>

      {!usuario ? (

        <div className="alert alert-warning">
          Inicia sesión para consultar tus compras.
        </div>

        ) : !comprasHabilitadas ? (

        <div className="alert alert-info">
        El historial de compras está disponible
        en los entornos local y académico.
        </div>

      ) : (

        <HistorialCompras
          key={usuario.id}
          usuarioId={usuario.id}
        />

      )}

    </section>
  );
}

export default MisCompras;
