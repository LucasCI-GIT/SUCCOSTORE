import { useEffect, useState } from 'react';
import { Routes, Route } from 'react-router-dom';
import { supabase } from './lib/supabase';

import Navbar from './components/Navbar';
import Hero from './components/Hero';
import ProductList from './components/ProductList';
import Cart from './components/Cart';
import PerfilUsuario from './components/PerfilUsuario';
import PublicarTrabajo from './components/PublicarTrabajo';
import MisPublicaciones from './components/MisPublicaciones';
import ProductDetail from './components/ProductDetail';
import Favoritos from './components/Favoritos';
import useFavoritos from './hooks/useFavoritos';

// NO ELIMINAR AUN - TEST
// import { productos } from './data/products';

import './App.css';

function App() {
  const [carrito, setCarrito] = useState([]);
  const [usuario, setUsuario] = useState(null);
  const [actualizarCatalogo, setActualizarCatalogo] = useState(0);
const sistemaFavoritos = useFavoritos(
  usuario,
  actualizarCatalogo
);

  useEffect(() => {
    let activo = true;

    supabase.auth.getUser().then(({ data }) => {
      if (activo) {
        setUsuario(data.user);
      }
    });

    const { data: { subscription } } =
      supabase.auth.onAuthStateChange((_evento, sesion) => {
        setUsuario(sesion?.user ?? null);
      });

    return () => {
      activo = false;
      subscription.unsubscribe();
    };
  }, []);

  function agregarAlCarrito(producto) {
    setCarrito(actual => [...actual, producto]);
  }

  function quitarDelCarrito(indice) {
    setCarrito(actual =>
      actual.filter((_, i) => i !== indice)
    );
  }

  // Actualizar catálogo después de publicar
  function actualizarPublicaciones() {
    setActualizarCatalogo(actual => actual + 1);
  }

  
return (
  <>
    <Navbar
  cantidad={carrito.length}
  cantidadFavoritos={sistemaFavoritos.cantidadFavoritos}
/>

    <Routes>
      {/* Página de inicio */}
      
{/* Página de inicio */}
<Route
  path="/"
  element={
    <>
      <Hero />

      <main className="container py-5">
        <h2 className="fw-bold text-center mb-3">
          Bienvenido a SUCCOSTORE
        </h2>

        <p className="text-center text-muted mb-4">
          Un espacio donde los estudiantes pueden
          descubrir, compartir y ofrecer sus trabajos.
        </p>

        <ProductList
  agregarAlCarrito={agregarAlCarrito}
  actualizarCatalogo={actualizarCatalogo}
  sistemaFavoritos={sistemaFavoritos}
/>
      </main>
    </>
  }
/>


      {/* Página independiente para explorar */}
      <Route
        path="/explorar"
        element={
          <main className="container py-5">
            <ProductList
              agregarAlCarrito={agregarAlCarrito}
              actualizarCatalogo={actualizarCatalogo}
              sistemaFavoritos={sistemaFavoritos}
            />
          </main>
        }
      />

{/* Página independiente del carrito */}
<Route
  path="/carrito"
  element={
    <main className="container py-5">
      <Cart
        carrito={carrito}
        quitarDelCarrito={quitarDelCarrito}
      />
    </main>
  }
/>


{/* Página independiente de Mis publicaciones */}
<Route
  path="/mis-publicaciones"
  element={
    <main className="container py-5">
      {usuario ? (
        <MisPublicaciones
          usuario={usuario}
          actualizarCatalogo={actualizarCatalogo}
          onActualizado={actualizarPublicaciones}
        />
      ) : (
        <div className="alert alert-warning">
          Inicia sesión para administrar tus publicaciones.
        </div>
      )}
    </main>
  }
/>


{/* Página independiente para publicar trabajos */}
<Route
  path="/publicar"
  element={
    <main className="container py-5">
      {usuario ? (
        <PublicarTrabajo
          onPublicado={actualizarPublicaciones}
        />
      ) : (
        <div className="alert alert-warning">
          Inicia sesión con Google para publicar tus trabajos.
        </div>
      )}
    </main>
  }
/>


{/* Página independiente de Mi perfil */}
<Route
  path="/perfil"
  element={
    <main className="container py-5">
      <PerfilUsuario />
    </main>
  }
/>

{/* Página individual del producto */}
<Route
  path="/producto/:id"
  element={
    <ProductDetail
      agregarAlCarrito={agregarAlCarrito}
      sistemaFavoritos={sistemaFavoritos}
    />
  }
/>


{/* Página independiente de favoritos */}
<Route
  path="/favoritos"
  element={
    <Favoritos
      key={usuario?.id ?? 'visitante'}
      usuario={usuario}
      sistemaFavoritos={sistemaFavoritos}
      agregarAlCarrito={agregarAlCarrito}
    />
  }
/>



    </Routes>
    

    <footer className="bg-dark text-white text-center py-4">
      SUCCOSTORE © 2026 — Talento estudiantil
    </footer>
  </>
);

}

export default App;
