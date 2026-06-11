
-- clientes_nuvem
CREATE TABLE public.clientes_nuvem (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  razao_social text NOT NULL,
  nome_fantasia text,
  cnpj text,
  endereco text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.clientes_nuvem ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public select" ON public.clientes_nuvem FOR SELECT USING (true);
CREATE POLICY "Allow public insert" ON public.clientes_nuvem FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update" ON public.clientes_nuvem FOR UPDATE USING (true);
CREATE POLICY "Allow public delete" ON public.clientes_nuvem FOR DELETE USING (true);

-- produtos_nuvem
CREATE TABLE public.produtos_nuvem (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo text UNIQUE NOT NULL,
  descricao text NOT NULL,
  unidade text DEFAULT 'UN',
  custo_base numeric DEFAULT 0,
  markup_base numeric DEFAULT 0,
  cubagem numeric DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.produtos_nuvem ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public select" ON public.produtos_nuvem FOR SELECT USING (true);
CREATE POLICY "Allow public insert" ON public.produtos_nuvem FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update" ON public.produtos_nuvem FOR UPDATE USING (true);
CREATE POLICY "Allow public delete" ON public.produtos_nuvem FOR DELETE USING (true);

-- tabelas_preco
CREATE TABLE public.tabelas_preco (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  produto_id uuid NOT NULL REFERENCES public.produtos_nuvem(id) ON DELETE CASCADE,
  nome_tabela text NOT NULL,
  preco numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.tabelas_preco ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public select" ON public.tabelas_preco FOR SELECT USING (true);
CREATE POLICY "Allow public insert" ON public.tabelas_preco FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update" ON public.tabelas_preco FOR UPDATE USING (true);
CREATE POLICY "Allow public delete" ON public.tabelas_preco FOR DELETE USING (true);

-- pedidos_nuvem
CREATE TABLE public.pedidos_nuvem (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cliente_id uuid NOT NULL REFERENCES public.clientes_nuvem(id),
  vendedor_nome text NOT NULL,
  tipo_faturamento text,
  condicao_pagamento text,
  observacoes text,
  total numeric DEFAULT 0,
  cubagem_total numeric DEFAULT 0,
  status text DEFAULT 'rascunho',
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.pedidos_nuvem ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public select" ON public.pedidos_nuvem FOR SELECT USING (true);
CREATE POLICY "Allow public insert" ON public.pedidos_nuvem FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update" ON public.pedidos_nuvem FOR UPDATE USING (true);
CREATE POLICY "Allow public delete" ON public.pedidos_nuvem FOR DELETE USING (true);

-- itens_pedido_nuvem
CREATE TABLE public.itens_pedido_nuvem (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pedido_id uuid NOT NULL REFERENCES public.pedidos_nuvem(id) ON DELETE CASCADE,
  produto_id uuid NOT NULL REFERENCES public.produtos_nuvem(id),
  tabela_preco_id uuid REFERENCES public.tabelas_preco(id),
  quantidade numeric NOT NULL DEFAULT 1,
  preco_unitario numeric NOT NULL DEFAULT 0,
  subtotal numeric NOT NULL DEFAULT 0,
  cubagem_item numeric DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.itens_pedido_nuvem ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public select" ON public.itens_pedido_nuvem FOR SELECT USING (true);
CREATE POLICY "Allow public insert" ON public.itens_pedido_nuvem FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update" ON public.itens_pedido_nuvem FOR UPDATE USING (true);
CREATE POLICY "Allow public delete" ON public.itens_pedido_nuvem FOR DELETE USING (true);

-- caminhao_nuvem
CREATE TABLE public.caminhao_nuvem (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  capacidade_total numeric NOT NULL DEFAULT 55,
  cubagem_usada numeric NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'aberto',
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.caminhao_nuvem ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public select" ON public.caminhao_nuvem FOR SELECT USING (true);
CREATE POLICY "Allow public insert" ON public.caminhao_nuvem FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update" ON public.caminhao_nuvem FOR UPDATE USING (true);
CREATE POLICY "Allow public delete" ON public.caminhao_nuvem FOR DELETE USING (true);

-- Enable realtime on caminhao_nuvem
ALTER PUBLICATION supabase_realtime ADD TABLE public.caminhao_nuvem;
