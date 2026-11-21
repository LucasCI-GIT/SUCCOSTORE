
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

function PerfilUsuario() {
  const [usuario, setUsuario] = useState(null);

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

      if (error) {
        console.error('Error al guardar perfil:', error.message);
      } else {
        console.log('Perfil guardado correctamente en Supabase');
      }
    }

    guardarPerfil();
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

    {/* Tarjeta del perfil */}
    <div
      className="card border-0 shadow-sm rounded-4 overflow-hidden mx-auto"
      style={{ maxWidth: '700px' }}
    >

      {/* Fondo superior */}
      <div
        style={{
          height: '130px',
          background: 'linear-gradient(135deg, #2563eb, #60a5fa)'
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
                height: '90px'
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

        {/* Información */}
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

      </div>
    </div>
  </section>
);

}

export default PerfilUsuario;
