import { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';

const FORMATOS_PERMITIDOS = [
  'image/jpeg',
  'image/png',
  'image/webp',
];

const TAMANO_MAXIMO = 5 * 1024 * 1024;

function PublicarTrabajo({ onPublicado }) {
  const [titulo, setTitulo] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [categoria, setCategoria] = useState('Diseño');
  const [precio, setPrecio] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [guardando, setGuardando] = useState(false);

  // Estados para la imagen
  const [imagen, setImagen] = useState(null);
  const [vistaPrevia, setVistaPrevia] = useState('');

  const inputImagenRef = useRef(null);

  // Liberar la URL temporal cuando cambia o se desmonta el componente
  useEffect(() => {
    if (!vistaPrevia) return;

    return () => URL.revokeObjectURL(vistaPrevia);
  }, [vistaPrevia]);

  // Seleccionar y validar imagen
  function seleccionarImagen(e) {
    const archivo = e.target.files?.[0];

    if (!archivo) return;

    setMensaje('');

    if (!FORMATOS_PERMITIDOS.includes(archivo.type)) {
      setMensaje('Selecciona una imagen JPG, PNG o WEBP.');
      quitarImagen();
      return;
    }

    if (archivo.size > TAMANO_MAXIMO) {
      setMensaje('La imagen no debe superar los 5 MB.');
      quitarImagen();
      return;
    }

    setImagen(archivo);
    setVistaPrevia(URL.createObjectURL(archivo));
  }

  // Quitar imagen seleccionada
  function quitarImagen() {
    setImagen(null);
    setVistaPrevia('');

    if (inputImagenRef.current) {
      inputImagenRef.current.value = '';
    }
  }

  async function publicar(e) {
    e.preventDefault();

    if (guardando) return;

    setMensaje('');
    setGuardando(true);

    let rutaImagen = null;
    let imagenSubida = false;

    try {
      const { data: { user }, error: authError } =
        await supabase.auth.getUser();

      if (authError || !user) {
        setMensaje('Debes iniciar sesión para publicar.');
        return;
      }

      const precioNumero = Number(precio);

      if (
        precio.trim() === '' ||
        !Number.isFinite(precioNumero) ||
        precioNumero < 0
      ) {
        setMensaje('Ingresa un precio válido.');
        return;
      }

      if (!titulo.trim() || !descripcion.trim()) {
        setMensaje('Completa el título y la descripción.');
        return;
      }

      let imagenUrl = null;

      // Subir imagen a Supabase Storage
      if (imagen) {
        const extensiones = {
          'image/jpeg': 'jpg',
          'image/png': 'png',
          'image/webp': 'webp',
        };

        const extension = extensiones[imagen.type];
        const nombreArchivo = `${crypto.randomUUID()}.${extension}`;

        // Carpeta individual del usuario
        rutaImagen = `${user.id}/${nombreArchivo}`;

        const { error: uploadError } = await supabase.storage
          .from('publicaciones')
          .upload(rutaImagen, imagen, {
            contentType: imagen.type,
            cacheControl: '3600',
            upsert: false,
          });

        if (uploadError) {
          setMensaje(`Error al subir imagen: ${uploadError.message}`);
          return;
        }

        imagenSubida = true;

        // Obtener URL pública
        const { data } = supabase.storage
          .from('publicaciones')
          .getPublicUrl(rutaImagen);

        imagenUrl = data.publicUrl;
      }

      // Guardar publicación en la base de datos
      const { error } = await supabase
        .from('publicaciones')
        .insert({
          usuario_id: user.id,
          titulo: titulo.trim(),
          descripcion: descripcion.trim(),
          categoria,
          precio: precioNumero,
          imagen_url: imagenUrl,
        });

      if (error) {
        // Eliminar imagen si falla la publicación
        if (imagenSubida && rutaImagen) {
          const { error: eliminarError } = await supabase.storage
            .from('publicaciones')
            .remove([rutaImagen]);

          if (eliminarError) {
            console.error('Error al limpiar imagen:', eliminarError);
          }
        }

        setMensaje(`Error: ${error.message}`);
        return;
      }

      setMensaje('¡Trabajo publicado correctamente!');

      // Avisar al catálogo
      onPublicado?.();

      // Limpiar formulario
      setTitulo('');
      setDescripcion('');
      setCategoria('Diseño');
      setPrecio('');
      quitarImagen();

    } catch (error) {
      console.error('Error al publicar:', error);
      setMensaje('Ocurrió un error inesperado al publicar.');
    } finally {
      setGuardando(false);
    }
  }

  return (
    <section id="publicar" className="container my-5">

      {/* Encabezado */}
      <div className="text-center mb-5">
        <h2 className="fw-bold mb-3">
          Publicar mi trabajo
        </h2>

        <p className="text-secondary">
          Comparte tu talento con otros estudiantes
          y ofrece tus trabajos en SUCCOSTORE.
        </p>
      </div>

      {/* Formulario */}
      <form
        onSubmit={publicar}
        className="card border-0 shadow-sm rounded-4 p-4 p-md-5 mx-auto"
        style={{ maxWidth: '750px' }}
      >

        {/* Título */}
        <div className="mb-4">
          <label
            htmlFor="titulo-trabajo"
            className="form-label fw-semibold"
          >
            Título del trabajo
          </label>

          <input
            id="titulo-trabajo"
            type="text"
            className="form-control rounded-3 py-3"
            placeholder="Ej. Diseño de logotipo profesional"
            value={titulo}
            onChange={e => setTitulo(e.target.value)}
            minLength={3}
            maxLength={120}
            disabled={guardando}
            required
          />
        </div>

        {/* Descripción */}
        <div className="mb-4">
          <label
            htmlFor="descripcion-trabajo"
            className="form-label fw-semibold"
          >
            Descripción
          </label>

          <textarea
            id="descripcion-trabajo"
            className="form-control rounded-3 py-3"
            placeholder="Describe qué ofreces y las características de tu trabajo..."
            rows={5}
            value={descripcion}
            onChange={e => setDescripcion(e.target.value)}
            disabled={guardando}
            required
          />
        </div>

        {/* Imagen */}
        <div className="mb-4">
          <label
            htmlFor="imagen-trabajo"
            className="form-label fw-semibold"
          >
            Imagen del trabajo (opcional)
          </label>

          <input
            id="imagen-trabajo"
            ref={inputImagenRef}
            type="file"
            className="form-control rounded-3 py-3"
            accept="image/jpeg,image/png,image/webp"
            onChange={seleccionarImagen}
            disabled={guardando}
          />

          <div className="form-text">
            Formatos permitidos: JPG, PNG y WEBP.
            Máximo 5 MB.
          </div>

          {/* Vista previa */}
          {vistaPrevia && (
            <div className="border rounded-4 p-3 mt-3 text-center">

              <img
                src={vistaPrevia}
                alt="Vista previa del trabajo"
                className="img-fluid rounded-3"
                style={{
                  width: '100%',
                  maxHeight: '300px',
                  objectFit: 'contain',
                }}
              />

              <p className="text-secondary small mt-2 mb-3">
                Vista previa de la imagen
              </p>

              <button
                type="button"
                className="btn btn-outline-danger btn-sm rounded-pill px-3"
                onClick={quitarImagen}
                disabled={guardando}
              >
                Quitar imagen
              </button>

            </div>
          )}
        </div>

        {/* Categoría y precio */}
        <div className="row g-3 mb-4">

          <div className="col-md-6">
            <label
              htmlFor="categoria-trabajo"
              className="form-label fw-semibold"
            >
              Categoría
            </label>

            <select
              id="categoria-trabajo"
              className="form-select rounded-3 py-3"
              value={categoria}
              onChange={e => setCategoria(e.target.value)}
              disabled={guardando}
            >
              <option>Diseño</option>
              <option>Arte</option>
              <option>Software</option>
              <option>Plantillas</option>
              <option>Otros</option>
            </select>
          </div>

          <div className="col-md-6">
            <label
              htmlFor="precio-trabajo"
              className="form-label fw-semibold"
            >
              Precio (S/)
            </label>

            <input
              id="precio-trabajo"
              type="number"
              className="form-control rounded-3 py-3"
              placeholder="Ej. 50.00"
              min="0"
              step="0.01"
              value={precio}
              onChange={e => setPrecio(e.target.value)}
              disabled={guardando}
              required
            />
          </div>

        </div>

        {/* Botón */}
        <button
          type="submit"
          className="btn btn-primary btn-lg rounded-pill fw-semibold py-3"
          disabled={guardando}
        >
          {guardando ? 'Publicando...' : '🚀 Publicar trabajo'}
        </button>

        {/* Mensaje */}
        {mensaje && (
          <div
            className={`alert mt-4 mb-0 ${
              mensaje === '¡Trabajo publicado correctamente!'
                ? 'alert-success'
                : 'alert-danger'
            }`}
            role="status"
          >
            {mensaje}
          </div>
        )}

      </form>
    </section>
  );
}

export default PublicarTrabajo;