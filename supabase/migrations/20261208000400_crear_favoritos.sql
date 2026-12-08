-- SUCCOSTORE
-- Migracion 004: Crear tabla de favoritos
-- Fecha: 08/12/2026
-- Destinada a una base de datos nueva de Supabase.

BEGIN;

-- 1. Crear tabla de favoritos
CREATE TABLE public.favoritos (
    usuario_id UUID NOT NULL,
    publicacion_id UUID NOT NULL,
    fecha_creacion TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT favoritos_pkey
        PRIMARY KEY (usuario_id, publicacion_id),

    CONSTRAINT favoritos_usuario_id_fkey
        FOREIGN KEY (usuario_id)
        REFERENCES auth.users(id)
        ON DELETE CASCADE,

    CONSTRAINT favoritos_publicacion_id_fkey
        FOREIGN KEY (publicacion_id)
        REFERENCES public.publicaciones(id)
        ON DELETE CASCADE
);

-- 2. Crear indice de publicaciones favoritas
CREATE INDEX favoritos_publicacion_id_idx
ON public.favoritos (publicacion_id);

-- 3. Activar seguridad RLS
ALTER TABLE public.favoritos
ENABLE ROW LEVEL SECURITY;

-- 4. Establecer permisos minimos
REVOKE ALL PRIVILEGES ON TABLE public.favoritos
FROM PUBLIC, anon, authenticated, service_role;

GRANT SELECT, INSERT, DELETE
ON TABLE public.favoritos
TO authenticated;

-- 5. Consultar favoritos propios
CREATE POLICY "Consultar favoritos propios"
ON public.favoritos
FOR SELECT
TO authenticated
USING ((SELECT auth.uid()) = usuario_id);

-- 6. Agregar favoritos propios
CREATE POLICY "Agregar favoritos propios"
ON public.favoritos
FOR INSERT
TO authenticated
WITH CHECK ((SELECT auth.uid()) = usuario_id);

-- 7. Eliminar favoritos propios
CREATE POLICY "Eliminar favoritos propios"
ON public.favoritos
FOR DELETE
TO authenticated
USING ((SELECT auth.uid()) = usuario_id);

COMMIT;