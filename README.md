
# SUCCOSTORE

Plataforma web orientada a estudiantes para publicar, explorar y descubrir productos digitales.

## Objetivo del proyecto

Crear un espacio digital donde los estudiantes puedan mostrar sus trabajos, compartir sus conocimientos y ofrecer productos digitales.

## Tecnologías utilizadas

- React
- Vite
- JavaScript
- Bootstrap 5
- Bootstrap Icons
- React Router
- Supabase
- PostgreSQL
- Google OAuth
- Docker Desktop
- pnpm
- Git y GitHub

## Funcionalidades implementadas

- Autenticación mediante Google.
- Perfil privado de usuario.
- Perfil público voluntario de vendedor.
- Publicación de productos digitales.
- Edición y eliminación de publicaciones propias.
- Subida de imágenes mediante Supabase Storage.
- Catálogo con buscador y filtros por categoría.
- Página de detalles de productos.
- Sistema de favoritos por usuario.
- Carrito de productos.
- Políticas de seguridad Row Level Security (RLS).
- Entorno local independiente para pruebas.
- Scripts de generación de datos ficticios.
- Pruebas automatizadas de Supabase Storage.

## Requisitos

- Node.js (entorno probado con v24.16.0).
- pnpm.
- Git.
- Docker Desktop para el entorno local.
- WSL 2 en Windows.
- Visual Studio Code (recomendado).

## Instalación

Clonar el repositorio:

```bash
git clone https://github.com/LucasCI-GIT/SUCCOSTORE.git
```

Ingresar al directorio clonado e instalar las dependencias:

```bash
pnpm install
```

## Configuración de Supabase Cloud

Crear un archivo `.env.local` en la raíz del proyecto:

```env
VITE_SUPABASE_URL=https://TU_PROYECTO.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=TU_CLAVE_PUBLICABLE
```

Utilizar los valores correspondientes al proyecto de Supabase.

La autenticación mediante Google debe estar configurada en Supabase Cloud y Google Cloud.

Iniciar la aplicación:

```bash
pnpm dev
```

Dirección habitual:

http://localhost:5173

## Entorno local de Supabase

Iniciar Docker Desktop y ejecutar:

```bash
pnpm exec supabase start
```

Servicios locales:

| Servicio | Dirección |
|---|---|
| API | http://127.0.0.1:54321 |
| Supabase Studio | http://127.0.0.1:54323 |
| PostgreSQL | 127.0.0.1:54322 |

Consultar el estado:

```bash
pnpm exec supabase status
```

La salida puede contener credenciales locales. No compartirla públicamente.

## Configuración del entorno de pruebas

Crear un archivo `.env.testing.local` en la raíz del proyecto:

```env
VITE_SUPABASE_URL=http://127.0.0.1:54321
VITE_SUPABASE_PUBLISHABLE_KEY=TU_CLAVE_PUBLICABLE_LOCAL
```

Utilizar la clave publicable del entorno local, no la de Supabase Cloud.

Guardar el archivo con codificación UTF-8 sin BOM.

Iniciar React en modo de pruebas:

```bash
pnpm dev --mode testing
```

Verificar que la aplicación esté conectada a la API local antes de realizar pruebas.

El acceso mediante correo y contraseña está destinado exclusivamente al entorno local de desarrollo en modo testing.

Si la configuración de testing es incorrecta o está incompleta, Vite podría utilizar valores de otros archivos de entorno. No realizar pruebas destructivas sin comprobar primero la conexión.

## Base de datos y migraciones

Las migraciones se encuentran en:

```text
supabase/migrations/
```

| Migración | Descripción |
|---|---|
| 20261208000100 | Perfiles privados |
| 20261208000200 | Publicaciones |
| 20261208000300 | Perfiles públicos |
| 20261208000400 | Favoritos |
| 20261208000500 | Storage y políticas |

La estructura reconstruida incluye:

- Cuatro tablas públicas con RLS habilitado.
- Un bucket público de imágenes.
- Dieciocho políticas de seguridad.
- Restricciones de integridad.
- Relaciones mediante claves foráneas.
- Eliminación en cascada de registros relacionados.

Las migraciones representan una base inicial para reconstruir el entorno.

No deben aplicarse directamente sobre la base de datos Cloud existente sin revisar previamente su estado y el historial de migraciones.

## Reconstrucción de la base de datos local

ADVERTENCIA: el siguiente comando elimina los datos existentes de la base de datos local y vuelve a ejecutar las migraciones.

Realizar una copia de seguridad si existen datos locales importantes.

Con Supabase local iniciado:

```bash
pnpm exec supabase db reset --no-seed
```

No utilizar opciones de conexión remota para este procedimiento.

## Generación de datos ficticios

Script disponible:

