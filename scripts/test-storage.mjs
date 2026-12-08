
import { createClient } from '@supabase/supabase-js';
import process from 'node:process';
import { Buffer } from 'node:buffer';
import { randomUUID } from 'node:crypto';

const SUPABASE_URL = 'http://127.0.0.1:54321';
const BUCKET = 'publicaciones';

const SUPABASE_KEY = process.env.TEST_SUPABASE_KEY;
const PASSWORD_A = process.env.TEST_PASSWORD_A;
const PASSWORD_B = process.env.TEST_PASSWORD_B;

if (!SUPABASE_KEY || !PASSWORD_A || !PASSWORD_B) {
  console.error('Faltan las variables de entorno de prueba.');
  process.exit(1);
}

if (!SUPABASE_KEY.startsWith('sb_publishable_')) {
  console.error('Utiliza únicamente la clave Publishable local.');
  process.exit(1);
}

function crearCliente() {
  return createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

const clienteA = crearCliente();
const clienteB = crearCliente();
const clienteAnonimo = crearCliente();

// Imagen PNG original
const imagenPrueba = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=',
  'base64'
);

// Segunda imagen PNG para comprobar actualizaciones
const imagenActualizada = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNgYAAAAAMAASsJTYQAAAAASUVORK5CYII=',
  'base64'
);

async function autenticar(cliente, email, password) {
  const { data, error } =
    await cliente.auth.signInWithPassword({
      email,
      password,
    });

  if (error) {
    throw new Error(`${email}: ${error.message}`);
  }

  if (!data.user || !data.session) {
    throw new Error('No se obtuvo una sesión válida.');
  }

  console.log(`OK: Usuario autenticado: ${email}`);

  return data.user;
}

async function subirImagen(cliente, ruta) {
  const { data, error } = await cliente.storage
    .from(BUCKET)
    .upload(ruta, imagenPrueba, {
      contentType: 'image/png',
      upsert: false,
    });

  if (error) {
    throw new Error(`Error de subida: ${error.message}`);
  }

  return data;
}

function comprobarErrorPermisos(error, operacion) {
  if (!error) {
    throw new Error(
      `FALLO DE SEGURIDAD: ${operacion} permitida.`
    );
  }

  const mensaje = error.message.toLowerCase();
  const estado = String(error.statusCode ?? '');

  if (
    !mensaje.includes('row-level security') &&
    !mensaje.includes('unauthorized') &&
    !mensaje.includes('permission denied') &&
    !mensaje.includes('access denied') &&
    estado !== '403'
  ) {
    throw new Error(
      `No se pudo confirmar el bloqueo de ${operacion}: ${error.message}`
    );
  }
}

async function comprobarSubidaBloqueada(cliente, ruta) {
  const { error } = await cliente.storage
    .from(BUCKET)
    .upload(ruta, imagenPrueba, {
      contentType: 'image/png',
      upsert: false,
    });

  comprobarErrorPermisos(error, 'subida ajena');
}

async function actualizarImagen(cliente, ruta, imagen) {
  const { data, error } = await cliente.storage
    .from(BUCKET)
    .update(ruta, imagen, {
      contentType: 'image/png',
      cacheControl: '0',
    });

  if (error) {
    throw new Error(
      `Error de actualización: ${error.message}`
    );
  }

  return data;
}

async function comprobarActualizacionBloqueada(
  cliente,
  ruta
) {
  const { error } = await cliente.storage
    .from(BUCKET)
    .update(ruta, imagenPrueba, {
      contentType: 'image/png',
      cacheControl: '0',
    });

  comprobarErrorPermisos(error, 'actualización ajena');
}

async function comprobarImagen(
  cliente,
  ruta,
  imagenEsperada = imagenPrueba
) {
  const { data, error } = await cliente.storage
    .from(BUCKET)
    .download(ruta);

  if (error || !data) {
    throw new Error(
      `No se pudo descargar la imagen: ${error?.message}`
    );
  }

  const contenido = Buffer.from(await data.arrayBuffer());

  if (!contenido.equals(imagenEsperada)) {
    throw new Error(
      `El contenido de la imagen no coincide: ${ruta}`
    );
  }
}

