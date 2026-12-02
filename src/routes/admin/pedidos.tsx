import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { ChevronDown, MessageCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { ORDER_STATUSES } from "@/lib/admin";
import { formatGs, whatsappUrl } from "@/lib/pricing";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { pageHead } from "@/lib/page-head";
export const Route = createFileRoute("/admin/pedidos")({ head: () => pageHead("Pedidos del panel", "Seguimiento de pedidos de Fuego Urbano."), component: Orders });
function Orders() {
 const qc = useQueryClient(); const [filter, setFilter] = useState(""); const [search, setSearch] = useState(""); const [open, setOpen] = useState<string | null>(null);
 const query = useQuery({ queryKey: ["admin-orders", filter], queryFn: async () => { let q = supabase.from("orders").select("*, order_items(*)").order("created_at", { ascending: false }).limit(500); if (filter) q = q.eq("status", filter); const r = await q; if (r.error) throw r.error; return r.data; } });
 const update = async (id: string, status: string) => { const r = await supabase.from("orders").update({ status }).eq("id", id); if (r.error) toast.error(r.error.message); else { await qc.invalidateQueries(); toast.success("Estado actualizado"); } };
 const rows = query.data?.filter(r => `${r.number} ${r.customer_name} ${r.phone}`.toLowerCase().includes(search.toLowerCase()));
 return <div><h1 className="text-4xl">Pedidos</h1><div className="mt-5 flex flex-wrap gap-3"><Input className="max-w-sm" aria-label="Buscar pedido" placeholder="Número, cliente o teléfono" value={search} onChange={e => setSearch(e.target.value)} /><select aria-label="Filtrar estado" className="h-9 border border-input bg-background px-3 text-sm" value={filter} onChange={e => setFilter(e.target.value)}><option value="">Todos los estados</option>{ORDER_STATUSES.map(s => <option key={s.v} value={s.v}>{s.l}</option>)}</select></div>
 {query.isError && <p role="alert" className="mt-6 text-destructive">No se pudieron cargar los pedidos.</p>}
 <div className="mt-6 divide-y divide-border">{rows?.map(o => <section key={o.id} className="py-5"><div className="flex flex-wrap items-center gap-3"><Button variant="ghost" size="icon" aria-label={`Ver pedido ${o.number}`} onClick={() => setOpen(open === o.id ? null : o.id)}><ChevronDown /></Button><div className="min-w-0 flex-1"><p className="font-medium">#{o.number} · {o.customer_name}</p><p className="text-xs text-muted-foreground">{new Date(o.created_at).toLocaleString("es-PY")} · {o.city}</p></div><span className="font-semibold">{formatGs(o.total)}</span><select aria-label={`Estado del pedido ${o.number}`} className="h-9 max-w-full border border-input bg-background px-2 text-sm" value={o.status} onChange={e => update(o.id, e.target.value)}>{ORDER_STATUSES.map(s => <option key={s.v} value={s.v}>{s.l}</option>)}</select></div>
 {open === o.id && <div className="mt-5 space-y-3 border-l border-border pl-5 text-sm"><p>{o.phone}{o.email ? ` · ${o.email}` : ""}</p>{o.address && <p>{o.address}</p>}<p>Entrega: {o.shipping_method ?? "Sin modalidad"} · {o.shipping_cost == null ? "Costo a confirmar" : formatGs(o.shipping_cost)}</p><ul className="divide-y divide-border">{o.order_items.map(i => <li key={i.id} className="flex flex-wrap justify-between gap-2 py-3"><span>{i.qty}× {i.name}<span className="block text-xs text-muted-foreground">SKU {i.sku} · {[i.size, i.color].filter(Boolean).join(" · ")}</span></span><span>{formatGs(i.unit_price * i.qty)}</span></li>)}</ul><p>Subtotal: {formatGs(o.subtotal)} · Descuento: {formatGs(o.discount)}{o.coupon_code ? ` (${o.coupon_code})` : ""}</p>{o.notes && <p>Observaciones: {o.notes}</p>}<Button asChild variant="outline"><a href={whatsappUrl(o.phone, `Hola ${o.customer_name}, te escribimos de Fuego Urbano sobre tu pedido #${o.number}.`)} target="_blank" rel="noreferrer"><MessageCircle /> Contactar cliente</a></Button></div>}</section>)}</div>{query.isPending && <p className="py-8 text-muted-foreground">Cargando…</p>}{rows?.length === 0 && <p className="py-8 text-muted-foreground">Sin pedidos.</p>}</div>;
}
