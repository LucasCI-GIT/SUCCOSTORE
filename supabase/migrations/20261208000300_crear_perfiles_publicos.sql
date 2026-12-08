-- SUCCOSTORE
-- Migracion 003: Crear tabla de perfiles publicos
-- Fecha: 08/12/2026
-- Destinada a una base de datos nueva de Supabase.

BEGIN;

-- 1. Crear tabla de perfiles publicos
CREATE TABLE public.perfiles_publicos (
    id UUID NOT NULL,
    nombre_publico TEXT NOT NULL,
    foto_url TEXT,

    CONSTRAINT perfiles_publicos_pkey
        PRIMARY KEY (id),

    CONSTRAINT perfiles_publicos_id_fkey
        FOREIGN KEY (id)
        REFERENCES public.perfiles(id)
        ON DELETE CASCADE,

    CONSTRAINT perfiles_publicos_nombre_publico_check
        CHECK (
            char_length(trim(nombre_publico)) >= 1
            AND char_length(trim(nombre_publico)) <= 60
        )
);

-- 2. Activar seguridad RLS
ALTER TABLE public.perfiles_publicos
ENABLE ROW LEVEL SECURITY;

-- 3. Establecer permisos minimos
REVOKE ALL PRIVILEGES ON TABLE public.perfiles_publicos
FROM PUBLIC, anon, authenticated, service_role;

GRANT SELECT
ON TABLE public.perfiles_publicos
TO anon;

GRANT SELECT, INSERT, UPDATE, DELETE
ON TABLE public.perfiles_publicos
TO authenticated;

-- 4. Consultar perfiles publicos
CREATE POLICY "Consultar perfiles publicos"
ON public.perfiles_publicos
FOR SELECT
TO anon, authenticated
USING (true);

-- 5. Crear perfil publico propio
CREATE POLICY "Crear perfil publico propio"
ON public.perfiles_publicos
FOR INSERT
TO authenticated
WITH CHECK ((SELECT auth.uid()) = id);

-- 6. Actualizar perfil publico propio
CREATE POLICY "Actualizar perfil publico propio"
ON public.perfiles_publicos
FOR UPDATE
TO authenticated
USING ((SELECT auth.uid()) = id)
WITH CHECK ((SELECT auth.uid()) = id);

-- 7. Eliminar perfil publico propio
CREATE POLICY "Eliminar perfil publico propio"
ON public.perfiles_publicos
FOR DELETE
TO authenticated
USING ((SELECT auth.uid()) = id);

COMMIT;