// Comprobar si un archivo existe en la carpeta propia
async function existeImagen(cliente, ruta) {
  const posicion = ruta.lastIndexOf('/');
  const carpeta = ruta.slice(0, posicion);
  const nombre = ruta.slice(posicion + 1);

  const { data, error } = await cliente.storage
    .from(BUCKET)
    .list(carpeta, {
      search: nombre,
      limit: 100,
    });

  if (error || !data) {
    throw new Error(
      `No se pudo consultar Storage: ${error?.message}`
    );
  }

  return data.some((archivo) => archivo.name === nombre);
}

// Eliminar una imagen mediante la API
async function eliminarImagen(cliente, ruta) {
  const { data, error } = await cliente.storage
    .from(BUCKET)
    .remove([ruta]);

  if (error) {
    throw new Error(
      `Error de eliminación: ${error.message}`
    );
  }

  return data;
}

// Comprobar que una eliminación ajena no modifica el objeto
async function comprobarEliminacionBloqueada(
  clienteSolicitante,
  clientePropietario,
  ruta
) {
  if (!(await existeImagen(clientePropietario, ruta))) {
    throw new Error(
      'La imagen no existe antes de la prueba.'
    );
  }

  const { data, error } = await clienteSolicitante.storage
    .from(BUCKET)
    .remove([ruta]);

  if (error) {
    comprobarErrorPermisos(error, 'eliminación ajena');
  } else if (!Array.isArray(data) || data.length !== 0) {
    throw new Error(
      'FALLO: respuesta inesperada en eliminación ajena.'
    );
  }

  // Verificar desde la sesión del verdadero propietario
  if (!(await existeImagen(clientePropietario, ruta))) {
    throw new Error(
      'FALLO DE SEGURIDAD: imagen ajena eliminada.'
    );
  }

  await comprobarImagen(
    clientePropietario,
    ruta,
    imagenActualizada
  );
}

// Verificar que una imagen propia desaparece
async function comprobarEliminacionPropia(cliente, ruta) {
  if (!(await existeImagen(cliente, ruta))) {
    throw new Error(
      'La imagen propia no existe antes de eliminarla.'
    );
  }

  await eliminarImagen(cliente, ruta);

  if (await existeImagen(cliente, ruta)) {
    throw new Error(
      `La imagen continúa registrada: ${ruta}`
    );
  }
}

async function limpiarImagen(cliente, ruta) {
  const { error } = await cliente.storage
    .from(BUCKET)
    .remove([ruta]);

  if (error) {
    throw new Error(
      `No se pudo limpiar ${ruta}: ${error.message}`
    );
  }

  if (await existeImagen(cliente, ruta)) {
    throw new Error(
      `El archivo sigue registrado: ${ruta}`
    );
  }
}


async function obtenerRespuestaPublica(ruta) {
  const { data } = clienteAnonimo.storage
    .from(BUCKET)
    .getPublicUrl(ruta);

  const url = new URL(data.publicUrl);

  if (url.origin !== SUPABASE_URL) {
    throw new Error('La URL no pertenece a Supabase local.');
  }

  // Evitar respuestas almacenadas en caché
  url.searchParams.set('test', randomUUID());

  return fetch(url, {
    cache: 'no-store',
    credentials: 'omit',
  });
}

async function comprobarAccesoPublico(ruta) {
  const respuesta = await obtenerRespuestaPublica(ruta);

  if (!respuesta.ok) {
    throw new Error(
      `Error de acceso público: HTTP ${respuesta.status}`
    );
  }

  const contenido = Buffer.from(
    await respuesta.arrayBuffer()
  );

  if (!contenido.equals(imagenActualizada)) {
    throw new Error(
      'El contenido de la imagen pública no coincide.'
    );
  }
}

