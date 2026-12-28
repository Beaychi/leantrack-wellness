DROP POLICY IF EXISTS "Users can insert own food entries" ON public.food_entries;
DROP POLICY IF EXISTS "Users can update own food entries" ON public.food_entries;
DROP POLICY IF EXISTS "Users can delete own food entries" ON public.food_entries;

CREATE POLICY "Users can insert own food entries"
  ON public.food_entries
  FOR INSERT
  TO authenticated
  WITH CHECK (device_id = (SELECT auth.uid())::text);

CREATE POLICY "Users can update own food entries"
  ON public.food_entries
  FOR UPDATE
  TO authenticated
  USING (device_id = (SELECT auth.uid())::text)
  WITH CHECK (device_id = (SELECT auth.uid())::text);

CREATE POLICY "Users can delete own food entries"
  ON public.food_entries
  FOR DELETE
  TO authenticated
  USING (device_id = (SELECT auth.uid())::text);