
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

function PerfilPublico({ usuarioId, perfilPrivadoListo }) {
  const [nombrePublico, setNombrePublico] = useState('');
  const [perfilExistente, setPerfilExistente] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [eliminando, setEliminando] = useState(false);
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');
  const [errorCarga, setErrorCarga] = useState('');

  useEffect(() => {
    let activo = true;

    async function cargarPerfilPublico() {
      try {
        const { data, error } = await supabase
          .from('perfiles_publicos')
          .select('nombre_publico')
          .eq('id', usuarioId)
          .maybeSingle();

        if (!activo) return;

        if (error) throw error;

        if (data) {
          setNombrePublico(data.nombre_publico);
          setPerfilExistente(true);
        }
      } catch (error) {
        if (!activo) return;

        console.error('Error al cargar perfil público:', error);
        setErrorCarga('No se pudo cargar tu perfil público.');
      } finally {
        if (activo) {
          setCargando(false);
        }
      }
    }

    cargarPerfilPublico();

    return () => {
      activo = false;
    };
  }, [usuarioId]);

  async function guardarPerfilPublico(evento) {
    evento.preventDefault();

    if (guardando || eliminando || !perfilPrivadoListo) return;

    setMensaje('');
    setError('');

    const alias = nombrePublico.trim();

    if (!alias || alias.length > 60) {
      setError('Ingresa un alias de entre 1 y 60 caracteres.');
      return;
    }

    setGuardando(true);

    try {
      const { error } = await supabase
        .from('perfiles_publicos')
        .upsert(
          {
            id: usuarioId,
            nombre_publico: alias,
          },
          { onConflict: 'id' }
        );

      if (error) throw error;

      setNombrePublico(alias);
      setPerfilExistente(true);
      setMensaje('Tu perfil público se guardó correctamente.');
    } catch (error) {
      console.error('Error al guardar perfil público:', error);
      setError('No se pudo guardar tu perfil público.');
    } finally {
      setGuardando(false);
    }
  }

  async function eliminarPerfilPublico() {
    if (guardando || eliminando) return;

    const confirmar = window.confirm(
      '¿Deseas eliminar tu perfil público? Tus publicaciones y tu cuenta no se eliminarán.'
    );

    if (!confirmar) return;

    setMensaje('');
    setError('');
    setEliminando(true);

    try {
      const { error } = await supabase
        .from('perfiles_publicos')
        .delete()
        .eq('id', usuarioId);

      if (error) throw error;

      setNombrePublico('');
      setPerfilExistente(false);
      setMensaje('Tu perfil público fue eliminado correctamente.');
    } catch (error) {
      console.error('Error al eliminar perfil público:', error);
      setError('No se pudo eliminar tu perfil público.');
    } finally {
      setEliminando(false);
    }
  }

  const ocupado = guardando || eliminando;

  return (
    <div
      className="card border-0 shadow-sm rounded-4 mx-auto mt-4"
      style={{ maxWidth: '700px' }}
    >
      <div className="card-body p-4 p-lg-5">

        <div className="d-flex align-items-center gap-3 mb-3">
          <i className="bi bi-person-badge fs-2 text-primary" />

          <h4 className="fw-bold mb-0">
            Mi perfil público
          </h4>
        </div>

        <p className="text-secondary mb-4">
          Personaliza cómo aparecerás ante los demás usuarios
          de SUCCOSTORE.
        </p>

        {cargando ? (
          <div className="text-center py-4">
            <div
              className="spinner-border text-primary"
              role="status"
            >
              <span className="visually-hidden">
                Cargando...
              </span>
            </div>

            <p className="text-secondary mt-3 mb-0">
              Cargando perfil público...
            </p>
          </div>
        ) : errorCarga ? (
          <div className="alert alert-danger" role="alert">
            {errorCarga}
          </div>
        ) : (
          <>
            <div className="bg-light rounded-4 p-4 mb-4">

              <p className="small text-secondary mb-3">
                Vista previa
              </p>

              <div className="d-flex align-items-center gap-3">

                <div
                  className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center flex-shrink-0"
                  style={{
                    width: '65px',
                    height: '65px',
                  }}
                >
                  <span className="fs-3 fw-bold">
                    {nombrePublico.trim().charAt(0).toUpperCase() || '?'}
                  </span>
                </div>

                <div className="text-break">
                  <h5 className="fw-bold mb-1">
                    {nombrePublico.trim() || 'Tu alias público'}
                  </h5>

                  <p className="text-secondary small mb-0">
                    Vendedor de SUCCOSTORE
                  </p>
                </div>

              </div>
            </div>

            <form onSubmit={guardarPerfilPublico}>

              <div className="mb-3">
                <label
                  htmlFor="nombrePublico"
                  className="form-label fw-semibold"
                >
                  Nombre público o alias
                </label>

                <input
                  id="nombrePublico"
                  type="text"
                  className="form-control rounded-3 py-3"
                  placeholder="Ejemplo: Diseño Creativo"
                  value={nombrePublico}
                  maxLength={60}
                  required
                  disabled={ocupado}
                  onChange={(evento) => {
                    setNombrePublico(evento.target.value);
                    setMensaje('');
                    setError('');
                  }}
                />

                <div className="text-end text-secondary small mt-1">
                  {nombrePublico.length}/60 caracteres
                </div>
              </div>

              <div className="alert alert-info rounded-3 small">
                <i className="bi bi-shield-check me-2" />

                Este alias será visible públicamente.
                Evita utilizar tu nombre completo, correo,
                teléfono u otros datos personales.
                Tu información de Google no se publicará
                automáticamente.
              </div>

              {!perfilPrivadoListo && (
                <p className="text-secondary small">
                  El perfil privado debe guardarse correctamente
                  antes de crear el perfil público.
                </p>
              )}

              {error && (
                <div className="alert alert-danger" role="alert">
                  {error}
                </div>
              )}

              {mensaje && (
                <div className="alert alert-success" role="status">
                  {mensaje}
                </div>
              )}

              <button
                type="submit"
                className="btn btn-primary rounded-pill w-100 py-3 fw-semibold"
                disabled={
                  ocupado ||
                  !perfilPrivadoListo ||
                  !nombrePublico.trim()
                }
              >
                {guardando
                  ? 'Guardando...'
                  : perfilExistente
                    ? 'Actualizar perfil público'
                    : 'Crear perfil público'}
              </button>

              {perfilExistente && (
                <button
                  type="button"
                  className="btn btn-outline-danger rounded-pill w-100 mt-3 py-2"
                  disabled={ocupado}
                  onClick={eliminarPerfilPublico}
                >
                  {eliminando
                    ? 'Eliminando...'
                    : 'Eliminar perfil público'}
                </button>
              )}

            </form>
          </>
        )}

      </div>
    </div>
  );
}

