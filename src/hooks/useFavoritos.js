
import { useEffect, useState, useRef } from 'react';
import { supabase } from '../lib/supabase';

function useFavoritos(usuario, actualizarCatalogo = 0) {
  const usuarioId = usuario?.id ?? null;

  const [sesionActual, setSesionActual] = useState({
    usuarioId,
    generacion: 0,
  });

  const [resultado, setResultado] = useState(null);
  const [operacion, setOperacion] = useState(null);
  const [errorOperacion, setErrorOperacion] = useState(null);
  const [recarga, setRecarga] = useState(0);

  const bloqueoRef = useRef(null);
  const sesionRef = useRef(null);

  // Detectar cambios de cuenta o cierre de sesión
  if (sesionActual.usuarioId !== usuarioId) {
    setSesionActual({
      usuarioId,
      generacion: sesionActual.generacion + 1,
    });
  }

  const generacion = sesionActual.generacion;

  // Identificar cada sesión de manera independiente
  useEffect(() => {
    const sesion = {
      usuarioId,
      generacion,
    };

    sesionRef.current = sesion;

    return () => {
      if (sesionRef.current === sesion) {
        sesionRef.current = null;
      }
    };
  }, [usuarioId, generacion]);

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
          generacion,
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
          generacion,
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
  }, [
    usuarioId,
    generacion,
    actualizarCatalogo,
    recarga,
  ]);

  // Mostrar únicamente datos de la sesión actual
  const resultadoActual =
    usuarioId !== null &&
    resultado?.usuarioId === usuarioId &&
    resultado?.generacion === generacion &&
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
    (
      errorOperacion?.usuarioId === usuarioId &&
      errorOperacion?.generacion === generacion
        ? errorOperacion.mensaje
        : ''
    );

  const procesandoFavorito =
    operacion?.usuarioId === usuarioId &&
    operacion?.generacion === generacion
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

    if (
      !sesion ||
      sesion.usuarioId !== usuarioId ||
      sesion.generacion !== generacion
    ) {
      return {
        ok: false,
        mensaje: 'Sesión no disponible.',
      };
    }

    if (bloqueoRef.current) {
      return {
        ok: false,
        mensaje: 'Espera a que termine la operación anterior.',
      };
    }

    const bloqueo = { sesion };

    bloqueoRef.current = bloqueo;

    setOperacion({
      usuarioId,
      generacion,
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

        // Evitar errores por favoritos duplicados
        if (error && error.code !== '23505') {
          throw error;
        }
      }

      if (sesionRef.current !== sesion) {
        return {
          ok: false,
          mensaje: 'La sesión ha cambiado.',
        };
      }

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
          generacion,
          mensaje,
        });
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

      // Volver a consultar los datos cuando termine
      // la solicitud, incluso si cambió la sesión
      if (sesionRef.current?.usuarioId) {
        setRecarga((actual) => actual + 1);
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
