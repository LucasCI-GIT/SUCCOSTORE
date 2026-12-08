import { useEffect, useState } from 'react';
import ProductCard from './ProductCard';
import { supabase } from '../lib/supabase';

function ProductList({
  agregarAlCarrito,
  actualizarCatalogo,
  sistemaFavoritos,
}) {
  const [productos, setProductos] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [categoria, setCategoria] = useState('Todas');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let activo = true;

    async function cargarProductos() {
      setCargando(true);

      const { data, error } = await supabase
  .from('publicaciones')
  .select('id, titulo, descripcion, categoria, precio, imagen_url')
  .order('id', { ascending: false });

      if (!activo) return;

      if (error) {
        console.error(error);
        setError('No se pudieron cargar las publicaciones.');
      } else {
        const publicaciones = (data ?? []).map(publicacion => ({
          ...publicacion,
          nombre: publicacion.titulo,
          precio: Number(publicacion.precio),
          emoji: '🎨'
        }));

        setProductos(publicaciones);
        setError('');
      }

      setCargando(false);
    }

    cargarProductos();

    return () => {
      activo = false;
    };
  }, [actualizarCatalogo]);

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

    {/* Encabezado del catálogo */}
    <div className="mb-4">
      <h2 className="fw-bold mb-2">
        Explorar trabajos
      </h2>

      <p className="text-secondary mb-0">
        Descubre proyectos y trabajos creados por estudiantes.
      </p>
    </div>

    {/* Buscador y filtros */}
    <div className="row g-3 mb-4">

      {/* Buscador */}
      <div className="col-md-8">
        <div className="input-group buscador-succostore rounded-pill">
          <span className="input-group-text bg-white border-end-0 ps-4">
            🔍
          </span>

          <input
            type="text"
            className="form-control border-start-0 py-3 pe-4"
            placeholder="Buscar trabajos..."
            aria-label="Buscar trabajos"
            value={busqueda}
            onChange={e => setBusqueda(e.target.value)}
          />
        </div>
      </div>

      {/* Filtro de categorías */}
      <div className="col-md-4">
        <select
          className="form-select rounded-pill shadow-sm py-3 px-4"
          aria-label="Filtrar por categoría"
          value={categoria}
          onChange={e => setCategoria(e.target.value)}
        >
          <option>Todas</option>
          <option>Diseño</option>
          <option>Software</option>
          <option>Arte</option>
          <option>Plantillas</option>
          <option>Otros</option>
        </select>
      </div>
    </div>

    {/* Cantidad de resultados */}
    {!cargando && !error && (
      <p className="text-secondary small mb-4">
        {filtrados.length === 1
          ? '1 trabajo encontrado'
          : `${filtrados.length} trabajos encontrados`}
      </p>
    )}

    {/* Estado de carga */}
    {cargando && (
      <p className="text-secondary">
        Cargando publicaciones...
      </p>
    )}

    {/* Mensaje de error */}
    {error && (
      <div className="alert alert-danger">
        {error}
      </div>
    )}

    {/* Tarjetas de productos */}
{!cargando && !error && filtrados.length > 0 && (
  <div className="row g-4">
    {filtrados.map(producto => (
      <ProductCard
        key={producto.id}
        producto={producto}
        agregarAlCarrito={agregarAlCarrito}
        sistemaFavoritos={sistemaFavoritos}
      />
    ))}
  </div>
)}

    {/* Sin resultados */}
    {!cargando && !error && filtrados.length === 0 && (
      <div className="text-center py-5">
        <div className="fs-1 mb-3">🔎</div>

        <h5 className="fw-semibold">
          No encontramos trabajos
        </h5>

        <p className="text-secondary">
          Prueba con otra búsqueda o categoría.
        </p>
      </div>
    )}

  </section>
);

}

export default ProductList;
