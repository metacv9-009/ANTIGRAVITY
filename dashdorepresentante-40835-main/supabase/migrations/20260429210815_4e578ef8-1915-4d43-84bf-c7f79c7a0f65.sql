CREATE TABLE public.avisos_equipe (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  mensagem TEXT NOT NULL,
  status_ativo BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.avisos_equipe ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public select" ON public.avisos_equipe FOR SELECT USING (true);
CREATE POLICY "Allow public insert" ON public.avisos_equipe FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update" ON public.avisos_equipe FOR UPDATE USING (true);
CREATE POLICY "Allow public delete" ON public.avisos_equipe FOR DELETE USING (true);

CREATE INDEX idx_avisos_equipe_ativo ON public.avisos_equipe (status_ativo, created_at DESC);