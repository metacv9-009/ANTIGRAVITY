
-- Add parallel processing flags
ALTER TABLE public.pedidos_nuvem
  ADD COLUMN IF NOT EXISTS status_compras text NOT NULL DEFAULT 'NAO_APLICAVEL',
  ADD COLUMN IF NOT EXISTS status_logistica text NOT NULL DEFAULT 'NAO_APLICAVEL';

-- Check constraints
ALTER TABLE public.pedidos_nuvem
  DROP CONSTRAINT IF EXISTS pedidos_nuvem_status_compras_check;
ALTER TABLE public.pedidos_nuvem
  ADD CONSTRAINT pedidos_nuvem_status_compras_check
  CHECK (status_compras IN ('NAO_APLICAVEL','PENDENTE','LIBERADO'));

ALTER TABLE public.pedidos_nuvem
  DROP CONSTRAINT IF EXISTS pedidos_nuvem_status_logistica_check;
ALTER TABLE public.pedidos_nuvem
  ADD CONSTRAINT pedidos_nuvem_status_logistica_check
  CHECK (status_logistica IN ('NAO_APLICAVEL','PENDENTE','PROGRAMADO','COLETADO'));

-- Partial indexes
CREATE INDEX IF NOT EXISTS idx_pedidos_status_compras
  ON public.pedidos_nuvem(status_compras)
  WHERE status_compras <> 'NAO_APLICAVEL';

CREATE INDEX IF NOT EXISTS idx_pedidos_status_logistica
  ON public.pedidos_nuvem(status_logistica)
  WHERE status_logistica <> 'NAO_APLICAVEL';

-- Auto-finalize trigger: when all 3 parallel flags complete, set status_transacao = FATURADO
CREATE OR REPLACE FUNCTION public.auto_finalize_pedido()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.status_compras = 'LIBERADO'
     AND NEW.status_faturamento = 'FATURADO'
     AND NEW.status_logistica IN ('PROGRAMADO','COLETADO')
     AND NEW.status_transacao NOT IN ('FATURADO','MERCADORIA_COLETADA','EM_ROTA','ENTREGUE','CANCELADO') THEN
    NEW.status_transacao := 'FATURADO';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_auto_finalize_pedido ON public.pedidos_nuvem;
CREATE TRIGGER trg_auto_finalize_pedido
  BEFORE UPDATE ON public.pedidos_nuvem
  FOR EACH ROW
  EXECUTE FUNCTION public.auto_finalize_pedido();

-- Backfill: pedidos legados que ja estavam aprovados/em curso entram no novo modelo paralelo
UPDATE public.pedidos_nuvem
SET status_compras = CASE
      WHEN status_transacao IN ('LIBERADO_COLETA','MERCADORIA_COLETADA','AGUARDANDO_FATURAMENTO','FATURADO','EM_ROTA','ENTREGUE')
        THEN 'LIBERADO'
      WHEN status_transacao IN ('VENDA_APROVADA','AGUARDANDO_FECHAMENTO_CARGA','PROGRAMADO_LOGISTICA')
        THEN 'PENDENTE'
      ELSE status_compras
    END,
    status_logistica = CASE
      WHEN status_transacao IN ('MERCADORIA_COLETADA','EM_ROTA','ENTREGUE')
        THEN 'COLETADO'
      WHEN status_transacao IN ('PROGRAMADO_LOGISTICA','LIBERADO_COLETA','AGUARDANDO_FATURAMENTO','FATURADO')
        THEN 'PROGRAMADO'
      WHEN status_transacao IN ('VENDA_APROVADA','AGUARDANDO_FECHAMENTO_CARGA')
        THEN 'PENDENTE'
      ELSE status_logistica
    END,
    status_faturamento = CASE
      WHEN status_transacao = 'FATURADO' THEN 'FATURADO'
      WHEN status_transacao IN ('VENDA_APROVADA','AGUARDANDO_FECHAMENTO_CARGA','PROGRAMADO_LOGISTICA','LIBERADO_COLETA','MERCADORIA_COLETADA','AGUARDANDO_FATURAMENTO')
        THEN 'PENDENTE'
      ELSE status_faturamento
    END
WHERE status_transacao IN (
  'VENDA_APROVADA','AGUARDANDO_FECHAMENTO_CARGA','PROGRAMADO_LOGISTICA',
  'LIBERADO_COLETA','MERCADORIA_COLETADA','AGUARDANDO_FATURAMENTO','FATURADO','EM_ROTA','ENTREGUE'
);