```text
scripts/seed-local.mjs
```

El script crea o reutiliza dos usuarios ficticios:

- prueba.a@example.com
- prueba.b@example.com

También genera perfiles, publicaciones y favoritos de prueba.

Configurar las variables de entorno desde PowerShell:

```powershell
$env:TEST_SUPABASE_KEY = Read-Host "Clave publicable local"

$seguraA = Read-Host "Contrasena del usuario A" -AsSecureString
$env:TEST_PASSWORD_A = [System.Net.NetworkCredential]::new('', $seguraA).Password

$seguraB = Read-Host "Contrasena del usuario B" -AsSecureString
$env:TEST_PASSWORD_B = [System.Net.NetworkCredential]::new('', $seguraB).Password
```

Utilizar contraseñas exclusivas para usuarios ficticios.

Ejecutar:

```bash
node scripts/seed-local.mjs
```

El script puede ejecutarse nuevamente de forma secuencial sin duplicar los registros de prueba previstos.

## Pruebas automatizadas de Storage

Con Supabase local iniciado, los usuarios ficticios creados y las variables de entorno configuradas:

```bash
node scripts/test-storage.mjs
```

Las pruebas comprueban:

- Autenticación de dos usuarios independientes.
- Subida de imágenes propias.
- Restricciones sobre archivos ajenos.
- Descarga y lectura pública de imágenes.
- Actualización de archivos propios.
- Eliminación de archivos propios.
- Restricciones de escritura para usuarios anónimos.
- Limpieza de los archivos generados durante las pruebas.

Al finalizar, eliminar las variables temporales de la terminal:

```powershell
Remove-Item Env:TEST_SUPABASE_KEY -ErrorAction SilentlyContinue
Remove-Item Env:TEST_PASSWORD_A -ErrorAction SilentlyContinue
Remove-Item Env:TEST_PASSWORD_B -ErrorAction SilentlyContinue
Remove-Variable seguraA, seguraB -ErrorAction SilentlyContinue
```

## Validación del código

Comprobar ESLint:

```bash
pnpm lint
```

Comprobar la sintaxis de los scripts:

```bash
node --check scripts/seed-local.mjs
node --check scripts/test-storage.mjs
```

Generar la compilación de producción:

```bash
pnpm build
```

Visualizar la compilación:

```bash
pnpm preview
```

## Detener el entorno local

Detener Vite mediante Ctrl + C.

Detener Supabase conservando sus datos locales:

```bash
pnpm exec supabase stop --project-id galeria-virtual
```

## Seguridad

- No publicar claves privadas ni contraseñas.
- No incorporar claves secretas de Supabase al frontend.
- Mantener las credenciales en variables de entorno.
- No compartir los archivos `.env.local` y `.env.testing.local`.
- Mantener habilitadas las políticas RLS.
- No publicar consultas temporales de Supabase Studio.
- Utilizar usuarios ficticios para las pruebas.
- No exponer los servicios locales a redes públicas.
- No publicar información personal innecesaria en los perfiles públicos.

## Diferencias y limitaciones conocidas

- La reconstrucción local aplica permisos más restrictivos a service_role que algunos permisos residuales observados en Cloud.
- Las migraciones no incluyen usuarios reales ni datos de producción.
- La autenticación mediante Google se utiliza en Cloud; el entorno local dispone de acceso de prueba mediante correo y contraseña.
- Supabase Analytics está deshabilitado localmente debido a un problema de conectividad de Vector con Docker Desktop.
- El problema de Vector no ha sido reparado; se ha evitado deshabilitando Analytics.
- El bucket de imágenes todavía no tiene restricciones propias de tamaño y tipo MIME en el servidor.
- La compilación presenta una advertencia por el tamaño del archivo JavaScript principal. Su optimización queda pendiente.
- Las pruebas realizadas no sustituyen una auditoría completa de seguridad.

## Estado del proyecto

En desarrollo activo.

Validaciones completadas durante esta etapa:

- 58 comprobaciones funcionales de la aplicación.
- Cinco migraciones reconstruidas y verificadas.
- Dieciocho políticas RLS reconstruidas.
- Pruebas de permisos entre usuarios.
- Pruebas de Supabase Storage.
- Reconstrucción de la base de datos local.
- Verificación de Supabase Cloud y Google OAuth.
- ESLint sin errores.
- Compilación de producción exitosa.

## Referencias técnicas

- React: https://react.dev/
- Vite: https://vite.dev/
- Plugin React para Vite: https://github.com/vitejs/vite-plugin-react
- Supabase: https://supabase.com/docs
- Bootstrap: https://getbootstrap.com/
- React Router: https://reactrouter.com/
- pnpm: https://pnpm.io/

---

SUCCOSTORE © 2026 — Talento estudiantil.
