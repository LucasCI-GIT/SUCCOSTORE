import { useState } from 'react';
import ProductCard from './ProductCard';

function ProductList({ productos, agregarAlCarrito }) {
  const [busqueda, setBusqueda] = useState('');
  const [categoria, setCategoria] = useState('Todas');

  const filtrados = productos.filter(producto => {
    const coincideNombre = producto.nombre
      .toLowerCase()
      .includes(busqueda.toLowerCase());

    const coincideCategoria =
      categoria === 'Todas' || producto.categoria === categoria;

    return coincideNombre && coincideCategoria;
  });

  return (
    <section id="catalogo">
      <h2 className="fw-bold mb-4">Explorar trabajos</h2>

      <div className="row g-3 mb-4">
        <div className="col-md-8">
          <input
            className="form-control"
            placeholder="Buscar trabajos..."
            value={busqueda}
            onChange={e => setBusqueda(e.target.value)}
          />
        </div>

        <div className="col-md-4">
          <select
            className="form-select"
            value={categoria}
            onChange={e => setCategoria(e.target.value)}
          >
            <option>Todas</option>
            <option>Diseño</option>
            <option>Software</option>
            <option>Arte</option>
          </select>
        </div>
      </div>

      <div className="row g-4">
        {filtrados.map(producto => (
          <ProductCard
            key={producto.id}
            producto={producto}
            agregarAlCarrito={agregarAlCarrito}
          />
        ))}
      </div>

      {filtrados.length === 0 && (
        <p className="text-center text-muted py-5">
          No encontramos trabajos con esos filtros.
        </p>
      )}
    </section>
  );
}

export default ProductList;
