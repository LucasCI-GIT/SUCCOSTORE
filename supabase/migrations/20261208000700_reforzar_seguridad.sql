-- SUCCOSTORE
-- Migracion 007: Reforzar seguridad
-- Fecha: 08/12/2026

BEGIN;

-- 1. Impedir precios no finitos en publicaciones

ALTER TABLE public.publicaciones
ADD CONSTRAINT publicaciones_precio_finito_check
CHECK (
    precio NOT IN (
        'NaN'::NUMERIC,
        'Infinity'::NUMERIC,
        '-Infinity'::NUMERIC
    )
);

-- 2. Impedir totales no finitos en pedidos

ALTER TABLE public.pedidos
ADD CONSTRAINT pedidos_total_finito_check
CHECK (
    total NOT IN (
        'NaN'::NUMERIC,
        'Infinity'::NUMERIC,
        '-Infinity'::NUMERIC
    )
);

-- 3. Impedir precios no finitos en detalles

ALTER TABLE public.detalle_pedidos
ADD CONSTRAINT detalle_pedidos_precio_finito_check
CHECK (
    precio_unitario NOT IN (
        'NaN'::NUMERIC,
        'Infinity'::NUMERIC,
        '-Infinity'::NUMERIC
    )
);

-- 4. Restringir almacenamiento de imagenes

UPDATE storage.buckets
SET
    file_size_limit = 5242880,
    allowed_mime_types = ARRAY[
        'image/jpeg',
        'image/png',
        'image/webp'
    ]::TEXT[]
WHERE id = 'publicaciones';

COMMIT;