async function comprobarImagenPublicaEliminada(ruta) {
  const respuesta = await obtenerRespuestaPublica(ruta);

  if (respuesta.ok) {
    throw new Error(
      'FALLO: la imagen eliminada continúa disponible.'
    );
  }

  if (respuesta.status === 404) {
    return;
  }

  // Algunas versiones de Storage devuelven HTTP 400
  // cuando el objeto solicitado no existe.
  if (respuesta.status === 400) {
    const mensaje = (await respuesta.text()).toLowerCase();

    if (
      mensaje.includes('not found') ||
      mensaje.includes('not_found') ||
      mensaje.includes('nosuchkey')
    ) {
      return;
    }
  }

  throw new Error(
    `No se pudo confirmar la ausencia: HTTP ${respuesta.status}`
  );
}

async function comprobarSesionAnonima() {
  const { data, error } =
    await clienteAnonimo.auth.getSession();

  if (error) {
    throw new Error(error.message);
  }

  if (data.session !== null) {
    throw new Error(
      'El cliente anónimo tiene una sesión activa.'
    );
  }

  console.log('OK: Cliente sin sesión autenticada.');
}

async function comprobarArchivoInvalido(
  cliente,
  ruta,
  contenido,
  contentType,
  tipoPrueba
) {
  const { error } = await cliente.storage
    .from(BUCKET)
    .upload(ruta, contenido, {
      contentType,
      upsert: false,
    });

  if (!error) {
    throw new Error(
      `FALLO: Storage permitió ${tipoPrueba}.`
    );
  }

  const mensaje = error.message.toLowerCase();
  const estado = String(error.statusCode ?? '');

  const rechazoCorrecto =
    tipoPrueba === 'formato inválido'
      ? estado === '415' ||
        /mime|media type|content.type/.test(mensaje)
      : estado === '413' ||
        /size|too large|maximum|exceeded/.test(mensaje);

  if (!rechazoCorrecto) {
    throw new Error(
      `No se pudo confirmar el rechazo: ${error.message}`
    );
  }

  if (await existeImagen(cliente, ruta)) {
    throw new Error(
      'FALLO: El archivo inválido quedó almacenado.'
    );
  }

  console.log(`OK: Storage rechazó ${tipoPrueba}.`);
}

