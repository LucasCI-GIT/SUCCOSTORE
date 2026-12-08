
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

const modoPruebas =
  import.meta.env.DEV &&
  import.meta.env.MODE === 'testing' &&
  import.meta.env.VITE_SUPABASE_URL === 'http://127.0.0.1:54321';

const modoDemo =
  import.meta.env.VITE_APP_DEMO === 'true' &&
  import.meta.env.VITE_SUPABASE_URL ===
    'https://rnraddjiyviegwyifzhr.supabase.co';

const accesoConCorreo = modoPruebas || modoDemo;

const configuracionInvalida =
  (import.meta.env.MODE === 'testing' && !modoPruebas) ||
  (import.meta.env.VITE_APP_DEMO === 'true' && !modoDemo) ||
  (import.meta.env.VITE_SUPABASE_URL ===
    'https://rnraddjiyviegwyifzhr.supabase.co' && !modoDemo);

function LoginGoogle() {
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [procesando, setProcesando] = useState(false);
  const [errorLogin, setErrorLogin] = useState('');

  useEffect(() => {
    if (configuracionInvalida) return;

    let activo = true;

    supabase.auth.getUser().then(({ data, error }) => {
      if (!activo) return;

      if (error && error.name !== 'AuthSessionMissingError') {
        console.error('Error de autenticación:', error.message);
      }

      setUsuario(data?.user ?? null);
      setCargando(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (!activo) return;

        setUsuario(session?.user ?? null);
        setCargando(false);
      }
    );

    return () => {
      activo = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const iniciarSesion = async () => {
    if (accesoConCorreo || configuracionInvalida) return;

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

  const iniciarSesionCorreo = async (evento) => {
    evento.preventDefault();

    if (
      !accesoConCorreo ||
      configuracionInvalida ||
      procesando
    ) return;

    setErrorLogin('');
    setProcesando(true);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: correo.trim(),
        password: contrasena,
      });

      if (error) {
        setErrorLogin(
          'No se pudo iniciar sesión. Verifica tus credenciales.'
        );
        return;
      }

      setCorreo('');
    } catch {
      setErrorLogin('Ocurrió un error al conectar con Supabase.');
    } finally {
      setContrasena('');
      setProcesando(false);
    }
  };

  const cerrarSesion = async () => {
    const { error } = await supabase.auth.signOut();

    if (error) {
      alert('No se pudo cerrar sesión.');
    }
  };

  if (configuracionInvalida) {
    return (
      <span className="text-danger small">
        Configuración de entorno incorrecta.
      </span>
    );
  }

  if (cargando) {
    return <span className="text-secondary">Cargando...</span>;
  }

  if (usuario) {
    return (
      <div className="d-flex align-items-center gap-2">
        {modoPruebas && (
          <span className="badge bg-warning text-dark">
            LOCAL
          </span>
        )}

        {modoDemo && (
          <span className="badge bg-info text-dark">
            DEMO
          </span>
        )}

        <span className="text-secondary small fw-medium">
          Hola, {usuario.user_metadata?.full_name || usuario.email}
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

  if (accesoConCorreo) {
    return (
      <div className="dropdown">
        <button
          type="button"
          className={`btn ${
            modoDemo ? 'btn-primary' : 'btn-warning'
          } btn-sm rounded-pill px-3 dropdown-toggle`}
          data-bs-toggle="dropdown"
          data-bs-auto-close="outside"
          aria-expanded="false"
        >
          {modoDemo ? 'Iniciar sesión' : 'Acceso de prueba'}
        </button>

        <div
          className="dropdown-menu dropdown-menu-end p-3 shadow"
          style={{ minWidth: '280px' }}
        >
          <h6 className="fw-bold mb-2">
            {modoDemo ? 'Acceso académico' : 'Supabase local'}
          </h6>

          <p className="small text-secondary">
            {modoDemo
              ? 'Bienvenido a la demostración de SUCCOSTORE.'
              : 'Acceso exclusivo para usuarios ficticios.'}
          </p>

          <form onSubmit={iniciarSesionCorreo}>
            <div className="mb-3">
              <label
                htmlFor="correo-prueba"
                className="form-label small"
              >
                Correo electrónico
              </label>

              <input
                id="correo-prueba"
                type="email"
                className="form-control form-control-sm"
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                placeholder={
                  modoDemo
                    ? 'Correo de acceso'
                    : 'Correo de prueba'
                }
                autoComplete="username"
                required
                disabled={procesando}
              />
            </div>

            <div className="mb-3">
              <label
                htmlFor="contrasena-prueba"
                className="form-label small"
              >
                Contraseña
              </label>

              <input
                id="contrasena-prueba"
                type="password"
                className="form-control form-control-sm"
                value={contrasena}
                onChange={(e) => setContrasena(e.target.value)}
                autoComplete="current-password"
                required
                disabled={procesando}
              />
            </div>

            {errorLogin && (
              <div className="alert alert-danger small py-2" role="alert">
                {errorLogin}
              </div>
            )}

            <button
              type="submit"
              className="btn btn-primary btn-sm w-100"
              disabled={procesando}
            >
              {procesando ? 'Iniciando sesión...' : 'Iniciar sesión'}
            </button>
          </form>
        </div>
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
