export type PricedProduct = { price: number; promo_price: number | null; promo_until?: string | null };

export function effectivePrice(p: PricedProduct, now: Date = new Date()): number {
  if (p.promo_price != null && p.promo_price > 0 && p.promo_price < p.price) {
    if (!p.promo_until || new Date(p.promo_until) > now) return p.promo_price;
  }
  return p.price;
}

export function formatGs(n: number): string {
  return "₲ " + Math.round(n).toLocaleString("es-PY").replace(/,/g, ".");
}

export type Coupon = { code: string; kind: string; value: number; min_subtotal: number; valid_until: string | null; active: boolean };

export function couponDiscount(c: Coupon | null, subtotal: number, now: Date = new Date()): number {
  if (!c || !c.active) return 0;
  if (c.valid_until && new Date(c.valid_until) < now) return 0;
  if (subtotal < c.min_subtotal) return 0;
  const d = c.kind === "percent" ? Math.round((subtotal * Math.min(c.value, 100)) / 100) : c.value;
  return Math.max(0, Math.min(d, subtotal));
}

export type MsgItem = { name: string; sku: string; qty: number; size?: string | null; color?: string | null; unit_price: number };

export function buildWhatsAppMessage(o: {
  number?: number | null; customer_name: string; phone: string; city: string; address?: string | null; notes?: string | null;
  items: MsgItem[]; subtotal: number; discount: number; coupon_code?: string | null;
  shipping_method?: string | null; shipping_cost?: number | null; total: number;
}): string {
  const l: string[] = [];
  l.push(`*NUEVO PEDIDO — FUEGO URBANO PY*${o.number ? ` #${o.number}` : ""}`, "");
  l.push(`*Cliente:* ${o.customer_name}`, `*Teléfono:* ${o.phone}`, `*Ciudad:* ${o.city}`);
  if (o.address) l.push(`*Dirección:* ${o.address}`);
  l.push("", "*Productos:*");
  o.items.forEach((i, idx) => {
    const v = [i.size && `Talle ${i.size}`, i.color && `Color ${i.color}`].filter(Boolean).join(" · ");
    l.push(`${idx + 1}. ${i.name} (SKU ${i.sku})${v ? ` — ${v}` : ""}`, `   ${i.qty} x ${formatGs(i.unit_price)} = ${formatGs(i.qty * i.unit_price)}`);
  });
  l.push("", `*Subtotal:* ${formatGs(o.subtotal)}`);
  if (o.discount > 0) l.push(`*Descuento${o.coupon_code ? ` (${o.coupon_code})` : ""}:* -${formatGs(o.discount)}`);
  if (o.shipping_method) l.push(`*Entrega:* ${o.shipping_method} — ${o.shipping_cost == null ? "costo a confirmar" : o.shipping_cost === 0 ? "sin costo" : formatGs(o.shipping_cost)}`);
  l.push(`*Total estimado:* ${formatGs(o.total)}${o.shipping_cost == null && o.shipping_method ? " + envío" : ""}`);
  if (o.notes) l.push("", `*Observaciones:* ${o.notes}`);
  l.push("", "Quedo atento/a a la confirmación del pedido. ¡Gracias!");
  return l.join("\n");
}

export function whatsappUrl(number: string, text: string): string {
  const digits = number.replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