async function ejecutarPruebas() {
  console.log('\n=== SUCCOSTORE: PRUEBAS DE STORAGE ===\n');
  console.log(`Servidor: ${SUPABASE_URL}\n`);

  const archivos = [];

  try {
    const usuarioA = await autenticar(
      clienteA,
      'prueba.a@example.com',
      PASSWORD_A
    );

    const usuarioB = await autenticar(
      clienteB,
      'prueba.b@example.com',
      PASSWORD_B
    );

    if (usuarioA.id === usuarioB.id) {
      throw new Error('Los usuarios deben ser diferentes.');
    }

    if (imagenPrueba.equals(imagenActualizada)) {
      throw new Error(
        'Las imágenes de prueba deben ser diferentes.'
      );
    }

    console.log('\nOK: Identidades independientes.');
    console.log('OK: Autenticación local completada.');

    console.log('\n=== PRUEBAS DE SUBIDA ===\n');

    const identificador = randomUUID();

    const rutaA =
      `${usuarioA.id}/test-${identificador}-a.png`;

    const rutaB =
      `${usuarioB.id}/test-${identificador}-b.png`;

    const rutaAjenaA =
      `${usuarioB.id}/test-${identificador}-ajena-a.png`;

    const rutaAjenaB =
      `${usuarioA.id}/test-${identificador}-ajena-b.png`;

    const rutaAnonima =
  `${usuarioA.id}/test-${identificador}-anonima.png`;

    // Registrar rutas para limpiarlas al finalizar
    archivos.push(
        { cliente: clienteA, ruta: rutaA },
        { cliente: clienteB, ruta: rutaB },
        { cliente: clienteB, ruta: rutaAjenaA },
        { cliente: clienteA, ruta: rutaAjenaB },
        { cliente: clienteA, ruta: rutaAnonima }
);

    // Subidas propias
    await subirImagen(clienteA, rutaA);
    console.log('OK: Usuario A subió su imagen.');

    await subirImagen(clienteB, rutaB);
    console.log('OK: Usuario B subió su imagen.');

    // Subidas ajenas
    await comprobarSubidaBloqueada(clienteA, rutaAjenaA);
    console.log('OK: Subida ajena del usuario A bloqueada.');

    await comprobarSubidaBloqueada(clienteB, rutaAjenaB);
    console.log('OK: Subida ajena del usuario B bloqueada.');

    // Verificar contenido original
    await comprobarImagen(clienteA, rutaA);
    console.log('OK: Imagen del usuario A verificada.');

    await comprobarImagen(clienteB, rutaB);
    console.log('OK: Imagen del usuario B verificada.');

    console.log('\n=== PRUEBAS DE SUBIDA SUPERADAS ===\n');

    console.log('\n=== PRUEBAS DE RESTRICCIONES ===\n');

const rutaFormatoInvalido =
  `${usuarioA.id}/test-${identificador}-invalido.txt`;

const rutaTamanoInvalido =
  `${usuarioA.id}/test-${identificador}-grande.png`;

archivos.push(
  { cliente: clienteA, ruta: rutaFormatoInvalido },
  { cliente: clienteA, ruta: rutaTamanoInvalido }
);

// Comprobar formato no permitido
await comprobarArchivoInvalido(
  clienteA,
  rutaFormatoInvalido,
  Buffer.from('Archivo de prueba'),
  'text/plain',
  'formato inválido'
);

// Comprobar tamaño superior a 5 MiB
const archivoGrande = Buffer.concat([
  imagenPrueba,
  Buffer.alloc(5 * 1024 * 1024),
]);

await comprobarArchivoInvalido(
  clienteA,
  rutaTamanoInvalido,
  archivoGrande,
  'image/png',
  'tamaño superior a 5 MiB'
);

console.log(
  '\n=== PRUEBAS DE RESTRICCIONES SUPERADAS ===\n'
);

    // PRUEBAS DE ACTUALIZACIÓN

    console.log('\n=== PRUEBAS DE ACTUALIZACIÓN ===\n');

    await actualizarImagen(
      clienteA,
      rutaA,
      imagenActualizada
    );

    await comprobarImagen(
      clienteA,
      rutaA,
      imagenActualizada
    );

    console.log('OK: Usuario A actualizó su imagen.');

    await actualizarImagen(
      clienteB,
      rutaB,
      imagenActualizada
    );

    await comprobarImagen(
      clienteB,
      rutaB,
      imagenActualizada
    );

    console.log('OK: Usuario B actualizó su imagen.');

    await comprobarActualizacionBloqueada(
      clienteA,
      rutaB
    );

    await comprobarImagen(
      clienteB,
      rutaB,
      imagenActualizada
    );

    console.log(
      'OK: Actualización ajena del usuario A bloqueada.'
    );

    await comprobarActualizacionBloqueada(
      clienteB,
      rutaA
    );

    await comprobarImagen(
      clienteA,
      rutaA,
      imagenActualizada
    );

    console.log(
      'OK: Actualización ajena del usuario B bloqueada.'
    );

    console.log('OK: Ambas imágenes conservan su integridad.');

    console.log(
      '\n=== PRUEBAS DE ACTUALIZACIÓN SUPERADAS ===\n'
    );



    // PRUEBAS DE ACCESO PÚBLICO

    console.log('\n=== PRUEBAS DE ACCESO PÚBLICO ===\n');

    await comprobarSesionAnonima();

    // Lectura pública sin credenciales
    await comprobarAccesoPublico(rutaA);
    console.log('OK: Imagen pública del usuario A accesible.');

    await comprobarAccesoPublico(rutaB);
    console.log('OK: Imagen pública del usuario B accesible.');

    // Impedir subidas sin autenticación
    await comprobarSubidaBloqueada(
      clienteAnonimo,
      rutaAnonima
    );

    if (await existeImagen(clienteA, rutaAnonima)) {
      throw new Error(
        'FALLO: el visitante creó un archivo.'
      );
    }

    console.log('OK: Subida anónima bloqueada.');

    // Impedir actualizaciones sin autenticación
    await comprobarActualizacionBloqueada(
      clienteAnonimo,
      rutaA
    );

    await comprobarImagen(
      clienteA,
      rutaA,
      imagenActualizada
    );

    console.log('OK: Actualización anónima bloqueada.');

    // Impedir eliminaciones sin autenticación
    await comprobarEliminacionBloqueada(
      clienteAnonimo,
      clienteB,
      rutaB
    );

    console.log('OK: Eliminación anónima bloqueada.');

    // Confirmar que las imágenes siguen intactas
    await comprobarAccesoPublico(rutaA);
    await comprobarAccesoPublico(rutaB);

    console.log('OK: Ambas imágenes públicas siguen intactas.');

    console.log(
      '\n=== PRUEBAS DE ACCESO PÚBLICO SUPERADAS ===\n'
    );


    // NUEVAS PRUEBAS DE ELIMINACIÓN

    console.log('\n=== PRUEBAS DE ELIMINACIÓN ===\n');

    // A intenta eliminar la imagen de B
    await comprobarEliminacionBloqueada(
      clienteA,
      clienteB,
      rutaB
    );

    console.log(
      'OK: Eliminación ajena del usuario A bloqueada.'
    );

    // B intenta eliminar la imagen de A
    await comprobarEliminacionBloqueada(
      clienteB,
      clienteA,
      rutaA
    );

    console.log(
      'OK: Eliminación ajena del usuario B bloqueada.'
    );

    console.log(
      'OK: Ambas imágenes permanecen intactas.'
    );

    // A elimina su propia imagen
    await comprobarEliminacionPropia(clienteA, rutaA);

    console.log(
      'OK: Usuario A eliminó su propia imagen.'
    );

    // B elimina su propia imagen
    await comprobarEliminacionPropia(clienteB, rutaB);

    console.log(
      'OK: Usuario B eliminó su propia imagen.'
    );

    console.log(
      'OK: Ambas imágenes ya no aparecen en Storage.'
    );

    console.log(
      '\n=== PRUEBAS DE ELIMINACIÓN SUPERADAS ===\n'
    );


    console.log('\n=== VERIFICACIÓN FINAL DE URLs ===\n');

    await comprobarImagenPublicaEliminada(rutaA);

    console.log(
      'OK: URL de la imagen eliminada del usuario A no disponible.'
    );

    await comprobarImagenPublicaEliminada(rutaB);

    console.log(
      'OK: URL de la imagen eliminada del usuario B no disponible.'
    );

    console.log(
      '\n=== TODAS LAS PRUEBAS DE STORAGE SUPERADAS ===\n'
    );


  } finally {
    console.log('\n=== LIMPIEZA DE ARCHIVOS ===\n');

    for (const archivo of archivos) {
      try {
        await limpiarImagen(archivo.cliente, archivo.ruta);

        console.log(
          `OK: Limpieza verificada: ${archivo.ruta}`
        );
      } catch (error) {
        console.error('ADVERTENCIA:', error.message);
        process.exitCode = 1;
      }
    }

    await Promise.allSettled([
      clienteA.auth.signOut(),
      clienteB.auth.signOut(),
    ]);

    console.log('\nSesiones de prueba finalizadas.');
  }
}

ejecutarPruebas().catch((error) => {
  console.error('\nERROR:', error.message);
  process.exitCode = 1;
});
