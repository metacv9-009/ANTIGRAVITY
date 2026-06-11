UPDATE public.pedidos_nuvem SET status_transacao = 'VENDA_APROVADA' WHERE status_transacao = 'VENDA_REAL';
UPDATE public.pedidos_nuvem SET status_transacao = 'AGUARDANDO_PRECO' WHERE status_transacao = 'ORCAMENTO';

ALTER TABLE public.pedidos_nuvem ALTER COLUMN status_transacao SET DEFAULT 'AGUARDANDO_PRECO';

ALTER TABLE public.pedidos_nuvem DROP CONSTRAINT IF EXISTS pedidos_nuvem_status_transacao_check;
ALTER TABLE public.pedidos_nuvem
  ADD CONSTRAINT pedidos_nuvem_status_transacao_check
  CHECK (status_transacao IN ('AGUARDANDO_PRECO','PRECIFICADO','VENDA_APROVADA','CANCELADO'));