ALTER TABLE public.pedidos_nuvem
  ADD COLUMN IF NOT EXISTS data_previsao_logistica date,
  ADD COLUMN IF NOT EXISTS observacao_logistica text,
  ADD COLUMN IF NOT EXISTS programado_em timestamptz,
  ADD COLUMN IF NOT EXISTS programado_por text;