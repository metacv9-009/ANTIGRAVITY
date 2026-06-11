ALTER TABLE public.pedidos_nuvem
  ADD COLUMN IF NOT EXISTS coletado_em timestamptz,
  ADD COLUMN IF NOT EXISTS coletado_por text,
  ADD COLUMN IF NOT EXISTS notificado_faturamento_em timestamptz,
  ADD COLUMN IF NOT EXISTS notificado_faturamento_por text;