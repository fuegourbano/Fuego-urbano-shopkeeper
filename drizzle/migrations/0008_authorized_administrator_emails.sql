CREATE TABLE public.admin_authorizations (
 email text PRIMARY KEY,
 authorized_by uuid NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 CONSTRAINT normalized_admin_email CHECK (email = lower(btrim(email)) AND length(email) BETWEEN 3 AND 254)
);
GRANT SELECT ON public.admin_authorizations TO authenticated;
GRANT ALL ON public.admin_authorizations TO service_role;
ALTER TABLE public.admin_authorizations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "administrators read authorizations" ON public.admin_authorizations FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.authorize_admin_email(_email text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE normalized text := lower(btrim(_email)); target uuid;
BEGIN
 IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE = '42501'; END IF;
 IF normalized IS NULL OR length(normalized) > 254 OR normalized !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' THEN RAISE EXCEPTION 'Invalid email'; END IF;
 INSERT INTO public.admin_authorizations(email, authorized_by) VALUES (normalized, auth.uid()) ON CONFLICT (email) DO NOTHING;
 SELECT id INTO target FROM auth.users WHERE lower(email) = normalized AND email_confirmed_at IS NOT NULL;
 IF target IS NOT NULL THEN
  INSERT INTO public.user_roles(user_id,role) VALUES (target,'admin') ON CONFLICT (user_id,role) DO NOTHING;
 END IF;
END; $$;
REVOKE ALL ON FUNCTION public.authorize_admin_email(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.authorize_admin_email(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.list_admin_access() RETURNS TABLE(email text, status text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE = '42501'; END IF;
 RETURN QUERY
 SELECT u.email::text, 'activo'::text FROM auth.users u JOIN public.user_roles r ON r.user_id = u.id AND r.role = 'admin'
 UNION
 SELECT a.email, CASE WHEN u.id IS NULL THEN 'pendiente_registro' ELSE 'pendiente_confirmacion' END::text
 FROM public.admin_authorizations a LEFT JOIN auth.users u ON lower(u.email) = a.email
 WHERE NOT EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = u.id AND r.role = 'admin')
 ORDER BY 1;
END; $$;
REVOKE ALL ON FUNCTION public.list_admin_access() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_admin_access() TO authenticated;

CREATE OR REPLACE FUNCTION public.apply_authorized_admin_access() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 IF NEW.email_confirmed_at IS NOT NULL AND EXISTS (SELECT 1 FROM public.admin_authorizations WHERE email = lower(NEW.email)) THEN
  INSERT INTO public.user_roles(user_id,role) VALUES (NEW.id,'admin') ON CONFLICT (user_id,role) DO NOTHING;
 END IF;
 RETURN NEW;
END; $$;
REVOKE ALL ON FUNCTION public.apply_authorized_admin_access() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER apply_authorized_admin_access AFTER INSERT OR UPDATE OF email_confirmed_at, email ON auth.users FOR EACH ROW EXECUTE FUNCTION public.apply_authorized_admin_access();