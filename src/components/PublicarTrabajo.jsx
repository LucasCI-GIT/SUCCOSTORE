
import { useState } from 'react';
import { supabase } from '../lib/supabase';

function PublicarTrabajo({ onPublicado }) {
  const [titulo, setTitulo] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [categoria, setCategoria] = useState('Diseño');
  const [precio, setPrecio] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [guardando, setGuardando] = useState(false);

  async function publicar(e) {
    e.preventDefault();

    if (guardando) return;

    setMensaje('');
    setGuardando(true);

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

      const { error } = await supabase
        .from('publicaciones')
        .insert({
          usuario_id: user.id,
          titulo: titulo.trim(),
          descripcion: descripcion.trim(),
          categoria,
          precio: precioNumero,
        });

      if (error) {
        setMensaje(`Error: ${error.message}`);
        return;
      }

      setMensaje('¡Trabajo publicado correctamente!');

      // Avisar al catálogo que hay una publicación nueva
      onPublicado?.();

      // Limpiar formulario
      setTitulo('');
      setDescripcion('');
      setCategoria('Diseño');
      setPrecio('');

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
        <label htmlFor="titulo-trabajo" className="form-label fw-semibold">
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
          required
        />
      </div>

      {/* Descripción */}
      <div className="mb-4">
        <label htmlFor="descripcion-trabajo" className="form-label fw-semibold">
          Descripción
        </label>

        <textarea
          id="descripcion-trabajo"
          className="form-control rounded-3 py-3"
          placeholder="Describe qué ofreces y las características de tu trabajo..."
          rows={5}
          value={descripcion}
          onChange={e => setDescripcion(e.target.value)}
          required
        />
      </div>

      {/* Categoría y precio */}
      <div className="row g-3 mb-4">

        <div className="col-md-6">
          <label htmlFor="categoria-trabajo" className="form-label fw-semibold">
            Categoría
          </label>

          <select
            id="categoria-trabajo"
            className="form-select rounded-3 py-3"
            value={categoria}
            onChange={e => setCategoria(e.target.value)}
          >
            <option>Diseño</option>
            <option>Arte</option>
            <option>Software</option>
            <option>Plantillas</option>
            <option>Otros</option>
          </select>
        </div>

        <div className="col-md-6">
          <label htmlFor="precio-trabajo" className="form-label fw-semibold">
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
