
import { useState } from 'react';

import Navbar from './components/Navbar';
import Hero from './components/Hero';
import ProductList from './components/ProductList';
import Cart from './components/Cart';
import PerfilUsuario from './components/PerfilUsuario';

//  NO ELIMINAR AUN - TEST   import { productos } from './data/products';

import './App.css';

function App() {
  const [carrito, setCarrito] = useState([]);

  function agregarAlCarrito(producto) {
    setCarrito(actual => [...actual, producto]);
  }

  function quitarDelCarrito(indice) {
    setCarrito(actual =>
      actual.filter((_, i) => i !== indice)
    );
  }

  return (
    <>
      <Navbar cantidad={carrito.length} />

      <Hero />

      <PerfilUsuario/>

      <main className="container py-5">
        <ProductList
          agregarAlCarrito={agregarAlCarrito}
        />

        <Cart
          carrito={carrito}
          quitarDelCarrito={quitarDelCarrito}
        />
      </main>

      <footer className="bg-dark text-white text-center py-4">
        SUCCOSTORE © 2026 — Talento estudiantil
      </footer>
    </>
  );
}

export default App;
