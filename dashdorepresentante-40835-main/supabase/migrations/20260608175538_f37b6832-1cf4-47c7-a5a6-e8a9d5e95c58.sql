
ALTER TABLE public.demonstrativos
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'rascunho',
  ADD COLUMN IF NOT EXISTS fechado_em timestamptz,
  ADD COLUMN IF NOT EXISTS fechado_por text;

CREATE OR REPLACE FUNCTION public.protect_fechado_demonstrativos()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD.status = 'fechado' THEN
      RAISE EXCEPTION 'Demonstrativo fechado não pode ser excluído. Reabra antes.';
    END IF;
    RETURN OLD;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    -- Allow update only if the row was rascunho, OR if this update is reopening (fechado -> rascunho)
    IF OLD.status = 'fechado' AND NEW.status = 'fechado' THEN
      RAISE EXCEPTION 'Demonstrativo fechado é imutável. Reabra antes de editar.';
    END IF;
    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_fechado_demonstrativos ON public.demonstrativos;
CREATE TRIGGER trg_protect_fechado_demonstrativos
BEFORE UPDATE OR DELETE ON public.demonstrativos
FOR EACH ROW EXECUTE FUNCTION public.protect_fechado_demonstrativos();
