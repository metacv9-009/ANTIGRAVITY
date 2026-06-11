-- Add url_pedido_compra column
ALTER TABLE public.pedidos_nuvem ADD COLUMN IF NOT EXISTS url_pedido_compra text;

-- Update status_transacao check constraint
ALTER TABLE public.pedidos_nuvem DROP CONSTRAINT IF EXISTS pedidos_nuvem_status_transacao_check;
ALTER TABLE public.pedidos_nuvem ADD CONSTRAINT pedidos_nuvem_status_transacao_check
  CHECK (status_transacao IN (
    'RASCUNHO_CARRETA',
    'AGUARDANDO_FECHAMENTO_CARGA',
    'AGUARDANDO_PRECO',
    'PRECIFICADO',
    'VENDA_APROVADA',
    'CANCELADO',
    'PROGRAMADO_LOGISTICA',
    'LIBERADO_COLETA',
    'MERCADORIA_COLETADA',
    'AGUARDANDO_FATURAMENTO',
    'FATURADO',
    'EM_ROTA',
    'ENTREGUE'
  ));

-- Create public bucket pedidos_compra
INSERT INTO storage.buckets (id, name, public)
VALUES ('pedidos_compra', 'pedidos_compra', true)
ON CONFLICT (id) DO NOTHING;

-- Public storage policies for the new bucket
CREATE POLICY "pedidos_compra public select"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'pedidos_compra');

CREATE POLICY "pedidos_compra public insert"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'pedidos_compra');

CREATE POLICY "pedidos_compra public update"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'pedidos_compra');

CREATE POLICY "pedidos_compra public delete"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'pedidos_compra');