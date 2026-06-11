ALTER TABLE public.pedidos_nuvem 
ADD COLUMN IF NOT EXISTS status_transacao text NOT NULL DEFAULT 'ORCAMENTO';

ALTER TABLE public.caminhao_nuvem
ADD COLUMN IF NOT EXISTS vendedores_confirmados jsonb NOT NULL DEFAULT '[]'::jsonb;