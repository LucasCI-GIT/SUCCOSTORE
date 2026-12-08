
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

const URL_LOCAL = 'http://127.0.0.1:54321';

const URL_DEMO =
  'https://rnraddjiyviegwyifzhr.supabase.co';

const URL_ORIGINAL =
  'https://ziwezjhpnjiedzkpxnio.supabase.co';

const modo = import.meta.env.MODE;

const demoActivada =
  import.meta.env.VITE_APP_DEMO === 'true';

// Verificar variables obligatorias
if (!supabaseUrl || !supabaseKey) {
  throw new Error(
    'Faltan las variables de entorno de Supabase.'
  );
}

// Utilizar únicamente claves públicas
if (!supabaseKey.startsWith('sb_publishable_')) {
  throw new Error(
    'Se requiere una clave Publishable de Supabase.'
  );
}

// Validar entorno local
if (modo === 'testing') {
  if (supabaseUrl !== URL_LOCAL || demoActivada) {
    throw new Error(
      'El modo testing requiere Supabase local.'
    );
  }
}

// Validar entorno académico
else if (modo === 'demo' || demoActivada) {
  if (supabaseUrl !== URL_DEMO || !demoActivada) {
    throw new Error(
      'Configuración incorrecta del entorno académico.'
    );
  }
}

// Validar entorno original
else {
  if (supabaseUrl !== URL_ORIGINAL) {
    throw new Error(
      'Configuración incorrecta del entorno original.'
    );
  }
}

// Crear cliente después de validar el entorno
export const supabase = createClient(
  supabaseUrl,
  supabaseKey
);
