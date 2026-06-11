-- Migrate existing rows
UPDATE public.pedidos_nuvem SET status_transacao = 'AGUARDANDO_PRECO' WHERE status_transacao = 'ORCAMENTO';
UPDATE public.pedidos_nuvem SET status_transacao = 'VENDA_APROVADA' WHERE status_transacao = 'VENDA_REAL';

-- New default
ALTER TABLE public.pedidos_nuvem ALTER COLUMN status_transacao SET DEFAULT 'AGUARDANDO_PRECO';

-- Ensure full row payloads on realtime updates
ALTER TABLE public.pedidos_nuvem REPLICA IDENTITY FULL;

-- Enable realtime publication (idempotent)
DO $$
BEGIN
  BEGIN
    EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.pedidos_nuvem';
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
END$$;