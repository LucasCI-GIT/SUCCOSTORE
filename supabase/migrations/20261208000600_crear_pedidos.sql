
BEGIN;

-- ==========================================
-- SUCCOSTORE: Sistema de pedidos simulados
-- ==========================================

-- 1. Tabla principal de pedidos

CREATE TABLE public.pedidos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    usuario_id UUID NOT NULL
        REFERENCES auth.users(id) ON DELETE CASCADE,

    total NUMERIC NOT NULL
        CHECK (total >= 0),

    estado TEXT NOT NULL DEFAULT 'simulado'
        CHECK (estado = 'simulado'),

    fecha_creacion TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Detalle de los productos comprados

CREATE TABLE public.detalle_pedidos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    pedido_id UUID NOT NULL
        REFERENCES public.pedidos(id) ON DELETE CASCADE,

    publicacion_id UUID
        REFERENCES public.publicaciones(id) ON DELETE SET NULL,

    titulo_producto TEXT NOT NULL,

    precio_unitario NUMERIC NOT NULL
        CHECK (precio_unitario >= 0),

    CONSTRAINT detalle_pedidos_producto_unico
        UNIQUE (pedido_id, publicacion_id)
);

-- 3. Indices

CREATE INDEX pedidos_usuario_id_idx
    ON public.pedidos (usuario_id);

CREATE INDEX detalle_pedidos_publicacion_id_idx
    ON public.detalle_pedidos (publicacion_id);

-- 4. Activar seguridad RLS

ALTER TABLE public.pedidos
    ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.detalle_pedidos
    ENABLE ROW LEVEL SECURITY;

-- 5. Restringir permisos directos

REVOKE ALL PRIVILEGES
    ON TABLE public.pedidos
    FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES
    ON TABLE public.detalle_pedidos
    FROM PUBLIC, anon, authenticated, service_role;

GRANT SELECT ON TABLE public.pedidos
    TO authenticated;

GRANT SELECT ON TABLE public.detalle_pedidos
    TO authenticated;

-- 6. Politicas de seguridad

CREATE POLICY "Consultar pedidos propios"
ON public.pedidos
FOR SELECT
TO authenticated
USING (
    (SELECT auth.uid()) = usuario_id
);

CREATE POLICY "Consultar detalles de pedidos propios"
ON public.detalle_pedidos
FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.pedidos AS p
        WHERE p.id = detalle_pedidos.pedido_id
        AND p.usuario_id = (SELECT auth.uid())
    )
);

-- 7. Funcion segura para registrar pedidos

CREATE FUNCTION public.crear_pedido(
    p_publicaciones UUID[]
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_usuario UUID;
    v_pedido UUID;
    v_total NUMERIC := 0;
    v_cantidad INTEGER := 0;
    v_producto RECORD;
BEGIN

    -- Identificar al comprador desde su sesion

    v_usuario := auth.uid();

    IF v_usuario IS NULL THEN
        RAISE EXCEPTION 'Debes iniciar sesion.';
    END IF;

    -- Validar contenido del carrito

    IF p_publicaciones IS NULL
        OR cardinality(p_publicaciones) = 0 THEN

        RAISE EXCEPTION 'El carrito esta vacio.';
    END IF;

    IF cardinality(p_publicaciones) > 50 THEN
        RAISE EXCEPTION 'Maximo 50 productos por pedido.';
    END IF;

    IF array_position(p_publicaciones, NULL) IS NOT NULL THEN
        RAISE EXCEPTION 'Identificador de producto invalido.';
    END IF;

    -- Evitar productos duplicados

    IF (
        SELECT count(DISTINCT producto_id)
        FROM unnest(p_publicaciones) AS t(producto_id)
    ) <> cardinality(p_publicaciones) THEN

        RAISE EXCEPTION 'El carrito contiene duplicados.';
    END IF;

    -- Crear pedido inicial

    INSERT INTO public.pedidos (
        usuario_id,
        total,
        estado
    )
    VALUES (
        v_usuario,
        0,
        'simulado'
    )
    RETURNING id INTO v_pedido;

    -- Obtener productos y precios desde la base de datos

    FOR v_producto IN
        SELECT
            p.id,
            p.titulo,
            p.precio
        FROM public.publicaciones AS p
        WHERE p.id = ANY(p_publicaciones)
        ORDER BY p.id
        FOR SHARE
    LOOP

        INSERT INTO public.detalle_pedidos (
            pedido_id,
            publicacion_id,
            titulo_producto,
            precio_unitario
        )
        VALUES (
            v_pedido,
            v_producto.id,
            v_producto.titulo,
            v_producto.precio
        );

        v_total := v_total + v_producto.precio;
        v_cantidad := v_cantidad + 1;

    END LOOP;

    -- Comprobar que todos los productos existen

    IF v_cantidad <> cardinality(p_publicaciones) THEN
        RAISE EXCEPTION
            'Uno o mas productos ya no estan disponibles.';
    END IF;

    -- Actualizar el total real

    UPDATE public.pedidos
    SET total = v_total
    WHERE id = v_pedido;

    RETURN v_pedido;

END;
$$;

-- 8. Permitir ejecutar la funcion solo a usuarios autenticados

REVOKE ALL
    ON FUNCTION public.crear_pedido(UUID[])
    FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE
    ON FUNCTION public.crear_pedido(UUID[])
    TO authenticated;

COMMIT;
