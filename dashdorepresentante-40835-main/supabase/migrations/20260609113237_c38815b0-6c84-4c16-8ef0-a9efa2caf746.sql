ALTER TABLE public.pedidos_nuvem ADD COLUMN IF NOT EXISTS status_faturamento text NOT NULL DEFAULT 'NAO_APLICAVEL';

CREATE INDEX IF NOT EXISTS idx_pedidos_status_faturamento ON public.pedidos_nuvem(status_faturamento) WHERE status_faturamento <> 'NAO_APLICAVEL';

-- Backfill
UPDATE public.pedidos_nuvem SET status_faturamento = 'PENDENTE' WHERE status_transacao = 'AGUARDANDO_FATURAMENTO' AND status_faturamento = 'NAO_APLICAVEL';
UPDATE public.pedidos_nuvem SET status_faturamento = 'FATURADO' WHERE status_transacao = 'FATURADO' AND status_faturamento = 'NAO_APLICAVEL';