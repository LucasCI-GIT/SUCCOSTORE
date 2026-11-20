
import LoginGoogle from './LoginGoogle';

function Navbar({ cantidad }) {
  return (
    <nav className="navbar navbar-dark bg-dark px-4 py-3">
      <a className="navbar-brand fw-bold" href="/">
        🛍️ SUCCOSTORE
      </a>

      <div className="d-flex align-items-center gap-3">
        <LoginGoogle />

        <a
          className="text-white text-decoration-none"
          href="#carrito"
        >
          🛒 Carrito ({cantidad})
        </a>
      </div>
    </nav>
  );
}

export default Navbar;
