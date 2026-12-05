
import { useEffect, useState, useRef } from 'react';
import { supabase } from '../lib/supabase';

function useFavoritos(usuario, actualizarCatalogo = 0) {
  const usuarioId = usuario?.id ?? null;

  const [resultado, setResultado] = useState(null);
  const [operacion, setOperacion] = useState(null);
  const [errorOperacion, setErrorOperacion] = useState(null);
  const [recarga, setRecarga] = useState(0);

  const bloqueoRef = useRef(null);
  const sesionRef = useRef(null);

  useEffect(() => {
    const sesion = { usuarioId };

    sesionRef.current = sesion;

    return () => {
      if (sesionRef.current === sesion) {
        sesionRef.current = null;
      }
    };
  }, [usuarioId]);

  // Cargar favoritos del usuario
  useEffect(() => {
    let activo = true;

    async function cargarFavoritos() {
      try {
        const { data, error } = await supabase
          .from('favoritos')
          .select('publicacion_id')
          .eq('usuario_id', usuarioId)
          .order('fecha_creacion', { ascending: false });

        if (!activo) return;

        if (error) throw error;

        setResultado({
          usuarioId,
          actualizarCatalogo,
          recarga,
          favoritos: data.map(
            (favorito) => favorito.publicacion_id
          ),
          error: '',
        });
      } catch (error) {
        if (!activo) return;

        console.error('Error al cargar favoritos:', error);

        setResultado({
          usuarioId,
          actualizarCatalogo,
          recarga,
          favoritos: [],
          error: 'No se pudieron cargar tus favoritos.',
        });
      }
    }

    if (usuarioId) {
      cargarFavoritos();
    }

    return () => {
      activo = false;
    };
  }, [usuarioId, actualizarCatalogo, recarga]);

  // Mostrar únicamente favoritos de la cuenta actual
  const resultadoActual =
    usuarioId !== null &&
    resultado?.usuarioId === usuarioId &&
    resultado?.actualizarCatalogo === actualizarCatalogo &&
    resultado?.recarga === recarga;

  const favoritos = resultadoActual
    ? resultado.favoritos
    : [];

  const cargandoFavoritos =
    Boolean(usuarioId) && !resultadoActual;

  const errorCarga = resultadoActual
    ? resultado.error
    : '';

  const errorFavoritos =
    errorCarga ||
    (errorOperacion?.usuarioId === usuarioId
      ? errorOperacion.mensaje
      : '');

  const procesandoFavorito =
    operacion?.usuarioId === usuarioId
      ? operacion.publicacionId
      : null;

  // Comprobar si un producto es favorito
  function esFavorito(publicacionId) {
    return favoritos.includes(publicacionId);
  }

  // Agregar o eliminar un favorito
  async function alternarFavorito(publicacionId) {
    if (!usuarioId) {
      return {
        ok: false,
        mensaje: 'Inicia sesión para guardar favoritos.',
      };
    }

    if (!publicacionId) {
      return {
        ok: false,
        mensaje: 'Producto no válido.',
      };
    }

    if (cargandoFavoritos || errorCarga) {
      return {
        ok: false,
        mensaje: 'Los favoritos no están disponibles todavía.',
      };
    }

    const sesion = sesionRef.current;

    if (!sesion || sesion.usuarioId !== usuarioId) {
      return { ok: false, mensaje: 'Sesión no disponible.' };
    }

    if (bloqueoRef.current?.sesion === sesion) {
      return {
        ok: false,
        mensaje: 'Espera a que termine la operación anterior.',
      };
    }

    const bloqueo = { sesion };

    bloqueoRef.current = bloqueo;

    setOperacion({
      usuarioId,
      publicacionId,
    });

    setErrorOperacion(null);

    const yaEsFavorito = esFavorito(publicacionId);

    try {
      if (yaEsFavorito) {
        const { error } = await supabase
          .from('favoritos')
          .delete()
          .eq('usuario_id', usuarioId)
          .eq('publicacion_id', publicacionId);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('favoritos')
          .insert({
            usuario_id: usuarioId,
            publicacion_id: publicacionId,
          });

        // 23505 significa que el favorito ya existe
        if (error && error.code !== '23505') {
          throw error;
        }
      }

      // Evitar actualizar otra cuenta
      if (sesionRef.current !== sesion) {
        return {
          ok: false,
          mensaje: 'La sesión ha cambiado.',
        };
      }

      // Consultar nuevamente los datos de Supabase
      setRecarga((actual) => actual + 1);

      return {
        ok: true,
        mensaje: yaEsFavorito
          ? 'Producto eliminado de favoritos.'
          : 'Producto agregado a favoritos.',
      };
    } catch (error) {
      console.error('Error al modificar favorito:', error);

      const mensaje =
        'No se pudo actualizar el favorito. Inténtalo nuevamente.';

      if (sesionRef.current === sesion) {
        setErrorOperacion({
          usuarioId,
          mensaje,
        });

        setRecarga((actual) => actual + 1);
      }

      return {
        ok: false,
        mensaje,
      };
    } finally {
      if (bloqueoRef.current === bloqueo) {
        bloqueoRef.current = null;
      }

      if (sesionRef.current === sesion) {
        setOperacion(null);
      }
    }
  }

  // Permitir volver a consultar los favoritos
  function recargarFavoritos() {
    setErrorOperacion(null);
    setRecarga((actual) => actual + 1);
  }

  return {
    favoritos,
    cantidadFavoritos: favoritos.length,
    cargandoFavoritos,
    procesandoFavorito,
    errorFavoritos,
    esFavorito,
    alternarFavorito,
    recargarFavoritos,
  };
}

export default useFavoritos;
