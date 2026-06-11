
CREATE POLICY "demonstrativos_read" ON storage.objects FOR SELECT TO authenticated, anon USING (bucket_id = 'demonstrativos');
CREATE POLICY "demonstrativos_insert" ON storage.objects FOR INSERT TO authenticated, anon WITH CHECK (bucket_id = 'demonstrativos');
CREATE POLICY "demonstrativos_update" ON storage.objects FOR UPDATE TO authenticated, anon USING (bucket_id = 'demonstrativos');
CREATE POLICY "demonstrativos_delete" ON storage.objects FOR DELETE TO authenticated, anon USING (bucket_id = 'demonstrativos');
