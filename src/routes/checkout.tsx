import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { useCart } from "@/lib/cart";
import { buildWhatsAppMessage, formatGs, whatsappUrl } from "@/lib/pricing";
import { metaQuery } from "@/lib/store.functions";
import { checkCoupon, createOrder } from "@/lib/orders.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/checkout")({
  head: () => ({ meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
    { title: "Finalizar pedido — Fuego Urbano PY" }, { name: "description", content: "Completá tus datos y enviá tu pedido por WhatsApp." },
    { property: "og:title", content: "Finalizar pedido — Fuego Urbano PY" }, { property: "og:description", content: "Finalizá tu pedido por WhatsApp." },
  ] }),
  component: Checkout,
});

function Checkout() {
  const { items, subtotal, clear } = useCart();
  const meta = useQuery(metaQuery()).data;
  const doOrder = useServerFn(createOrder);
  const doCoupon = useServerFn(checkCoupon);
  const [f, setF] = useState({ customer_name: "", phone: "", email: "", city: "", address: "", notes: "" });
  const [ship, setShip] = useState<string>("");
  const [coupon, setCoupon] = useState("");
  const [applied, setApplied] = useState<{ code: string; discount: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ number: number; url: string | null } | null>(null);

  const method = meta?.shipping.find((s) => s.id === ship);
  const discount = applied?.discount ?? 0;
  const total = subtotal - discount + (method?.price ?? 0);
  const up = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  const apply = async () => {
    if (!coupon.trim()) return;
    const r = await doCoupon({ data: { code: coupon.trim(), subtotal } });
    if (r.ok) { setApplied({ code: r.code, discount: r.discount }); toast.success("Cupón aplicado"); } else { setApplied(null); toast.error(r.message); }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ship) return void toast.error("Elegí una modalidad de entrega");
    setBusy(true);
    try {
      const r = await doOrder({ data: { ...f, shipping_method_id: ship, coupon_code: applied?.code, items: items.map((i) => ({ product_id: i.product_id, qty: i.qty, size: i.size, color: i.color })) } });
      if (!r.ok) { r.errors.forEach((x) => toast.error(x)); return; }
      const msg = buildWhatsAppMessage({ ...f, number: r.number, items: r.items, subtotal: r.subtotal, discount: r.discount, coupon_code: r.coupon_code, shipping_method: r.shipping_method, shipping_cost: r.shipping_cost, total: r.total });
      const url = r.whatsapp ? whatsappUrl(r.whatsapp, msg) : null;
      clear();
      setDone({ number: r.number, url });
      if (url) window.open(url, "_blank");
    } catch {
      toast.error("Revisá los datos ingresados.");
    } finally { setBusy(false); }
  };

  if (done) return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="text-5xl">Pedido #{done.number} registrado</h1>
      <p className="mt-4 text-muted-foreground">Tu pedido quedó como <b>pendiente de confirmación</b>. Te vamos a responder por WhatsApp para confirmar disponibilidad, envío y forma de pago.</p>
      {done.url ? <Button asChild variant="whatsapp" size="xl" className="mt-8"><a href={done.url} target="_blank" rel="noreferrer">Abrir WhatsApp</a></Button>
        : <p className="mt-6 text-sm text-muted-foreground">La tienda todavía no configuró su número de WhatsApp. Te contactaremos al teléfono que dejaste.</p>}
    </div>
  );
  if (items.length === 0) return <div className="py-32 text-center"><p className="text-muted-foreground">Tu carrito está vacío.</p><Link to="/tienda" className="mt-4 inline-block underline">Ir a la tienda</Link></div>;

  return (
    <form onSubmit={submit} className="mx-auto grid max-w-7xl gap-10 px-4 py-10 md:grid-cols-[1fr_380px]">
      <div className="space-y-8">
        <h1 className="text-5xl md:text-6xl">Finalizar pedido</h1>
        <section className="grid gap-4 sm:grid-cols-2">
          <Field label="Nombre y apellido *"><Input required minLength={2} maxLength={120} value={f.customer_name} onChange={up("customer_name")} /></Field>
          <Field label="Teléfono *"><Input required type="tel" minLength={6} maxLength={30} value={f.phone} onChange={up("phone")} /></Field>
          <Field label="E-mail (opcional)"><Input type="email" maxLength={160} value={f.email} onChange={up("email")} /></Field>
          <Field label="Ciudad *"><Input required minLength={2} maxLength={80} value={f.city} onChange={up("city")} /></Field>
          <div className="sm:col-span-2"><Field label="Dirección (si es envío)"><Input maxLength={250} value={f.address} onChange={up("address")} /></Field></div>
          <div className="sm:col-span-2"><Field label="Observaciones"><Textarea maxLength={600} value={f.notes} onChange={up("notes")} /></Field></div>
        </section>
        <section>
          <h2 className="mb-3 text-2xl">Entrega</h2>
          <div className="space-y-2">{meta?.shipping.map((s) => (
            <label key={s.id} className={`flex cursor-pointer items-start gap-3 border p-4 ${ship === s.id ? "border-primary" : "border-border"}`}>
              <input type="radio" name="ship" className="mt-1 accent-current" checked={ship === s.id} onChange={() => setShip(s.id)} />
              <span className="flex-1"><span className="block font-medium">{s.name}</span><span className="block text-sm text-muted-foreground">{[s.description, s.regions, s.eta].filter(Boolean).join(" · ")}</span></span>
              <span className="text-sm">{s.price == null ? "A confirmar" : s.price === 0 ? "Sin costo" : formatGs(s.price)}</span>
            </label>
          ))}</div>
        </section>
      </div>
      <aside className="h-fit space-y-4 border border-border bg-card p-6 md:sticky md:top-24">
        <h2 className="text-2xl">Resumen</h2>
        <ul className="space-y-2 text-sm">{items.map((i) => <li key={i.key} className="flex justify-between gap-3"><span>{i.qty}× {i.name}<span className="block text-xs text-muted-foreground">{[i.size, i.color].filter(Boolean).join(" · ")}</span></span><span>{formatGs(i.qty * i.unit_price)}</span></li>)}</ul>
        <div className="flex gap-2"><Input placeholder="Código de cupón" value={coupon} onChange={(e) => setCoupon(e.target.value)} /><Button type="button" variant="outline" onClick={apply}>Aplicar</Button></div>
        <div className="space-y-1 border-t border-border pt-3 text-sm">
          <Row l="Subtotal" r={formatGs(subtotal)} />
          {discount > 0 && <Row l={`Descuento (${applied?.code})`} r={`-${formatGs(discount)}`} />}
          {method && <Row l="Envío" r={method.price == null ? "A confirmar" : method.price === 0 ? "Sin costo" : formatGs(method.price)} />}
          <div className="flex justify-between pt-2 text-lg font-semibold"><span>Total estimado</span><span>{formatGs(total)}</span></div>
        </div>
        <Button type="submit" variant="whatsapp" size="xl" className="w-full whitespace-normal px-4 leading-tight" disabled={busy}>{busy ? "Enviando…" : "Finalizar pedido por WhatsApp"}</Button>
        <p className="text-xs text-muted-foreground">El pedido se confirma por WhatsApp. No se realiza ningún cobro en este sitio.</p>
      </aside>
    </form>
  );
}
const Field = ({ label, children }: { label: string; children: React.ReactNode }) => <div className="space-y-1.5"><Label>{label}</Label>{children}</div>;
const Row = ({ l, r }: { l: string; r: string }) => <div className="flex justify-between"><span className="text-muted-foreground">{l}</span><span>{r}</span></div>;
