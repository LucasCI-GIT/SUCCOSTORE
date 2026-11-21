import LoginGoogle from './LoginGoogle';
import { Link, NavLink } from 'react-router-dom';

function Navbar({ cantidad }) {
  const estiloEnlace = ({ isActive }) =>
    `text-decoration-none fw-medium ${
      isActive ? 'text-primary' : 'text-secondary'
    }`;

  return (
    <nav className="navbar bg-white border-bottom shadow-sm px-4 py-3">
      <div className="container-fluid d-flex align-items-center justify-content-between gap-3">

        {/* Logo */}
        <Link
          className="navbar-brand fw-bold text-primary fs-4 m-0"
          to="/"
        >
          🛍️ SUCCOSTORE
        </Link>

        {/* Enlaces */}
        <div className="d-flex align-items-center gap-4 flex-wrap">

          <NavLink to="/" end className={estiloEnlace}>
            Inicio
          </NavLink>

          <NavLink to="/explorar" className={estiloEnlace}>
            Explorar
          </NavLink>

          <NavLink to="/publicar" className={estiloEnlace}>
            Publicar
          </NavLink>

          <NavLink
            to="/mis-publicaciones"
            className={estiloEnlace}
          >
            Mis publicaciones
          </NavLink>

          <NavLink to="/perfil" className={estiloEnlace}>
            Mi perfil
          </NavLink>

          {/* Inicio de sesión */}
          <LoginGoogle />

          {/* Carrito */}
          <Link
            to="/carrito"
            className="btn btn-outline-primary fw-semibold rounded-pill px-3"
          >
            🛒 Carrito ({cantidad})
          </Link>

        </div>
      </div>
    </nav>
  );
}

export default Navbar;
