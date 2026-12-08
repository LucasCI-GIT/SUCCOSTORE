
import { createClient } from '@supabase/supabase-js';
import process from 'node:process';

const SUPABASE_URL = 'http://127.0.0.1:54321';

const SUPABASE_KEY = process.env.TEST_SUPABASE_KEY;
const PASSWORD_A = process.env.TEST_PASSWORD_A;
const PASSWORD_B = process.env.TEST_PASSWORD_B;

if (!SUPABASE_KEY || !PASSWORD_A || !PASSWORD_B) {
  console.error('Faltan las variables de entorno de prueba.');
  process.exit(1);
}

if (!SUPABASE_KEY.startsWith('sb_publishable_')) {
  console.error('Utiliza la clave Publishable local.');
  process.exit(1);
}

const usuarios = [
  {
    email: 'prueba.a@example.com',
    password: PASSWORD_A,
    nombre: 'Usuario A',
  },
  {
    email: 'prueba.b@example.com',
    password: PASSWORD_B,
    nombre: 'Usuario B',
  },
];

function crearCliente() {
  return createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

function comprobarError(error, operacion) {
  if (error) {
    throw new Error(`${operacion}: ${error.message}`);
  }
}

async function obtenerUsuario(cliente, usuario) {
  let { data, error } =
    await cliente.auth.signInWithPassword({
      email: usuario.email,
      password: usuario.password,
    });

  if (error) {
    if (error.code !== 'invalid_credentials') {
      throw new Error(error.message);
    }

    const registro = await cliente.auth.signUp({
      email: usuario.email,
      password: usuario.password,
    });

    comprobarError(registro.error, 'Crear usuario');

    if (registro.data.session) {
      data = registro.data;
    } else {
      const acceso = await cliente.auth.signInWithPassword({
        email: usuario.email,
        password: usuario.password,
      });

      comprobarError(acceso.error, 'Autenticar usuario nuevo');

      data = acceso.data;
    }
  }

  if (!data?.user || !data?.session) {
    throw new Error('No se obtuvo una sesion valida.');
  }

  console.log(`OK: Usuario disponible: ${usuario.email}`);

  return data.user;
}

async function crearPerfilPrivado(cliente, id, usuario) {
  const { error } = await cliente
    .from('perfiles')
    .upsert(
      {
        id,
        nombre: usuario.nombre,
        correo: usuario.email,
        foto_url: null,
      },
      { onConflict: 'id' }
    );

  comprobarError(error, 'Guardar perfil privado');

  console.log('OK: Perfil privado');
}

async function crearPerfilPublico(cliente, id, usuario) {
  const { error } = await cliente
    .from('perfiles_publicos')
    .upsert(
      {
        id,
        nombre_publico: usuario.nombre,
        foto_url: null,
      },
      { onConflict: 'id' }
    );

  comprobarError(error, 'Guardar perfil publico');

  console.log('OK: Perfil publico');
}

async function crearPublicacion(cliente, id, usuario) {
  const titulo = `Producto de ${usuario.nombre}`;

  const consulta = await cliente
    .from('publicaciones')
    .select('id')
    .eq('usuario_id', id)
    .eq('titulo', titulo)
    .maybeSingle();

  comprobarError(consulta.error, 'Buscar publicacion');

  if (consulta.data) {
    console.log('OK: Publicacion existente');

    return consulta.data.id;
  }

  const { data, error } = await cliente
    .from('publicaciones')
    .insert({
      usuario_id: id,
      titulo,
      descripcion: 'Publicacion ficticia de prueba.',
      categoria: 'Software',
      precio: 10,
      imagen_url: null,
      archivo_url: null,
    })
    .select('id')
    .single();

  comprobarError(error, 'Crear publicacion');

  console.log('OK: Publicacion creada');

  return data.id;
}

async function crearFavorito(cliente, usuarioId, publicacionId) {
  const consulta = await cliente
    .from('favoritos')
    .select('publicacion_id')
    .eq('usuario_id', usuarioId)
    .eq('publicacion_id', publicacionId)
    .maybeSingle();

  comprobarError(consulta.error, 'Buscar favorito');

  if (consulta.data) {
    console.log('OK: Favorito existente');
    return;
  }

  const { error } = await cliente
    .from('favoritos')
    .insert({
      usuario_id: usuarioId,
      publicacion_id: publicacionId,
    });

  comprobarError(error, 'Crear favorito');

  console.log('OK: Favorito creado');
}

async function verificarDatos(cliente, usuarioId, publicacionId) {
  const verificaciones = [
    {
      tabla: 'perfiles',
      columna: 'id',
    },
    {
      tabla: 'perfiles_publicos',
      columna: 'id',
    },
    {
      tabla: 'publicaciones',
      columna: 'usuario_id',
    },
    {
      tabla: 'favoritos',
      columna: 'usuario_id',
    },
  ];

  for (const prueba of verificaciones) {
    let consulta = cliente
      .from(prueba.tabla)
      .select('*', { count: 'exact', head: true })
      .eq(prueba.columna, usuarioId);

    if (prueba.tabla === 'publicaciones') {
      consulta = consulta.eq('id', publicacionId);
    }

    if (prueba.tabla === 'favoritos') {
      consulta = consulta.eq('publicacion_id', publicacionId);
    }

    const { count, error } = await consulta;

    comprobarError(error, `Verificar ${prueba.tabla}`);

    if (count !== 1) {
      throw new Error(
        `Resultado inesperado en ${prueba.tabla}: ${count}`
      );
    }

    console.log(`OK: Verificado ${prueba.tabla}`);
  }
}

async function prepararUsuario(usuario) {
  const cliente = crearCliente();

  console.log(`\nPreparando: ${usuario.nombre}`);

  try {
    const cuenta = await obtenerUsuario(cliente, usuario);

    await crearPerfilPrivado(cliente, cuenta.id, usuario);

    await crearPerfilPublico(cliente, cuenta.id, usuario);

    const publicacionId = await crearPublicacion(
      cliente,
      cuenta.id,
      usuario
    );

    await crearFavorito(cliente, cuenta.id, publicacionId);

    await verificarDatos(cliente, cuenta.id, publicacionId);
  } finally {
    const { error } = await cliente.auth.signOut({
      scope: 'local',
    });

    if (error) {
      console.warn('Aviso: No se pudo cerrar la sesion.');
    }
  }
}

async function main() {
  console.log('====================================');
  console.log('SUCCOSTORE - DATOS DE PRUEBA LOCAL');
  console.log('====================================');
  console.log(`Servidor: ${SUPABASE_URL}`);

  for (const usuario of usuarios) {
    await prepararUsuario(usuario);
  }

  console.log('\n====================================');
  console.log('DATOS DE PRUEBA VERIFICADOS');
  console.log('====================================');
}

main().catch((error) => {
  console.error('\nERROR:', error.message);
  process.exitCode = 1;
});
