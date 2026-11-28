
import { useEffect, useState, useRef } from 'react';
import { supabase } from '../lib/supabase';

const CAMPOS = 'id, titulo, descripcion, categoria, precio, imagen_url';

const FORMATOS = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const TAMANO_MAXIMO = 5 * 1024 * 1024;

// Obtener la ruta de una imagen propia de Storage
function obtenerRutaImagen(url, usuarioId) {
  if (!url || !usuarioId) return null;

  try {
    const { data } = supabase.storage
      .from('publicaciones')
      .getPublicUrl(`${usuarioId}/`);

    if (!url.startsWith(data.publicUrl)) return null;

    const ruta = decodeURIComponent(
      url.slice(data.publicUrl.length)
    );

    if (!/^[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$/i.test(ruta)) {
      return null;
    }

    return `${usuarioId}/${ruta}`;
  } catch {
    return null;
  }
}

// Eliminar una imagen de Storage
async function eliminarArchivo(ruta) {
  if (!ruta) return true;

  try {
    const { error } = await supabase.storage
      .from('publicaciones')
      .remove([ruta]);

    if (error) throw error;

    return true;
  } catch (error) {
    console.error('Error al eliminar imagen:', error);
    return false;
  }
}

// Componente para mostrar imágenes
function ImagenPublicacion({ url, titulo }) {
  const [errorImagen, setErrorImagen] = useState(false);

  useEffect(() => {
    setErrorImagen(false);
  }, [url]);

  return (
    <div
      className="overflow-hidden d-flex align-items-center justify-content-center"
      style={{
        height: '220px',
        background: 'linear-gradient(135deg, #eff6ff, #dbeafe)',
      }}
    >
      {url && !errorImagen ? (
        <img
          src={url}
          alt={titulo}
          loading="lazy"
          onError={() => setErrorImagen(true)}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
          }}
        />
      ) : (
        <span style={{ fontSize: '55px' }}>🎨</span>
      )}
    </div>
  );
}

