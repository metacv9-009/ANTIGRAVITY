ALTER TABLE public.pedidos_nuvem
  DROP CONSTRAINT IF EXISTS pedidos_nuvem_status_transacao_check;

ALTER TABLE public.pedidos_nuvem
  ADD CONSTRAINT pedidos_nuvem_status_transacao_check
  CHECK (status_transacao IN (
    'AGUARDANDO_PRECO',
    'PRECIFICADO',
    'VENDA_APROVADA',
    'CANCELADO',
    'PROGRAMADO_LOGISTICA',
    'MERCADORIA_COLETADA',
    'AGUARDANDO_FATURAMENTO',
    'FATURADO',
    'ENTREGUE'
  ));