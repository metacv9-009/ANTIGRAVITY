ALTER TABLE public.pedidos_nuvem DROP CONSTRAINT IF EXISTS pedidos_nuvem_status_transacao_check;
ALTER TABLE public.pedidos_nuvem ADD CONSTRAINT pedidos_nuvem_status_transacao_check CHECK (status_transacao = ANY (ARRAY[
  'AGUARDANDO_PRECO'::text,
  'PRECIFICADO'::text,
  'APROVADA'::text,
  'VENDA_APROVADA'::text,
  'AGUARDANDO_FECHAMENTO_CARGA'::text,
  'RASCUNHO_CARRETA'::text,
  'CANCELADO'::text,
  'PROGRAMADO_LOGISTICA'::text,
  'MERCADORIA_COLETADA'::text,
  'AGUARDANDO_FATURAMENTO'::text,
  'FATURADO'::text,
  'EM_ROTA'::text,
  'ENTREGUE'::text
]));