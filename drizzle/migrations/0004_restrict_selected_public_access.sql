CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
 SELECT CASE WHEN auth.uid() IS NOT NULL AND _user_id = auth.uid()
 THEN EXISTS(SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = _role)
 ELSE false END
$$;
ALTER POLICY "public read categories" ON public.categories TO anon, authenticated USING (active);
ALTER POLICY "read product media" ON storage.objects TO anon, authenticated
USING (
 bucket_id = 'product-images'
 AND EXISTS (
  SELECT 1 FROM public.products p
  WHERE p.active
  AND ('/api/public/product-images/' || storage.objects.name) = ANY(p.images)
 )
);