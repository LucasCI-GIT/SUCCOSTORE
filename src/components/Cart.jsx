
function Cart({ carrito, quitarDelCarrito }) {
  const total = carrito.reduce(
    (suma, producto) => suma + Number(producto.precio), 0
  );

  return (
    <section id="carrito" className="container my-5">

      {/* Encabezado */}
      <div className="mb-5">
        <h2 className="fw-bold mb-2">
          🛒 Mi carrito
        </h2>

        <p className="text-secondary">
          Revisa los trabajos que has agregado a tu carrito.
        </p>
      </div>

      {carrito.length === 0 ? (

        /* Carrito vacío */
        <div className="card border-0 shadow-sm rounded-4 p-5 text-center">

          <div className="fs-1 mb-3">🛍️</div>

          <h5 className="fw-bold mb-2">
            Tu carrito está vacío
          </h5>

          <p className="text-secondary mb-0">
            Explora los trabajos disponibles y agrega
            los que más te interesen.
          </p>

        </div>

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
                  key={indice}
                  className="d-flex align-items-center gap-3 border-bottom py-3"
                >

                  {/* Imagen ilustrativa */}
                  <div
                    className="rounded-3 d-flex align-items-center justify-content-center flex-shrink-0"
                    style={{
                      width: '70px',
                      height: '70px',
                      background: 'linear-gradient(135deg, #eff6ff, #dbeafe)',
                      fontSize: '30px'
                    }}
                  >
                    {producto.emoji || '🎨'}
                  </div>

                  {/* Información */}
                  <div className="flex-grow-1">
                    <h6 className="fw-bold mb-1">
                      {producto.nombre}
                    </h6>

                    <p className="text-primary fw-semibold mb-0">
                      S/ {Number(producto.precio).toFixed(2)}
                    </p>
                  </div>

                  {/* Eliminar */}
                  <button
                    type="button"
                    className="btn btn-outline-danger btn-sm rounded-pill"
                    onClick={() => quitarDelCarrito(indice)}
                  >
                    Quitar
                  </button>

                </div>
              ))}

            </div>
          </div>

          {/* Resumen del carrito */}
          <div className="col-lg-4">

            <div className="card border-0 shadow-sm rounded-4 p-4">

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
                  Total
                </span>

                <span className="fw-bold text-primary fs-4">
                  S/ {total.toFixed(2)}
                </span>
              </div>

              <div className="alert alert-info rounded-3 small mt-4 mb-0">
                ℹ️ Las compras en línea estarán disponibles próximamente.
              </div>

            </div>
          </div>

        </div>
      )}

    </section>
  );
}

export default Cart;
