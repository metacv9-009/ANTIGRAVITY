
CREATE TABLE public.weekly_achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendedor_nome TEXT NOT NULL,
  mes_ano TEXT NOT NULL,
  semana_numero INTEGER NOT NULL,
  bateu_meta BOOLEAN NOT NULL,
  faturamento_snapshot NUMERIC DEFAULT 0,
  meta_acumulada_snapshot NUMERIC DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE (vendedor_nome, mes_ano, semana_numero)
);

ALTER TABLE public.weekly_achievements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all select" ON public.weekly_achievements FOR SELECT USING (true);
CREATE POLICY "Allow all insert" ON public.weekly_achievements FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow all update" ON public.weekly_achievements FOR UPDATE USING (true);