function PerfilUsuario() {
  const [usuario, setUsuario] = useState(null);
  const [perfilGuardadoId, setPerfilGuardadoId] = useState(null);

  useEffect(() => {
    let activo = true;

    async function cargarUsuario() {
      const { data, error } = await supabase.auth.getUser();

      if (error) {
        console.error('Error al obtener usuario:', error.message);
        return;
      }

      if (activo) {
        setUsuario(data.user);
      }
    }

    cargarUsuario();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_evento, sesion) => {
      setUsuario(sesion?.user ?? null);
    });

    return () => {
      activo = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!usuario) return;

    let activo = true;

    async function guardarPerfil() {
      const nombre =
        usuario.user_metadata?.full_name ||
        usuario.email?.split('@')[0] ||
        'Usuario';

      const foto = usuario.user_metadata?.avatar_url || null;

      const { error } = await supabase
        .from('perfiles')
        .upsert(
          {
            id: usuario.id,
            nombre,
            correo: usuario.email,
            foto_url: foto,
          },
          { onConflict: 'id' }
        );

      if (!activo) return;

      if (error) {
        setPerfilGuardadoId(null);
        console.error('Error al guardar perfil:', error.message);
      } else {
        setPerfilGuardadoId(usuario.id);
        console.log('Perfil guardado correctamente en Supabase');
      }
    }

    guardarPerfil();

    return () => {
      activo = false;
    };
  }, [usuario]);

  if (!usuario) return null;

  const nombre =
    usuario.user_metadata?.full_name ||
    usuario.email?.split('@')[0] ||
    'Usuario';

  const foto = usuario.user_metadata?.avatar_url;

  return (
    <section id="perfil" className="container my-5">

      {/* Encabezado */}
      <div className="text-center mb-5">
        <h2 className="fw-bold mb-3">
          Mi perfil
        </h2>

        <p className="text-secondary">
          Consulta tu información personal en SUCCOSTORE.
        </p>
      </div>

      {/* Tarjeta del perfil privado */}
      <div
        className="card border-0 shadow-sm rounded-4 overflow-hidden mx-auto"
        style={{ maxWidth: '700px' }}
      >

        {/* Fondo superior */}
        <div
          style={{
            height: '130px',
            background: 'linear-gradient(135deg, #2563eb, #60a5fa)',
          }}
        />

        <div className="card-body text-center px-4 pb-5">

          {/* Fotografía del usuario */}
          <div
            className="d-flex justify-content-center"
            style={{ marginTop: '-45px' }}
          >
            {foto ? (
              <img
                src={foto}
                alt="Foto de perfil"
                width="90"
                height="90"
                className="rounded-circle border border-4 border-white shadow-sm"
                style={{ objectFit: 'cover' }}
                referrerPolicy="no-referrer"
              />
            ) : (
              <div
                className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center border border-4 border-white shadow-sm"
                style={{
                  width: '90px',
                  height: '90px',
                }}
              >
                <span className="fs-2 fw-bold">
                  {nombre.charAt(0).toUpperCase()}
                </span>
              </div>
            )}
          </div>

          {/* Nombre */}
          <h4 className="fw-bold mt-3 mb-2">
            {nombre}
          </h4>

          <span className="badge bg-primary-subtle text-primary rounded-pill px-3 py-2 mb-4">
            Miembro de SUCCOSTORE
          </span>

          {/* Información privada */}
          <div className="bg-light rounded-4 p-4 text-start mt-3">

            <div className="mb-3">
              <p className="text-secondary small mb-1">
                Nombre completo
              </p>

              <p className="fw-semibold mb-0">
                {nombre}
              </p>
            </div>

            <hr />

            <div>
              <p className="text-secondary small mb-1">
                Correo electrónico
              </p>

              <p className="fw-semibold mb-0 text-break">
                {usuario.email}
              </p>
            </div>

          </div>

          <p className="text-secondary small mt-3 mb-0">
            <i className="bi bi-lock me-1" />
            Información privada de tu cuenta
          </p>

        </div>
      </div>

      {/* Perfil público independiente */}
      <PerfilPublico
        key={usuario.id}
        usuarioId={usuario.id}
        perfilPrivadoListo={perfilGuardadoId === usuario.id}
      />

    </section>
  );
}

export default PerfilUsuario;
