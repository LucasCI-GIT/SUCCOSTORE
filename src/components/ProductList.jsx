
import { useEffect, useState } from 'react';
import ProductCard from './ProductCard';
import { supabase } from '../lib/supabase';

function ProductList({ agregarAlCarrito }) {
  const [productos, setProductos] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [categoria, setCategoria] = useState('Todas');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function cargarProductos() {
      const { data, error } = await supabase
        .from('productos')
        .select('*')
        .order('creado_en', { ascending: false });

      if (error) {
        console.error(error);
        setError('No se pudieron cargar los productos.');
      } else {
        setProductos(data ?? []);
      }

      setCargando(false);
    }

    cargarProductos();
  }, []);

  const filtrados = productos.filter(producto => {
    const coincideNombre = producto.nombre
      .toLowerCase()
      .includes(busqueda.toLowerCase());

    const coincideCategoria =
      categoria === 'Todas' ||
      producto.categoria === categoria;

    return coincideNombre && coincideCategoria;
  });

  return (
    <section id="catalogo">
      <h2 className="fw-bold mb-4">
        Explorar trabajos
      </h2>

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

      {cargando && <p>Cargando productos...</p>}

      {error && (
        <div className="alert alert-danger">
          {error}
        </div>
      )}

      {!cargando && !error && (
        <div className="row g-4">
          {filtrados.map(producto => (
            <ProductCard
              key={producto.id}
              producto={{
                ...producto,
                precio: Number(producto.precio),
                emoji: '🎨'
              }}
              agregarAlCarrito={agregarAlCarrito}
            />
          ))}
        </div>
      )}

      {!cargando && !error && filtrados.length === 0 && (
        <p className="text-center text-muted py-5">
          No encontramos trabajos con esos filtros.
        </p>
      )}
    </section>
  );
}

export default ProductList;
