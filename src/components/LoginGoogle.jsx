
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

function LoginGoogle() {
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    supabase.auth.getUser().then(({ data, error }) => {
      if (error && error.name !== 'AuthSessionMissingError') {
  console.error('Error de autenticación:', error.message);
}

      setUsuario(data?.user ?? null);
      setCargando(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUsuario(session?.user ?? null);
        setCargando(false);
      }
    );

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  const iniciarSesion = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
      },
    });

    if (error) {
      console.error(error.message);
      alert('No se pudo iniciar sesión con Google.');
    }
  };

  const cerrarSesion = async () => {
    const { error } = await supabase.auth.signOut();

    if (error) {
      alert('No se pudo cerrar sesión.');
    }
  };
  
  if (cargando) {
  return <span className="text-secondary">Cargando...</span>;
}

  if (usuario) {
    return (
      <div className="d-flex align-items-center gap-2">
        <span className="text-secondary small fw-medium">
  Hola, {usuario.user_metadata?.full_name ||
    usuario.email}
</span>

        <button
          type="button"
          className="btn btn-outline-danger btn-sm rounded-pill px-3"
          onClick={cerrarSesion}
        >
          Cerrar sesión
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      className="btn btn-primary btn-sm rounded-pill px-3"
      onClick={iniciarSesion}
    >
      Continuar con Google
    </button>
  );
}

export default LoginGoogle;
