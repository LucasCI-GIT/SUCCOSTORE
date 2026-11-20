function Cart({ carrito, quitarDelCarrito }) {
  const total = carrito.reduce(
    (suma, producto) => suma + producto.precio, 0
  );

  return (
    <section id="carrito" className="card mt-5 shadow-sm">
      <div className="card-body">
        <h3>🛒 Mi carrito</h3>

        {carrito.length === 0 ? (
          <p className="text-muted">Tu carrito está vacío.</p>
        ) : (
          <>
            {carrito.map((producto, indice) => (
              <div
                key={indice}
                className="d-flex justify-content-between border-bottom py-2"
              >
                <span>{producto.nombre}</span>

                <div>
                  <span>S/ {producto.precio.toFixed(2)}</span>
                  <button
                    className="btn btn-sm btn-outline-danger ms-3"
                    onClick={() => quitarDelCarrito(indice)}
                  >
                    Quitar
                  </button>
                </div>
              </div>
            ))}

            <h4 className="text-end mt-3">
              Total: S/ {total.toFixed(2)}
            </h4>
          </>
        )}
      </div>
    </section>
  );
}

export default Cart;
