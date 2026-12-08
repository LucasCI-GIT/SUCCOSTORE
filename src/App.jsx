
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
import MisCompras from './components/MisCompras';
import useFavoritos from './hooks/useFavoritos';

// NO ELIMINAR AUN - TEST
// import { productos } from './data/products';

import './App.css';

// Separar el carrito local del carrito de Cloud
const CLAVE_CARRITO =
  `succostore_carrito_${import.meta.env.VITE_SUPABASE_URL}`;

// Recuperar carrito almacenado
function cargarCarrito() {
  try {
    const guardado = localStorage.getItem(CLAVE_CARRITO);

    if (!guardado) {
      return [];
    }

    const productos = JSON.parse(guardado);

    if (!Array.isArray(productos)) {
      return [];
    }

    const ids = new Set();

    return productos.filter(producto => {
      if (
        !producto ||
        !producto.id ||
        producto.precio == null ||
        producto.precio === '' ||
        !Number.isFinite(Number(producto.precio)) ||
        Number(producto.precio) < 0 ||
        ids.has(producto.id)
      ) {
        return false;
      }

      ids.add(producto.id);
      return true;
    });
  } catch {
    return [];
  }
}

function App() {
  const [carrito, setCarrito] = useState(cargarCarrito);
  const [usuario, setUsuario] = useState(null);
  const [actualizarCatalogo, setActualizarCatalogo] = useState(0);

  const sistemaFavoritos = useFavoritos(
    usuario,
    actualizarCatalogo
  );

  // Guardar carrito cuando cambie
  useEffect(() => {
    try {
      localStorage.setItem(
        CLAVE_CARRITO,
        JSON.stringify(carrito)
      );
    } catch {
      console.warn('No se pudo guardar el carrito.');
    }
  }, [carrito]);

  // Administrar sesión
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

  // Agregar producto evitando duplicados
  function agregarAlCarrito(producto) {
    if (
      !producto?.id ||
      producto.precio == null ||
      producto.precio === '' ||
      !Number.isFinite(Number(producto.precio)) ||
      Number(producto.precio) < 0
    ) {
      return;
    }

    setCarrito(actual => {
      const existe = actual.some(
        item => item.id === producto.id
      );

      if (existe) {
        return actual;
      }

      return [...actual, producto];
    });
  }

  // Eliminar producto
  function quitarDelCarrito(indice) {
    setCarrito(actual =>
      actual.filter((_, i) => i !== indice)
    );
  }

  // Vaciar carrito
  function vaciarCarrito() {
    setCarrito([]);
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

        {/* Explorar */}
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

        {/* Carrito */}
        <Route
          path="/carrito"
          element={
            <main className="container py-5">
              <Cart
                carrito={carrito}
                quitarDelCarrito={quitarDelCarrito}
                vaciarCarrito={vaciarCarrito}
                usuario={usuario}
              />
            </main>
          }
        />

        {/* Mis compras - NUEVO */}
        <Route
          path="/mis-compras"
          element={
            <main className="container py-5">
              <MisCompras usuario={usuario} />
            </main>
          }
        />

        {/* Mis publicaciones */}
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

        {/* Publicar trabajos */}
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

        {/* Mi perfil */}
        <Route
          path="/perfil"
          element={
            <main className="container py-5">
              <PerfilUsuario />
            </main>
          }
        />

        {/* Detalles del producto */}
        <Route
          path="/producto/:id"
          element={
            <ProductDetail
              agregarAlCarrito={agregarAlCarrito}
              sistemaFavoritos={sistemaFavoritos}
            />
          }
        />

        {/* Favoritos */}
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
