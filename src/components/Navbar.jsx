
import LoginGoogle from './LoginGoogle';
import { Link, NavLink } from 'react-router-dom';

function Navbar({ cantidad, cantidadFavoritos = 0 }) {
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

          {/* Mis compras - NUEVO */}
          <NavLink
            to="/mis-compras"
            className={estiloEnlace}
          >
            Mis compras
          </NavLink>

          <NavLink to="/perfil" className={estiloEnlace}>
            Mi perfil
          </NavLink>

          {/* Inicio de sesión */}
          <LoginGoogle />

          {/* Favoritos */}
          <NavLink
            to="/favoritos"
            className={({ isActive }) =>
              `btn ${
                isActive ? 'btn-danger' : 'btn-outline-danger'
              } fw-semibold rounded-pill px-3 d-flex align-items-center justify-content-center gap-2`
            }
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
            </svg>

            Favoritos ({cantidadFavoritos})
          </NavLink>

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
