import { pageHead } from "@/lib/page-head";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Copy, Pencil, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { formatGs } from "@/lib/pricing";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { productNumbers } from "@/lib/product-validation";
import { AdminProductImage } from "@/components/store/AdminProductImage";

export const Route = createFileRoute("/admin/productos/")({ head: () => pageHead("Productos del panel", "Administración de Fuego Urbano PY."), component: List });

function List() {
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [category, setCategory] = useState(""); const [gender, setGender] = useState(""); const [availability, setAvailability] = useState(""); const [page, setPage] = useState(0);
  const cats = useQuery({ queryKey: ["admin-cats"], queryFn: async () => { const r = await supabase.from("categories").select("*").order("sort"); if (r.error) throw r.error; return r.data; } }).data ?? [];
  const query = useQuery({ queryKey: ["admin-products", q, category, gender, availability, page], queryFn: async () => {
    let r = supabase.from("products").select("*", { count: "exact" }).order("created_at", { ascending: false }).range(page * 50, page * 50 + 49);
    const search = q.replace(/[%,()]/g, " ").trim();
    if (search) r = r.or(`name.ilike.%${search}%,sku.ilike.%${search}%`);
    if (category) r = r.eq("category_id", category);
    if (gender) r = r.eq("gender", gender);
    if (availability === "stock") r = r.gt("stock", 0);
    if (availability === "out") r = r.eq("stock", 0);
    if (availability === "active") r = r.eq("active", true);
    if (availability === "inactive") r = r.eq("active", false);
    const result = await r; if (result.error) throw result.error;
    return { rows: result.data, count: result.count ?? 0 };
  } });
  const data = query.data?.rows ?? [];
  const refresh = () => qc.invalidateQueries({ queryKey: ["admin-products"] });
  const patch = async (id: string, v: Database["public"]["Tables"]["products"]["Update"]) => { const { error } = await supabase.from("products").update(v).eq("id", id); if (error) toast.error(error.message); refresh(); };
  const del = async (id: string) => { if (!confirm("¿Eliminar este producto?")) return; const { error } = await supabase.from("products").delete().eq("id", id); if (error) { toast.error("No se pudo eliminar."); return; } toast.success("Eliminado"); refresh(); };
  const dup = async (id: string) => {
    const p = data.find((x) => x.id === id); if (!p) return; const sfx = Math.random().toString(36).slice(2, 6);
    const { id: _i, created_at: _c, updated_at: _u, ...rest } = p;
    const { error } = await supabase.from("products").insert({ ...rest, sku: `${p.sku}-${sfx}`, slug: `${p.slug}-${sfx}`, name: `${p.name} (copia)`, active: false });
    if (error) toast.error(error.message); else toast.success("Duplicado (inactivo)"); refresh();
  };
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-4xl">Productos</h1><Button size="lg" asChild><Link to="/admin/productos/$id" params={{ id: "nuevo" }}><Plus /> Agregar nuevo producto</Link></Button></div>
      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Input aria-label="Buscar productos" placeholder="Buscar por nombre o SKU" value={q} onChange={e => { setQ(e.target.value); setPage(0); }} />
        <select aria-label="Filtrar categoría" className="h-10 w-full border border-input bg-background px-3 text-sm" value={category} onChange={e => { setCategory(e.target.value); setPage(0); }}><option value="">Todas las categorías</option>{cats.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <select aria-label="Filtrar público" className="h-10 w-full border border-input bg-background px-3 text-sm" value={gender} onChange={e => { setGender(e.target.value); setPage(0); }}><option value="">Todos los públicos</option><option value="hombre">Hombre</option><option value="mujer">Mujer</option><option value="unisex">Unisex</option></select>
        <select aria-label="Filtrar disponibilidad" className="h-10 w-full border border-input bg-background px-3 text-sm" value={availability} onChange={e => { setAvailability(e.target.value); setPage(0); }}><option value="">Toda disponibilidad</option><option value="stock">Con stock</option><option value="out">Sin stock</option><option value="active">Activos</option><option value="inactive">Inactivos</option></select>
      </div>
      {query.isError && <p role="alert" className="mt-5 text-destructive">No se pudieron cargar los productos.</p>}
      {query.isPending && <p className="mt-5 text-muted-foreground">Cargando…</p>}
      <div className="mt-4 divide-y divide-border border border-border">
        {data.map((p) => (
          <div key={p.id} className="flex flex-wrap items-center gap-3 p-3">
             <AdminProductImage src={p.images[0]} alt="" className="h-16 w-14 bg-muted object-cover" />
            <div className="min-w-40 flex-1">
              <p className="break-words font-medium">{p.name} {p.is_demo && <span className="ml-1 text-[10px] uppercase text-muted-foreground">demo</span>}</p>
              <p className="text-xs text-muted-foreground">SKU {p.sku} · {formatGs(p.price)}{p.promo_price ? ` → ${formatGs(p.promo_price)}` : ""}</p>
            </div>
             <label className="flex items-center gap-1 text-xs">Stock<Input aria-label={`Stock de ${p.name}`} type="number" min={0} step={1} className="h-10 w-20" defaultValue={p.stock} key={`${p.id}-${p.stock}`} onBlur={e => { const stock = Number(e.target.value); if (!productNumbers.safeParse({ price: p.price, promo_price: p.promo_price, stock }).success) { e.target.value = String(p.stock); toast.error("Ingresá un stock entero válido."); return; } if (stock !== p.stock) patch(p.id, { stock }); }} /></label>
            <label className="flex items-center gap-1 text-xs"><Switch checked={p.featured} onCheckedChange={(v) => patch(p.id, { featured: v })} />Destacado</label>
            <label className="flex items-center gap-1 text-xs"><Switch checked={p.active} onCheckedChange={(v) => patch(p.id, { active: v })} />Activo</label>
            <div className="flex gap-1">
              <Button size="icon" variant="ghost" asChild><Link to="/admin/productos/$id" params={{ id: p.id }} aria-label="Editar"><Pencil /></Link></Button>
              <Button size="icon" variant="ghost" aria-label="Duplicar" onClick={() => dup(p.id)}><Copy /></Button>
              <Button size="icon" variant="ghost" aria-label="Eliminar" onClick={() => del(p.id)}><Trash2 /></Button>
            </div>
          </div>
        ))}
         {!query.isPending && !query.isError && data.length === 0 && <p className="p-6 text-center text-muted-foreground">Sin productos.</p>}
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-muted-foreground">{query.data?.count ?? 0} productos · Página {page + 1}</p><div className="flex gap-2"><Button variant="outline" disabled={page === 0} onClick={() => setPage(p => p - 1)}>Anterior</Button><Button variant="outline" disabled={(page + 1) * 50 >= (query.data?.count ?? 0)} onClick={() => setPage(p => p + 1)}>Siguiente</Button></div></div>
    </div>
  );
}
