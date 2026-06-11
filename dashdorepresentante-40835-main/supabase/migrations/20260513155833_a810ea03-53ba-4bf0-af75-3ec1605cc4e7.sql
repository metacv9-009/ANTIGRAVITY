
-- 1. Atualiza constraint de status para incluir EM_ROTA
ALTER TABLE public.pedidos_nuvem DROP CONSTRAINT IF EXISTS pedidos_nuvem_status_transacao_check;
ALTER TABLE public.pedidos_nuvem ADD CONSTRAINT pedidos_nuvem_status_transacao_check
  CHECK (status_transacao IN (
    'AGUARDANDO_PRECO',
    'PRECIFICADO',
    'APROVADA',
    'CANCELADO',
    'PROGRAMADO_LOGISTICA',
    'MERCADORIA_COLETADA',
    'AGUARDANDO_FATURAMENTO',
    'FATURADO',
    'EM_ROTA',
    'ENTREGUE'
  ));

-- 2. Bucket público para Notas Fiscais
INSERT INTO storage.buckets (id, name, public)
VALUES ('notas_fiscais', 'notas_fiscais', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- 3. Políticas (público pode ler e fazer upload)
DROP POLICY IF EXISTS "NF public read" ON storage.objects;
CREATE POLICY "NF public read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'notas_fiscais');

DROP POLICY IF EXISTS "NF public insert" ON storage.objects;
CREATE POLICY "NF public insert"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'notas_fiscais');

DROP POLICY IF EXISTS "NF public update" ON storage.objects;
CREATE POLICY "NF public update"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'notas_fiscais');
