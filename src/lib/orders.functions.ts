import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { couponDiscount, effectivePrice } from "./pricing";
import { publicClient } from "./public-client.server";

const orderSchema = z.object({
  customer_name: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(6).max(30),
  email: z.string().trim().email().max(160).optional().or(z.literal("")),
  city: z.string().trim().min(2).max(80),
  address: z.string().trim().max(250).optional(),
  notes: z.string().trim().max(600).optional(),
  shipping_method_id: z.string().uuid().optional(),
  coupon_code: z.string().trim().max(40).optional(),
  items: z.array(z.object({
    product_id: z.string().uuid(),
    qty: z.number().int().min(1).max(500),
    size: z.string().max(20).nullable().optional(),
    color: z.string().max(40).nullable().optional(),
  })).min(1).max(60),
});

async function loadCoupon(code: string | undefined) {
  if (!code) return null;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin.from("coupons").select("*").ilike("code", code).maybeSingle();
  return data;
}

export const checkCoupon = createServerFn({ method: "POST" })
  .inputValidator((d: { code: string; subtotal: number }) => z.object({ code: z.string().trim().min(1).max(40), subtotal: z.number().int().nonnegative() }).parse(d))
  .handler(async ({ data }) => {
    const c = await loadCoupon(data.code);
    const discount = couponDiscount(c, data.subtotal);
    if (!c || discount === 0) return { ok: false as const, message: "Cupón inválido, vencido o no aplicable a este monto." };
    return { ok: true as const, code: c.code, discount };
  });

export const createOrder = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => orderSchema.parse(d))
  .handler(async ({ data }) => {
    const sb = publicClient();
    const ids = [...new Set(data.items.map((i) => i.product_id))];
    const { data: prods } = await sb.from("products").select("*").in("id", ids).eq("active", true);
    const map = new Map((prods ?? []).map((p) => [p.id, p]));
    const errors: string[] = [];
    const qtyByProduct = new Map<string, number>();
    const items = data.items.map((i) => {
      const p = map.get(i.product_id);
      if (!p) { errors.push("Un producto ya no está disponible."); return null; }
      if (p.sizes.length && (!i.size || !p.sizes.includes(i.size))) errors.push(`Elegí un talle válido para ${p.name}.`);
      if (p.colors.length && (!i.color || !p.colors.includes(i.color))) errors.push(`Elegí un color válido para ${p.name}.`);
      qtyByProduct.set(p.id, (qtyByProduct.get(p.id) ?? 0) + i.qty);
      return { product_id: p.id, sku: p.sku, name: p.name, size: i.size ?? null, color: i.color ?? null, qty: i.qty, unit_price: effectivePrice(p) };
    }).filter((x): x is NonNullable<typeof x> => !!x);
    for (const [id, q] of qtyByProduct) {
      const p = map.get(id);
      if (!p) continue;
      if (q > p.stock) errors.push(`Stock insuficiente de ${p.name} (disponible: ${p.stock}).`);
    }
    if (errors.length) return { ok: false as const, errors };

    const subtotal = items.reduce((s, i) => s + i.qty * i.unit_price, 0);
    const coupon = await loadCoupon(data.coupon_code);
    const discount = couponDiscount(coupon, subtotal);
    let shippingName: string | null = null, shippingCost: number | null = null;
    if (data.shipping_method_id) {
      const { data: sm } = await sb.from("shipping_methods").select("*").eq("id", data.shipping_method_id).eq("active", true).maybeSingle();
      if (sm) { shippingName = sm.name; shippingCost = sm.price; }
    }
    const total = subtotal - discount + (shippingCost ?? 0);

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: order, error } = await supabaseAdmin.from("orders").insert({
      customer_name: data.customer_name, phone: data.phone, email: data.email || null, city: data.city,
      address: data.address || null, notes: data.notes || null, shipping_method: shippingName, shipping_cost: shippingCost,
      coupon_code: discount > 0 ? coupon?.code ?? null : null, subtotal, discount, total, status: "nuevo",
    }).select("id, number").single();
    if (error || !order) { console.error(error); return { ok: false as const, errors: ["No pudimos registrar el pedido. Intentá de nuevo."] }; }
    const { error: itemsError } = await supabaseAdmin.from("order_items").insert(items.map((i) => ({ ...i, order_id: order.id })));
    if (itemsError) {
      console.error(itemsError);
      await supabaseAdmin.from("orders").delete().eq("id", order.id);
      return { ok: false as const, errors: ["No pudimos guardar los productos del pedido. Intentá de nuevo."] };
    }
    const { data: settings } = await sb.from("store_settings").select("whatsapp").eq("id", 1).maybeSingle();
    return {
      ok: true as const, number: order.number, items, subtotal, discount, total,
      coupon_code: discount > 0 ? coupon?.code ?? null : null, shipping_method: shippingName, shipping_cost: shippingCost,
      whatsapp: settings?.whatsapp ?? "",
    };
  });
