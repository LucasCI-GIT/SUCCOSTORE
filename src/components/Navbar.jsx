function Navbar({ cantidad }) {
  return (
    <nav className="navbar navbar-dark bg-dark px-4 py-3">
      <a className="navbar-brand fw-bold" href="/">
        🛍️ SUCCOSTORE
      </a>
      <a className="text-white text-decoration-none" href="#carrito">
        🛒 Carrito ({cantidad})
      </a>
    </nav>
  );
}

export default Navbar;
