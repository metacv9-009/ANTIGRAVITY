ALTER TABLE public.pedidos_nuvem
  ADD COLUMN IF NOT EXISTS url_nota_fiscal text,
  ADD COLUMN IF NOT EXISTS entregue_em timestamptz,
  ADD COLUMN IF NOT EXISTS entregue_por text;