
-- SUCCOSTORE
-- Migracion 002: Crear tabla de publicaciones
-- Fecha: 08/12/2026
-- Destinada a una base de datos nueva de Supabase.

BEGIN;

-- 1. Crear tabla de publicaciones
CREATE TABLE public.publicaciones (
    id UUID NOT NULL DEFAULT gen_random_uuid(),
    usuario_id UUID NOT NULL,
    titulo TEXT NOT NULL,
    descripcion TEXT NOT NULL,
    categoria TEXT NOT NULL,
    precio NUMERIC NOT NULL,
    imagen_url TEXT,
    archivo_url TEXT,
    fecha_creacion TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT publicaciones_pkey
        PRIMARY KEY (id),

    CONSTRAINT publicaciones_usuario_id_fkey
        FOREIGN KEY (usuario_id)
        REFERENCES auth.users(id)
        ON DELETE CASCADE,

    CONSTRAINT publicaciones_precio_check
        CHECK (precio >= 0),

    CONSTRAINT titulo_valido
        CHECK (
            length(trim(titulo)) >= 3
            AND length(trim(titulo)) <= 120
        ),

    CONSTRAINT descripcion_valida
        CHECK (length(trim(descripcion)) > 0),

    CONSTRAINT categoria_valida
        CHECK (
            categoria IN (
                'Diseño',
                'Arte',
                'Software',
                'Plantillas',
                'Otros'
            )
        )
);

-- 2. Activar seguridad RLS
ALTER TABLE public.publicaciones
ENABLE ROW LEVEL SECURITY;

-- 3. Establecer permisos minimos
REVOKE ALL PRIVILEGES ON TABLE public.publicaciones
FROM PUBLIC, anon, authenticated, service_role;

GRANT SELECT
ON TABLE public.publicaciones
TO anon;

GRANT SELECT, INSERT, UPDATE, DELETE
ON TABLE public.publicaciones
TO authenticated;

-- 4. Consultar publicaciones publicas
CREATE POLICY "Ver publicaciones"
ON public.publicaciones
FOR SELECT
TO anon, authenticated
USING (true);

-- 5. Crear publicaciones propias
CREATE POLICY "Crear publicaciones propias"
ON public.publicaciones
FOR INSERT
TO authenticated
WITH CHECK ((SELECT auth.uid()) = usuario_id);

-- 6. Actualizar publicaciones propias
CREATE POLICY "Actualizar publicaciones propias"
ON public.publicaciones
FOR UPDATE
TO authenticated
USING ((SELECT auth.uid()) = usuario_id)
WITH CHECK ((SELECT auth.uid()) = usuario_id);

-- 7. Eliminar publicaciones propias
CREATE POLICY "Eliminar publicaciones propias"
ON public.publicaciones
FOR DELETE
TO authenticated
USING ((SELECT auth.uid()) = usuario_id);

COMMIT;
