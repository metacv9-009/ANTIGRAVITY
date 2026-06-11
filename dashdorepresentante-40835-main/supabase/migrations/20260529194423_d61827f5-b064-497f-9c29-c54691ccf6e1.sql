DROP TRIGGER IF EXISTS touch_produtos_atualizado_em_trigger ON public.produtos_nuvem;

CREATE TRIGGER touch_produtos_atualizado_em_trigger
BEFORE UPDATE ON public.produtos_nuvem
FOR EACH ROW
EXECUTE FUNCTION public.touch_produtos_atualizado_em();