import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

function PerfilUsuario() {
  const [usuario, setUsuario] = useState(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setUsuario(data.user);
    });

    const { data: { subscription } } =
      supabase.auth.onAuthStateChange((_evento, sesion) => {
        setUsuario(sesion?.user ?? null);
      });

    return () => subscription.unsubscribe();
  }, []);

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
          {foto && (
            <img
              src={foto}
              alt="Foto de perfil"
              width="65"
              height="65"
              className="rounded-circle"
              referrerPolicy="no-referrer"
            />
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
