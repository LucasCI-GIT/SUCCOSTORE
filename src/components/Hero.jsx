import { Link } from 'react-router-dom';

function Hero() {
  return (
    <header
      className="text-center py-5"
      style={{
        background: 'linear-gradient(135deg, #f8fafc, #eaf2ff)',
        paddingTop: '90px',
        paddingBottom: '90px'
      }}
    >
      <div className="container py-4">

        <span className="badge bg-primary-subtle text-primary rounded-pill px-3 py-2 mb-4">
          Plataforma de talento estudiantil
        </span>

        <h1
          className="display-4 fw-bold mb-4"
          style={{ color: '#0f172a' }}
        >
          Descubre el talento
          <span className="text-primary"> estudiantil</span>
        </h1>

        <p
          className="lead text-secondary mx-auto mb-4"
          style={{ maxWidth: '650px' }}
        >
          Explora proyectos creativos, comparte tus habilidades
          y encuentra trabajos realizados por estudiantes.
        </p>

        <Link
          to="/explorar"
          className="btn btn-primary btn-lg rounded-pill px-5 shadow-sm"
        >
          Explorar trabajos
        </Link>

      </div>
    </header>
  );
}

export default Hero;
