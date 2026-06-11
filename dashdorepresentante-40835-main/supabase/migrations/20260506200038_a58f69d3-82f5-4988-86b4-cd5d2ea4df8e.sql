ALTER TABLE public.produtos_nuvem ADD COLUMN IF NOT EXISTS atualizado_em timestamptz;

CREATE OR REPLACE FUNCTION public.touch_produtos_atualizado_em()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.custo_atual IS DISTINCT FROM OLD.custo_atual THEN
    NEW.atualizado_em := now();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_touch_produtos ON public.produtos_nuvem;
CREATE TRIGGER trg_touch_produtos
BEFORE UPDATE ON public.produtos_nuvem
FOR EACH ROW
EXECUTE FUNCTION public.touch_produtos_atualizado_em();