import { useState } from 'react';

const FONDO = 'linear-gradient(135deg, #eff6ff, #dbeafe)';

const VARIANTES = {
  catalogo: {
    clase: 'producto-imagen overflow-hidden',
    contenedor: {
      height: '220px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    },
    imagen: {
      width: '100%',
      height: '100%',
      objectFit: 'cover',
    },
    carga: 'lazy',
  },

  publicacion: {
    clase: 'overflow-hidden d-flex align-items-center justify-content-center',
    contenedor: {
      height: '220px',
      background: FONDO,
    },
    imagen: {
      width: '100%',
      height: '100%',
      objectFit: 'cover',
    },
    tamanoEmoji: '55px',
    carga: 'lazy',
  },

  detalle: {
    clase: 'rounded-4 overflow-hidden d-flex align-items-center justify-content-center',
    contenedor: {
      minHeight: '350px',
      background: FONDO,
    },
    imagen: {
      width: '100%',
      maxHeight: '500px',
      objectFit: 'contain',
    },
    tamanoEmoji: '100px',
  },

  carrito: {
    clase: 'rounded-3 d-flex align-items-center justify-content-center flex-shrink-0 overflow-hidden',
    contenedor: {
      width: '70px',
      height: '70px',
      background: FONDO,
      fontSize: '30px',
    },
    claseImagen: 'w-100 h-100',
    imagen: {
      objectFit: 'cover',
    },
  },
};

function ImagenContenido({
  url,
  titulo,
  variante,
  emoji,
}) {
  const [errorImagen, setErrorImagen] = useState(false);

  const configuracion = Object.hasOwn(VARIANTES, variante)
    ? VARIANTES[variante]
    : VARIANTES.catalogo;

  return (
    <div
      className={configuracion.clase}
      style={configuracion.contenedor}
    >
      {url && !errorImagen ? (
        <img
          src={url}
          alt={titulo}
          className={configuracion.claseImagen}
          loading={configuracion.carga}
          onError={() => setErrorImagen(true)}
          style={configuracion.imagen}
        />
      ) : variante === 'carrito' ? (
        emoji || '🎨'
      ) : (
        <span
          style={{
            fontSize: configuracion.tamanoEmoji,
          }}
        >
          {emoji || '🎨'}
        </span>
      )}
    </div>
  );
}

function ImagenProducto({
  url,
  titulo = '',
  variante = 'catalogo',
  emoji = '🎨',
}) {
  return (
    <ImagenContenido
      key={url || 'sin-imagen'}
      url={url}
      titulo={titulo}
      variante={variante}
      emoji={emoji}
    />
  );
}

export default ImagenProducto;