function MisPublicaciones({
  usuario,
  actualizarCatalogo,
  onActualizado,
}) {
  const [publicaciones, setPublicaciones] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');

  const [editandoId, setEditandoId] = useState(null);

  const [formulario, setFormulario] = useState({
    titulo: '',
    descripcion: '',
    categoria: 'Diseño',
    precio: '',
  });

  const [guardando, setGuardando] = useState(false);
  const [eliminandoId, setEliminandoId] = useState(null);
  const [errorEdicion, setErrorEdicion] = useState('');

  // Estados de las imágenes
  const [nuevaImagen, setNuevaImagen] = useState(null);
  const [vistaPrevia, setVistaPrevia] = useState('');
  const [quitarImagenActual, setQuitarImagenActual] =
    useState(false);

  const inputImagenRef = useRef(null);

  // Cargar publicaciones del usuario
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

      try {
        const { data, error } = await supabase
          .from('publicaciones')
          .select(CAMPOS)
          .eq('usuario_id', usuario.id)
          .order('id', { ascending: false });

        if (!activo) return;

        if (error) throw error;

        setPublicaciones(data || []);
      } catch (error) {
        if (!activo) return;

        setError('No se pudieron cargar tus publicaciones.');
        console.error(error);
      } finally {
        if (activo) setCargando(false);
      }
    }

    cargarMisPublicaciones();

    return () => {
      activo = false;
    };
  }, [usuario?.id, actualizarCatalogo]);

  // Crear vista previa de la nueva imagen
  useEffect(() => {
    if (!nuevaImagen) {
      setVistaPrevia('');
      return;
    }

    const url = URL.createObjectURL(nuevaImagen);

    setVistaPrevia(url);

    return () => URL.revokeObjectURL(url);
  }, [nuevaImagen]);

  function limpiarSeleccionImagen() {
    setNuevaImagen(null);

    if (inputImagenRef.current) {
      inputImagenRef.current.value = '';
    }
  }

  function iniciarEdicion(publicacion) {
    if (guardando || eliminandoId !== null) return;

    setEditandoId(publicacion.id);
    setErrorEdicion('');
    setAviso('');

    limpiarSeleccionImagen();
    setQuitarImagenActual(false);

    setFormulario({
      titulo: publicacion.titulo,
      descripcion: publicacion.descripcion,
      categoria: publicacion.categoria,
      precio: String(publicacion.precio),
    });
  }

  function cancelarEdicion() {
    setEditandoId(null);
    setErrorEdicion('');
    limpiarSeleccionImagen();
    setQuitarImagenActual(false);
  }

  function cambiarCampo(evento) {
    const { name, value } = evento.target;

    setFormulario(actual => ({
      ...actual,
      [name]: value,
    }));
  }

  // Seleccionar una nueva imagen
  function seleccionarImagen(evento) {
    const archivo = evento.target.files?.[0];

    if (!archivo) return;

    setErrorEdicion('');

    if (!Object.hasOwn(FORMATOS, archivo.type)) {
      setErrorEdicion(
        'Selecciona una imagen JPG, PNG o WEBP.'
      );

      limpiarSeleccionImagen();
      return;
    }

    if (archivo.size > TAMANO_MAXIMO) {
      setErrorEdicion(
        'La imagen no debe superar los 5 MB.'
      );

      limpiarSeleccionImagen();
      return;
    }

    setNuevaImagen(archivo);
    setQuitarImagenActual(false);
  }

  function quitarImagen() {
    limpiarSeleccionImagen();
    setQuitarImagenActual(true);
    setErrorEdicion('');
  }

  function restaurarImagen() {
    limpiarSeleccionImagen();
    setQuitarImagenActual(false);
    setErrorEdicion('');
  }

  // Eliminar publicación
  async function eliminarPublicacion(publicacion) {
    if (
      !usuario?.id ||
      guardando ||
      eliminandoId !== null
    ) return;

    const confirmar = window.confirm(
      `¿Estás seguro de eliminar "${publicacion.titulo}"? Esta acción no se puede deshacer.`
    );

    if (!confirmar) return;

    setEliminandoId(publicacion.id);
    setAviso('');

    try {
      // Primero eliminar la publicación
      const { data, error } = await supabase
        .from('publicaciones')
        .delete()
        .eq('id', publicacion.id)
        .eq('usuario_id', usuario.id)
        .select('id, imagen_url');

      if (error || !data?.length) {
        throw error || new Error('Publicación no encontrada.');
      }

      // Después eliminar su imagen
      const ruta = obtenerRutaImagen(
        data[0].imagen_url,
        usuario.id
      );

      const imagenEliminada = await eliminarArchivo(ruta);

      setPublicaciones(actual =>
        actual.filter(item => item.id !== publicacion.id)
      );

      if (
        !imagenEliminada ||
        (data[0].imagen_url && !ruta)
      ) {
        setAviso(
          'Publicación eliminada, pero quedó una imagen pendiente de limpieza.'
        );
      } else {
        setAviso('Publicación eliminada correctamente.');
      }

      onActualizado?.();

    } catch (error) {
      console.error('Error al eliminar:', error);

      alert('No se pudo completar la eliminación.');
    } finally {
      setEliminandoId(null);
    }
  }

  // Guardar cambios de la publicación
  async function guardarCambios(evento, publicacion) {
    evento.preventDefault();

    if (
      !usuario?.id ||
      guardando ||
      eliminandoId !== null
    ) return;

    if (
      !formulario.titulo.trim() ||
      !formulario.descripcion.trim() ||
      formulario.precio.trim() === '' ||
      !Number.isFinite(Number(formulario.precio)) ||
      Number(formulario.precio) < 0
    ) {
      setErrorEdicion(
        'Completa los campos con valores válidos.'
      );

      return;
    }

    setGuardando(true);
    setErrorEdicion('');
    setAviso('');

    let rutaNueva = null;
    let imagenSubida = false;
    let actualizacionIntentada = false;

    try {
      let imagenUrl = publicacion.imagen_url || null;

      const rutaAnterior = obtenerRutaImagen(
        imagenUrl,
        usuario.id
      );

      // Subir nueva imagen
      if (nuevaImagen) {
        const extension = FORMATOS[nuevaImagen.type];

        rutaNueva =
          `${usuario.id}/${crypto.randomUUID()}.${extension}`;

        const { error: uploadError } = await supabase.storage
          .from('publicaciones')
          .upload(rutaNueva, nuevaImagen, {
            contentType: nuevaImagen.type,
            cacheControl: '3600',
            upsert: false,
          });

        if (uploadError) {
          throw new Error(
            `Error al subir imagen: ${uploadError.message}`
          );
        }

        imagenSubida = true;

        const { data } = supabase.storage
          .from('publicaciones')
          .getPublicUrl(rutaNueva);

        imagenUrl = data.publicUrl;

      } else if (quitarImagenActual) {
        imagenUrl = null;
      }

      // Actualizar la publicación
      actualizacionIntentada = true;

      let consulta = supabase
        .from('publicaciones')
        .update({
          titulo: formulario.titulo.trim(),
          descripcion: formulario.descripcion.trim(),
          categoria: formulario.categoria,
          precio: Number(formulario.precio),
          imagen_url: imagenUrl,
        })
        .eq('id', publicacion.id)
        .eq('usuario_id', usuario.id);

      // Evitar reemplazar una imagen modificada desde otra sesión
      consulta = publicacion.imagen_url
        ? consulta.eq('imagen_url', publicacion.imagen_url)
        : consulta.is('imagen_url', null);

      const { data, error } = await consulta
        .select(CAMPOS)
        .maybeSingle();

      if (error || !data) {
        throw error || new Error(
          'La publicación cambió. Recarga la página e inténtalo nuevamente.'
        );
      }

      // Eliminar imagen anterior solo después de guardar
      let limpiezaCorrecta = true;

      if (publicacion.imagen_url !== imagenUrl) {
        if (rutaAnterior) {
          limpiezaCorrecta = await eliminarArchivo(
            rutaAnterior
          );
        } else if (publicacion.imagen_url) {
          limpiezaCorrecta = false;
        }
      }

      setPublicaciones(actual =>
        actual.map(item =>
          item.id === publicacion.id ? data : item
        )
      );

      cancelarEdicion();

      setAviso(
        limpiezaCorrecta
          ? '¡Publicación actualizada correctamente!'
          : 'Publicación actualizada, pero quedó una imagen pendiente de limpieza.'
      );

      onActualizado?.();

    } catch (error) {
      console.error('Error al editar publicación:', error);

      let limpiezaPendiente = false;

      // Limpiar la nueva imagen cuando sea seguro
      if (imagenSubida && rutaNueva) {
        if (!actualizacionIntentada) {
          limpiezaPendiente = !(await eliminarArchivo(rutaNueva));
        } else {
          // Verificar que la nueva imagen no esté siendo utilizada
          try {
            const { data, error: consultaError } =
              await supabase
                .from('publicaciones')
                .select('imagen_url')
                .eq('id', publicacion.id)
                .eq('usuario_id', usuario.id)
                .maybeSingle();

            const { data: urlNueva } = supabase.storage
              .from('publicaciones')
              .getPublicUrl(rutaNueva);

            if (!consultaError &&
                data?.imagen_url !== urlNueva.publicUrl) {
              limpiezaPendiente =
                !(await eliminarArchivo(rutaNueva));
            } else {
              limpiezaPendiente = true;
            }
          } catch {
            limpiezaPendiente = true;
          }
        }
      }

      setErrorEdicion(
        `${error.message || 'No se pudo actualizar la publicación.'}${
          limpiezaPendiente
            ? ' Recarga la página para verificar el estado de la imagen.'
            : ''
        }`
      );

    } finally {
      setGuardando(false);
    }
  }

  if (!usuario) {
    return (
      <div className="alert alert-warning">
        Inicia sesión para ver tus publicaciones.
      </div>
    );
  }

  return (
    <section
      id="mis-publicaciones"
      className="container my-5"
    >

      {/* Encabezado */}
      <div className="mb-5">
        <h2 className="fw-bold mb-2">
          Mis publicaciones
        </h2>

        <p className="text-secondary">
          Administra, edita y organiza los trabajos
          que has publicado.
        </p>
      </div>

      {/* Avisos */}
      {aviso && (
        <div
          className={`alert ${
            aviso.includes('pendiente')
              ? 'alert-warning'
              : 'alert-success'
          }`}
          role="status"
        >
          {aviso}
        </div>
      )}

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
            Publica tu primer trabajo para comenzar
            a compartir tu talento.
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
              <div
                className="col-md-6 col-lg-4"
                key={publicacion.id}
              >
                <div className="card h-100 border-0 shadow-sm rounded-4 overflow-hidden">

                  {/* Imagen de la publicación */}
                  <ImagenPublicacion
                    url={
                      editandoId === publicacion.id
                        ? vistaPrevia ||
                          (quitarImagenActual
                            ? null
                            : publicacion.imagen_url)
                        : publicacion.imagen_url
                    }
                    titulo={publicacion.titulo}
                  />

                  <div className="card-body p-4 d-flex flex-column">

                    {editandoId === publicacion.id ? (

                      /* Formulario de edición */
                      <form
                        onSubmit={evento =>
                          guardarCambios(evento, publicacion)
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
                          disabled={guardando}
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
                          disabled={guardando}
                          required
                        />

                        {/* Editar imagen */}
                        <div className="mb-3">
                          <label
                            htmlFor={`imagen-${publicacion.id}`}
                            className="form-label fw-semibold"
                          >
                            Imagen del trabajo
                          </label>

                          <input
                            id={`imagen-${publicacion.id}`}
                            ref={inputImagenRef}
                            type="file"
                            className="form-control rounded-3"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={seleccionarImagen}
                            disabled={guardando}
                          />

                          <div className="form-text mb-2">
                            JPG, PNG o WEBP. Máximo 5 MB.
                          </div>

                          {nuevaImagen && (
                            <p className="small text-primary">
                              Nueva imagen seleccionada.
                              Guarda los cambios para aplicarla.
                            </p>
                          )}

                          {quitarImagenActual && (
                            <p className="small text-danger">
                              La imagen se eliminará al guardar.
                            </p>
                          )}

                          <div className="d-flex flex-wrap gap-2">

                            {(nuevaImagen ||
                              (publicacion.imagen_url &&
                                !quitarImagenActual)) && (
                              <button
                                type="button"
                                className="btn btn-outline-danger btn-sm rounded-pill"
                                onClick={quitarImagen}
                                disabled={guardando}
                              >
                                Quitar imagen
                              </button>
                            )}

                            {(nuevaImagen ||
                              quitarImagenActual) && (
                              <button
                                type="button"
                                className="btn btn-outline-secondary btn-sm rounded-pill"
                                onClick={restaurarImagen}
                                disabled={guardando}
                              >
                                Deshacer cambio
                              </button>
                            )}

                          </div>
                        </div>

                        <label className="form-label fw-semibold">
                          Categoría
                        </label>

                        <select
                          className="form-select rounded-3 mb-3"
                          name="categoria"
                          value={formulario.categoria}
                          onChange={cambiarCampo}
                          disabled={guardando}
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
                          disabled={guardando}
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
                            {guardando
                              ? 'Guardando...'
                              : 'Guardar'}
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
                            onClick={() =>
                              iniciarEdicion(publicacion)
                            }
                            disabled={
                              eliminandoId !== null ||
                              editandoId !== null ||
                              guardando
                            }
                          >
                            ✏️ Editar
                          </button>

                          <button
                            type="button"
                            className="btn btn-outline-danger rounded-pill flex-fill"
                            onClick={() =>
                              eliminarPublicacion(publicacion)
                            }
                            disabled={
                              eliminandoId !== null ||
                              editandoId !== null ||
                              guardando
                            }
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
