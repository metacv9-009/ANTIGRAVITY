
-- Add custo_atual column
ALTER TABLE public.produtos_nuvem ADD COLUMN IF NOT EXISTS custo_atual numeric NOT NULL DEFAULT 0;

-- Unique index on codigo for upsert
CREATE UNIQUE INDEX IF NOT EXISTS produtos_nuvem_codigo_key ON public.produtos_nuvem(codigo);

-- Log table
CREATE TABLE IF NOT EXISTS public.custos_update_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  usuario text,
  total_lidos integer NOT NULL DEFAULT 0,
  total_atualizados integer NOT NULL DEFAULT 0,
  total_nao_encontrados integer NOT NULL DEFAULT 0,
  nao_encontrados jsonb NOT NULL DEFAULT '[]'::jsonb
);

ALTER TABLE public.custos_update_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public select" ON public.custos_update_log FOR SELECT USING (true);
CREATE POLICY "Allow public insert" ON public.custos_update_log FOR INSERT WITH CHECK (true);
