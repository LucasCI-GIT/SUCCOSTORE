import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

function MisPublicaciones({ usuario, actualizarCatalogo, onActualizado }) {
  const [publicaciones, setPublicaciones] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const [editandoId, setEditandoId] = useState(null);
  const [formulario, setFormulario] = useState({
    titulo: '',
    descripcion: '',
    categoria: 'Diseño',
    precio: ''
  });
  const [guardando, setGuardando] = useState(false);
  const [eliminandoId, setEliminandoId] = useState(null);
  const [errorEdicion, setErrorEdicion] = useState('');

  useEffect(() => {
    let activo = true;

    async function cargarMisPublicaciones() {
      setCargando(true);
      setError('');
      setPublicaciones([]);

      if (!usuario?.id) {
        setCargando(false);
        return;
      }

      const { data, error } = await supabase
        .from('publicaciones')
        .select('id, titulo, descripcion, categoria, precio')
        .eq('usuario_id', usuario.id)
        .order('id', { ascending: false });

      if (!activo) return;

      if (error) {
        setError('No se pudieron cargar tus publicaciones.');
        console.error(error);
      } else {
        setPublicaciones(data || []);
      }

      setCargando(false);
    }

    cargarMisPublicaciones();

    return () => {
      activo = false;
    };
  }, [usuario?.id, actualizarCatalogo]);

  function iniciarEdicion(publicacion) {
    setEditandoId(publicacion.id);
    setErrorEdicion('');

    setFormulario({
      titulo: publicacion.titulo,
      descripcion: publicacion.descripcion,
      categoria: publicacion.categoria,
      precio: String(publicacion.precio)
    });
  }

  function cancelarEdicion() {
    setEditandoId(null);
    setErrorEdicion('');
  }


async function eliminarPublicacion(publicacion) {
  if (!usuario?.id) return;

  const confirmar = window.confirm(
    `¿Estás seguro de eliminar "${publicacion.titulo}"? Esta acción no se puede deshacer.`
  );

  if (!confirmar) return;

  setEliminandoId(publicacion.id);

  const { data, error } = await supabase
    .from('publicaciones')
    .delete()
    .eq('id', publicacion.id)
    .eq('usuario_id', usuario.id)
    .select('id');

  if (error || !data?.length) {
    console.error('Error al eliminar:', error);
    alert('No se pudo eliminar la publicación.');
    setEliminandoId(null);
    return;
  }

  setPublicaciones(actual =>
    actual.filter(item => item.id !== publicacion.id)
  );

  setEliminandoId(null);

  onActualizado?.();
}


  function cambiarCampo(evento) {
    const { name, value } = evento.target;

    setFormulario(actual => ({
      ...actual,
      [name]: value
    }));
  }

  async function guardarCambios(evento, id) {
    evento.preventDefault();

    if (!usuario?.id || guardando) return;

    if (!formulario.titulo.trim() ||
        !formulario.descripcion.trim() ||
        formulario.precio.trim() === '' ||
        !Number.isFinite(Number(formulario.precio)) ||
        Number(formulario.precio) < 0) {
      setErrorEdicion('Completa los campos con valores válidos.');
      return;
    }

    setGuardando(true);
    setErrorEdicion('');

    const { data, error } = await supabase
      .from('publicaciones')
      .update({
        titulo: formulario.titulo.trim(),
        descripcion: formulario.descripcion.trim(),
        categoria: formulario.categoria,
        precio: Number(formulario.precio)
      })
      .eq('id', id)
      .eq('usuario_id', usuario.id)
      .select('id, titulo, descripcion, categoria, precio')
      .maybeSingle();

    if (error || !data) {
      console.error('Error al editar publicación:', error);
      setErrorEdicion('No se pudo actualizar la publicación.');
      setGuardando(false);
      return;
    }

    setPublicaciones(actual =>
      actual.map(publicacion =>
        publicacion.id === id ? data : publicacion
      )
    );

    setEditandoId(null);
    setGuardando(false);

    onActualizado?.();
  }

  if (!usuario) {
    return (
      <div className="alert alert-warning">
        Inicia sesión para ver tus publicaciones.
      </div>
    );
  }



return (
  <section id="mis-publicaciones" className="container my-5">

    {/* Encabezado */}
    <div className="mb-5">
      <h2 className="fw-bold mb-2">
        Mis publicaciones
      </h2>

      <p className="text-secondary">
        Administra, edita y organiza los trabajos que has publicado.
      </p>
    </div>

    {/* Cargando */}
    {cargando && (
      <p className="text-secondary">
        Cargando publicaciones...
      </p>
    )}

    {/* Error */}
    {error && (
      <div className="alert alert-danger">
        {error}
      </div>
    )}

    {/* Sin publicaciones */}
    {!cargando && !error && publicaciones.length === 0 && (
      <div className="card border-0 shadow-sm rounded-4 p-5 text-center">
        <div className="fs-1 mb-3">📭</div>
        <h5 className="fw-bold">
          Aún no tienes publicaciones
        </h5>
        <p className="text-secondary mb-0">
          Publica tu primer trabajo para comenzar a compartir tu talento.
        </p>
      </div>
    )}

    {/* Lista de publicaciones */}
    {!cargando && !error && publicaciones.length > 0 && (
      <>
        <p className="text-secondary small mb-4">
          {publicaciones.length === 1
            ? '1 publicación'
            : `${publicaciones.length} publicaciones`}
        </p>

        <div className="row g-4">
          {publicaciones.map(publicacion => (
            <div className="col-md-6 col-lg-4" key={publicacion.id}>
              <div className="card h-100 border-0 shadow-sm rounded-4 overflow-hidden">

                {/* Encabezado de tarjeta */}
                <div
                  className="p-4 text-center"
                  style={{
                    background: 'linear-gradient(135deg, #eff6ff, #dbeafe)'
                  }}
                >
                  <span style={{ fontSize: '55px' }}>🎨</span>
                </div>

                <div className="card-body p-4 d-flex flex-column">

                  {editandoId === publicacion.id ? (

                    /* Formulario de edición */
                    <form
                      onSubmit={evento =>
                        guardarCambios(evento, publicacion.id)
                      }
                    >
                      <h5 className="fw-bold mb-3">
                        Editar publicación
                      </h5>

                      <label className="form-label fw-semibold">
                        Título
                      </label>
                      <input
                        className="form-control rounded-3 mb-3"
                        name="titulo"
                        value={formulario.titulo}
                        onChange={cambiarCampo}
                        minLength={3}
                        maxLength={120}
                        required
                      />

                      <label className="form-label fw-semibold">
                        Descripción
                      </label>
                      <textarea
                        className="form-control rounded-3 mb-3"
                        name="descripcion"
                        rows={3}
                        value={formulario.descripcion}
                        onChange={cambiarCampo}
                        required
                      />

                      <label className="form-label fw-semibold">
                        Categoría
                      </label>
                      <select
                        className="form-select rounded-3 mb-3"
                        name="categoria"
                        value={formulario.categoria}
                        onChange={cambiarCampo}
                      >
                        <option>Diseño</option>
                        <option>Arte</option>
                        <option>Software</option>
                        <option>Plantillas</option>
                        <option>Otros</option>
                      </select>

                      <label className="form-label fw-semibold">
                        Precio (S/)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        className="form-control rounded-3 mb-3"
                        name="precio"
                        value={formulario.precio}
                        onChange={cambiarCampo}
                        required
                      />

                      {errorEdicion && (
                        <div className="alert alert-danger">
                          {errorEdicion}
                        </div>
                      )}

                      <div className="d-flex gap-2">
                        <button
                          type="submit"
                          className="btn btn-primary rounded-pill flex-fill"
                          disabled={guardando}
                        >
                          {guardando ? 'Guardando...' : 'Guardar'}
                        </button>

                        <button
                          type="button"
                          className="btn btn-outline-secondary rounded-pill flex-fill"
                          onClick={cancelarEdicion}
                          disabled={guardando}
                        >
                          Cancelar
                        </button>
                      </div>
                    </form>

                  ) : (

                    /* Vista de publicación */
                    <>
                      <span className="badge bg-primary-subtle text-primary rounded-pill align-self-start px-3 py-2 mb-3">
                        {publicacion.categoria}
                      </span>

                      <h5 className="card-title fw-bold mb-3">
                        {publicacion.titulo}
                      </h5>

                      <p className="card-text text-secondary mb-3">
                        {publicacion.descripcion}
                      </p>

                      <p className="fw-bold text-primary fs-5 mt-auto mb-4">
                        S/ {Number(publicacion.precio).toFixed(2)}
                      </p>

                      <div className="d-flex gap-2">
                        <button
                          type="button"
                          className="btn btn-outline-primary rounded-pill flex-fill"
                          onClick={() => iniciarEdicion(publicacion)}
                          disabled={eliminandoId !== null}
                        >
                          ✏️ Editar
                        </button>

                        <button
                          type="button"
                          className="btn btn-outline-danger rounded-pill flex-fill"
                          onClick={() => eliminarPublicacion(publicacion)}
                          disabled={eliminandoId !== null}
                        >
                          {eliminandoId === publicacion.id
                            ? 'Eliminando...'
                            : '🗑️ Eliminar'}
                        </button>
                      </div>
                    </>
                  )}

                </div>
              </div>
            </div>
          ))}
        </div>
      </>
    )}

  </section>
);

}

export default MisPublicaciones;
