
CREATE TABLE public.demonstrativos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendedor_nome TEXT NOT NULL,
  competencia TEXT NOT NULL,
  comissao NUMERIC NOT NULL DEFAULT 0,
  meta NUMERIC NOT NULL DEFAULT 0,
  outros_creditos NUMERIC NOT NULL DEFAULT 0,
  estornos NUMERIC NOT NULL DEFAULT 0,
  adiantamentos NUMERIC NOT NULL DEFAULT 0,
  emprestimos NUMERIC NOT NULL DEFAULT 0,
  vales NUMERIC NOT NULL DEFAULT 0,
  clientes_inadimplencia NUMERIC NOT NULL DEFAULT 0,
  gordura_negativa NUMERIC NOT NULL DEFAULT 0,
  premiacao_semana1 NUMERIC NOT NULL DEFAULT 0,
  premiacao_semana2 NUMERIC NOT NULL DEFAULT 0,
  premiacao_semana3 NUMERIC NOT NULL DEFAULT 0,
  premiacao_semana4 NUMERIC NOT NULL DEFAULT 0,
  observacoes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (vendedor_nome, competencia)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.demonstrativos TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.demonstrativos TO authenticated;
GRANT ALL ON public.demonstrativos TO service_role;

ALTER TABLE public.demonstrativos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "demonstrativos_select_all" ON public.demonstrativos FOR SELECT USING (true);
CREATE POLICY "demonstrativos_insert_all" ON public.demonstrativos FOR INSERT WITH CHECK (true);
CREATE POLICY "demonstrativos_update_all" ON public.demonstrativos FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY "demonstrativos_delete_all" ON public.demonstrativos FOR DELETE USING (true);

CREATE OR REPLACE FUNCTION public.touch_demonstrativos_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_demonstrativos_updated_at
BEFORE UPDATE ON public.demonstrativos
FOR EACH ROW EXECUTE FUNCTION public.touch_demonstrativos_updated_at();
