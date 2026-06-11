ALTER TABLE public.demonstrativos
  ADD COLUMN IF NOT EXISTS obs_devolucoes TEXT,
  ADD COLUMN IF NOT EXISTS imagem_devolucoes_url TEXT;