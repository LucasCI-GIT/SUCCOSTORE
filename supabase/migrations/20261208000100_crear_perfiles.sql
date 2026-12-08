-- SUCCOSTORE
-- Migración 001: Crear tabla de perfiles privados
-- Fecha: 08/12/2026
-- Destinada a una base de datos nueva de Supabase.

BEGIN;

-- 1. Crear tabla de perfiles
CREATE TABLE public.perfiles (
    id UUID NOT NULL,
    nombre TEXT,
    correo TEXT,
    foto_url TEXT,
    fecha_creacion TIMESTAMPTZ DEFAULT now(),

    CONSTRAINT perfiles_pkey
        PRIMARY KEY (id),

    CONSTRAINT perfiles_id_fkey
        FOREIGN KEY (id)
        REFERENCES auth.users(id)
        ON DELETE CASCADE
);

-- 2. Activar seguridad RLS
ALTER TABLE public.perfiles
ENABLE ROW LEVEL SECURITY;

-- 3. Establecer permisos mínimos
REVOKE ALL PRIVILEGES ON TABLE public.perfiles
FROM PUBLIC, anon, authenticated, service_role;

GRANT SELECT, INSERT, UPDATE
ON TABLE public.perfiles
TO authenticated;

-- 4. Consultar perfil propio
CREATE POLICY "Consultar perfil propio"
ON public.perfiles
FOR SELECT
TO authenticated
USING ((SELECT auth.uid()) = id);

-- 5. Crear perfil propio
CREATE POLICY "Crear perfil propio"
ON public.perfiles
FOR INSERT
TO authenticated
WITH CHECK ((SELECT auth.uid()) = id);

-- 6. Actualizar perfil propio
CREATE POLICY "Actualizar perfil propio"
ON public.perfiles
FOR UPDATE
TO authenticated
USING ((SELECT auth.uid()) = id)
WITH CHECK ((SELECT auth.uid()) = id);

COMMIT;