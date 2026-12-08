-- SUCCOSTORE
-- Migracion 005: Configurar Storage de publicaciones
-- Fecha: 08/12/2026
-- Destinada a una base de datos nueva de Supabase.

BEGIN;

-- 1. Crear bucket publico de publicaciones
INSERT INTO storage.buckets (
    id,
    name,
    public,
    file_size_limit,
    allowed_mime_types
)
VALUES (
    'publicaciones',
    'publicaciones',
    true,
    NULL,
    NULL
);

-- 2. Subir imagenes propias
CREATE POLICY "Subir imagenes propias"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
    bucket_id = 'publicaciones'
    AND (storage.foldername(name))[1] = auth.uid()::text
);

-- 3. Consultar imagenes propias
CREATE POLICY "Consultar imagenes propias"
ON storage.objects
FOR SELECT
TO authenticated
USING (
    bucket_id = 'publicaciones'
    AND (storage.foldername(name))[1] = auth.uid()::text
);

-- 4. Actualizar imagenes propias
CREATE POLICY "Actualizar imagenes propias"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
    bucket_id = 'publicaciones'
    AND (storage.foldername(name))[1] = auth.uid()::text
)
WITH CHECK (
    bucket_id = 'publicaciones'
    AND (storage.foldername(name))[1] = auth.uid()::text
);

-- 5. Eliminar imagenes propias
CREATE POLICY "Eliminar imagenes propias"
ON storage.objects
FOR DELETE
TO authenticated
USING (
    bucket_id = 'publicaciones'
    AND (storage.foldername(name))[1] = auth.uid()::text
);

COMMIT;