DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'pedidos_nuvem',
    'clientes_nuvem',
    'produtos_nuvem',
    'tabelas_preco',
    'avisos_equipe',
    'custos_update_log',
    'itens_pedido_nuvem',
    'caminhao_nuvem'
  ]
  LOOP
    IF NOT EXISTS (
      SELECT 1
      FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime'
        AND schemaname = 'public'
        AND tablename = t
    ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', t);
    END IF;
  END LOOP;
END $$;