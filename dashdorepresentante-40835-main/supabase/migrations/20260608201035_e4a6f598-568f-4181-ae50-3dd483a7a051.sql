DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'demonstrativos'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.demonstrativos;
  END IF;
END $$;

ALTER TABLE public.demonstrativos REPLICA IDENTITY FULL;