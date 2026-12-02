ALTER TABLE public.products ADD COLUMN IF NOT EXISTS subcategory text NOT NULL DEFAULT '';
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS stock_committed boolean NOT NULL DEFAULT false;
CREATE OR REPLACE FUNCTION public.claim_first_admin() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT public.has_role(auth.uid(), 'admin'::public.app_role) $$;
REVOKE ALL ON FUNCTION public.claim_first_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_first_admin() TO authenticated;
CREATE OR REPLACE FUNCTION public.validate_product_values() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
 IF NEW.price < 0 OR NEW.stock < 0 THEN RAISE EXCEPTION 'El precio y el stock no pueden ser negativos'; END IF;
 IF NEW.promo_price IS NOT NULL AND (NEW.promo_price <= 0 OR NEW.promo_price >= NEW.price) THEN RAISE EXCEPTION 'La promoción debe ser menor al precio minorista y mayor a cero'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER validate_product_values BEFORE INSERT OR UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.validate_product_values();
CREATE OR REPLACE FUNCTION public.commit_order_stock() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE item record; available integer;
BEGIN
 IF NEW.status NOT IN ('nuevo','en_contacto','confirmado','en_preparacion','concluido','cancelado') THEN RAISE EXCEPTION 'Estado inválido'; END IF;
 NEW.stock_committed := OLD.stock_committed;
 IF NEW.status IN ('confirmado','en_preparacion','concluido') AND NOT OLD.stock_committed THEN
  FOR item IN SELECT product_id, sum(qty)::integer AS quantity FROM public.order_items WHERE order_id=NEW.id GROUP BY product_id ORDER BY product_id LOOP
   IF item.product_id IS NULL THEN RAISE EXCEPTION 'Un producto del pedido ya no existe'; END IF;
   SELECT stock INTO available FROM public.products WHERE id=item.product_id AND active FOR UPDATE;
   IF NOT FOUND OR available < item.quantity THEN RAISE EXCEPTION 'Stock insuficiente para confirmar el pedido'; END IF;
   UPDATE public.products SET stock=stock-item.quantity, updated_at=now() WHERE id=item.product_id;
  END LOOP;
  NEW.stock_committed := true;
 ELSIF NEW.status='cancelado' AND OLD.stock_committed THEN
  FOR item IN SELECT product_id, sum(qty)::integer AS quantity FROM public.order_items WHERE order_id=NEW.id GROUP BY product_id ORDER BY product_id LOOP
   UPDATE public.products SET stock=stock+item.quantity, updated_at=now() WHERE id=item.product_id;
  END LOOP;
  NEW.stock_committed := false;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER commit_order_stock BEFORE UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION public.commit_order_stock();