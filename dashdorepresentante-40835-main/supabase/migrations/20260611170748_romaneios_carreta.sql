CREATE TABLE IF NOT EXISTS public.romaneios_carreta (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    codigo_carreta VARCHAR(20) UNIQUE NOT NULL,
    motorista_nome VARCHAR(100),
    placa_veiculo VARCHAR(10),
    status_carreta VARCHAR(30) DEFAULT 'EM_PREPARACAO', -- EM_PREPARACAO, EM_ROTA, ENTREGUE
    data_previsao_saida DATE,
    cubagem_total_carreta NUMERIC(10,4) DEFAULT 0,
    valor_total_carreta NUMERIC(12,2) DEFAULT 0,
    observacoes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    created_by VARCHAR(50)
);

ALTER TABLE public.pedidos_nuvem 
ADD COLUMN IF NOT EXISTS romaneio_carreta_id UUID REFERENCES public.romaneios_carreta(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS codigo_carreta VARCHAR(20);

-- Enable RLS
ALTER TABLE public.romaneios_carreta ENABLE ROW LEVEL SECURITY;

-- Create policies (permissive for testing/development as per user rules if needed, or open)
CREATE POLICY "Permitir leitura para todos os usuários autenticados" 
ON public.romaneios_carreta 
FOR SELECT 
TO authenticated 
USING (true);

CREATE POLICY "Permitir inserção/atualização para todos os usuários autenticados" 
ON public.romaneios_carreta 
FOR ALL 
TO authenticated 
USING (true)
WITH CHECK (true);
