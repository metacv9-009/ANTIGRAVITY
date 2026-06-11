ALTER TABLE public.pedidos_nuvem
  DROP CONSTRAINT IF EXISTS pedidos_nuvem_status_transacao_check;

ALTER TABLE public.pedidos_nuvem
  ADD CONSTRAINT pedidos_nuvem_status_transacao_check
  CHECK (status_transacao = ANY (ARRAY[
    'AGUARDANDO_PRECO'::text,
    'PRECIFICADO'::text,
    'VENDA_APROVADA'::text,
    'CANCELADO'::text,
    'PROGRAMADO_LOGISTICA'::text
  ]));