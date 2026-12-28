DROP POLICY IF EXISTS "Users can view own food entries" ON public.food_entries;
CREATE POLICY "Users can view own food entries"
  ON public.food_entries
  FOR SELECT
  TO authenticated
  USING (device_id = (SELECT auth.uid())::text);