import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/page-head";
import { effectivePrice, formatGs } from "@/lib/pricing";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { AdminProductImage } from "@/components/store/AdminProductImage";

export const Route = createFileRoute("/admin/")({ head: () => pageHead("Resumen del panel", "Resumen de productos y pedidos de Fuego Urbano."), component: Dash });

function Dash() {
  const recent = useQuery({ queryKey: ["admin-recent"], queryFn: async () => { const r = await supabase.from("products").select("*").order("created_at", { ascending: false }).limit(6); if (r.error) throw r.error; return r.data; } });
  const { data, isError } = useQuery({ queryKey: ["admin-dash"], queryFn: async () => {
    const c = (q: PromiseLike<{ count: number | null; error: unknown }>) => q.then((r) => { if (r.error) throw r.error; return r.count ?? 0; });
    const [total, avail, out, promo, orders, pending] = await Promise.all([
      c(supabase.from("products").select("id", { count: "exact", head: true })),
      c(supabase.from("products").select("id", { count: "exact", head: true }).eq("active", true)),
      c(supabase.from("products").select("id", { count: "exact", head: true }).lte("stock", 0)),
      c(supabase.from("products").select("id", { count: "exact", head: true }).not("promo_price", "is", null).or(`promo_until.is.null,promo_until.gt.${new Date().toISOString()}`)),
      c(supabase.from("orders").select("id", { count: "exact", head: true })),
      c(supabase.from("orders").select("id", { count: "exact", head: true }).in("status", ["nuevo", "en_contacto"])),
    ]);
    const demo = await c(supabase.from("products").select("id", { count: "exact", head: true }).eq("is_demo", true));
    return { total, avail, out, promo, orders, pending, demo };
  } });
  const s = data;
  const cards = [["Productos", s?.total], ["Activos", s?.avail], ["Sin stock", s?.out], ["En promoción", s?.promo], ["Pedidos recibidos", s?.orders], ["Esperando confirmación", s?.pending]];
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4"><h1 className="text-4xl">Resumen</h1><Button size="lg" asChild><Link to="/admin/productos/$id" params={{ id: "nuevo" }}><Plus /> Agregar nuevo producto</Link></Button></div>
      {isError && <p role="alert" className="mt-5 text-destructive">No se pudo cargar el resumen.</p>}
      {!!s?.demo && <p className="mt-4 border border-border bg-card p-4 text-sm">Tenés <b>{s.demo}</b> productos demostrativos. Reemplazalos o eliminalos desde <Link to="/admin/productos" className="underline">Productos</Link>.</p>}
      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3">
        {cards.map(([l, v]) => <div key={l as string} className="border border-border bg-card p-5"><p className="text-xs uppercase tracking-wider text-muted-foreground">{l}</p><p className="mt-2 font-display text-4xl">{v ?? "–"}</p></div>)}
      </div>
      <h2 className="mt-10 text-3xl">Productos recientes</h2>
      {recent.isError && <p role="alert" className="mt-4 text-destructive">No se pudieron cargar los productos recientes.</p>}
      <div className="mt-4 divide-y divide-border">{recent.data?.map(p => <Link key={p.id} to="/admin/productos/$id" params={{ id: p.id }} className="flex items-center gap-4 py-4"><AdminProductImage src={p.images[0]} alt="" className="h-16 w-14 bg-muted object-cover" /><div className="min-w-0 flex-1"><p className="break-words font-medium">{p.name}</p><p className="text-xs text-muted-foreground">{p.sku} · Stock {p.stock}</p></div><p className="shrink-0 text-sm">{formatGs(effectivePrice(p))}</p></Link>)}</div>
    </div>
  );
}
