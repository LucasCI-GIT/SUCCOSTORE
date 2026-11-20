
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
    <section className="container my-4">
      <div className="card shadow-sm">
        <div className="card-body d-flex align-items-center gap-3">
          {foto ? (
            <img
              src={foto}
              alt="Foto de perfil"
              width="65"
              height="65"
              className="rounded-circle"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div
              className="rounded-circle bg-secondary text-white d-flex align-items-center justify-content-center"
              style={{ width: 65, height: 65, flexShrink: 0 }}
            >
              <span className="fs-3">
                {nombre.charAt(0).toUpperCase()}
              </span>
            </div>
          )}

          <div>
            <h5 className="mb-1">Mi perfil</h5>
            <p className="mb-1">
              <strong>Nombre:</strong> {nombre}
            </p>
            <p className="mb-0">
              <strong>Correo:</strong> {usuario.email}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

export default PerfilUsuario;
