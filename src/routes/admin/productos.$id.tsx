import { pageHead } from "@/lib/page-head";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { X, Star } from "lucide-react";
import { productNumbers } from "@/lib/product-validation";
import { supabase } from "@/integrations/supabase/client";
import { slugify, uploadProductImage } from "@/lib/admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { AdminProductImage } from "@/components/store/AdminProductImage";

export const Route = createFileRoute("/admin/productos/$id")({ head: () => pageHead("Edición de producto", "Administración de Fuego Urbano PY."), component: Edit });

const empty = { sku: "", name: "", description: "", subcategory: "", category_id: "" as string | null, gender: "unisex", price: 0, promo_price: null as number | null, promo_until: "" as string | null,
  colors: "", sizes: "", stock: 0, images: [] as string[], featured: false, is_new: true, active: true, is_demo: false };

function Edit() {
  const { id } = Route.useParams();
  const isNew = id === "nuevo";
  const navigate = useNavigate(); const qc = useQueryClient();
  const cats = useQuery({ queryKey: ["admin-cats"], queryFn: async () => (await supabase.from("categories").select("*").order("sort")).data ?? [] }).data ?? [];
  const [f, setF] = useState(empty); const [slug, setSlug] = useState(""); const [busy, setBusy] = useState(false); const [up, setUp] = useState(false);
  const [offer, setOffer] = useState(false);
  useEffect(() => {
    if (isNew) return;
    supabase.from("products").select("*").eq("id", id).single().then(({ data: p }) => {
      if (!p) return;
      setSlug(p.slug);
      setOffer(p.promo_price != null);
      setF({ ...p, colors: p.colors.join(", "), sizes: p.sizes.join(", "), promo_until: p.promo_until ? p.promo_until.slice(0, 10) : "" });
    });
  }, [id, isNew]);
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));
  const list = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);

  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return; setUp(true);
    try { const urls = await Promise.all([...files].map(uploadProductImage)); setF(current => ({ ...current, images: [...current.images, ...urls] })); }
    catch (e) { toast.error((e as Error).message); } finally { setUp(false); }
  };
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (offer && f.promo_price == null) return void toast.error("Ingresá el precio promocional.");
    const checked = productNumbers.safeParse({ price: Number(f.price), promo_price: offer ? f.promo_price : null, stock: Number(f.stock) });
    if (!checked.success) return void toast.error(checked.error.issues[0]?.message ?? "Revisá precio y stock.");
    if (up) return;
    setBusy(true);
    const row = { sku: f.sku.trim(), name: f.name.trim(), description: f.description, subcategory: f.subcategory.trim(), category_id: f.category_id || null, gender: f.gender,
      price: Number(f.price), promo_price: offer ? f.promo_price : null, promo_until: offer && f.promo_until ? new Date(f.promo_until).toISOString() : null,
      colors: list(f.colors), sizes: list(f.sizes), stock: Number(f.stock), images: f.images, featured: f.featured, is_new: f.is_new, active: f.active,
      is_demo: false, slug: slug || slugify(`${f.name}-${f.sku}`), updated_at: new Date().toISOString() };
    const { error } = isNew ? await supabase.from("products").insert(row) : await supabase.from("products").update(row).eq("id", id);
    setBusy(false);
    if (error) return void toast.error(error.code === "23505" ? "Ya existe un producto con ese SKU." : error.message);
    toast.success("Guardado"); qc.invalidateQueries(); navigate({ to: "/admin/productos" });
  };
  return (
    <form onSubmit={save} className="max-w-3xl space-y-5">
      <h1 className="text-4xl">{isNew ? "Nuevo producto" : "Editar producto"}</h1>
      <div className="grid gap-4 sm:grid-cols-2">
        <F l="Nombre *"><Input required value={f.name} onChange={(e) => set("name", e.target.value)} /></F>
        <F l="SKU (código) *"><Input required value={f.sku} onChange={(e) => set("sku", e.target.value)} /></F>
        <F l="Subcategoría"><Input value={f.subcategory} onChange={e => set("subcategory", e.target.value)} /></F>
        <F l="Categoría"><select className="h-9 w-full border border-input bg-background px-2 text-sm" value={f.category_id ?? ""} onChange={(e) => set("category_id", e.target.value)}><option value="">—</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></F>
        <F l="Público"><select className="h-9 w-full border border-input bg-background px-2 text-sm" value={f.gender} onChange={(e) => set("gender", e.target.value)}><option value="unisex">Unisex</option><option value="hombre">Hombre</option><option value="mujer">Mujer</option></select></F>
        <F l="Precio minorista (₲) *"><Input required type="number" min={0} value={f.price} onChange={(e) => set("price", Number(e.target.value))} /></F>
        <F l="Precio promocional (₲)"><Input type="number" min={1} step={1} value={f.promo_price ?? ""} onChange={e => { set("promo_price", e.target.value ? Number(e.target.value) : null); setOffer(Boolean(e.target.value)); }} /></F>
        <F l="Promoción válida hasta"><Input type="date" value={f.promo_until ?? ""} onChange={(e) => set("promo_until", e.target.value)} /></F>
        <F l="Stock *"><Input required type="number" min={0} value={f.stock} onChange={(e) => set("stock", Number(e.target.value))} /></F>
        <F l="Colores (separados por coma)"><Input value={f.colors} onChange={(e) => set("colors", e.target.value)} placeholder="Negro, Blanco" /></F>
        <F l="Talles (separados por coma)"><Input value={f.sizes} onChange={(e) => set("sizes", e.target.value)} placeholder="S, M, L, XL" /></F>
      </div>
      <F l="Descripción"><Textarea rows={4} value={f.description} onChange={(e) => set("description", e.target.value)} /></F>
      <div>
        <Label>Fotos (la primera es la principal)</Label>
        <div className="mt-2 flex flex-wrap gap-2">
          {f.images.map((u, i) => (
            <div key={u} className="relative"><AdminProductImage src={u} alt="" className="h-28 w-24 object-cover" />
              <Button size="icon" variant="secondary" type="button" aria-label="Quitar foto" onClick={() => set("images", f.images.filter((_, j) => j !== i))} className="absolute right-1 top-1 size-8"><X /></Button>
              <Button size="icon" variant="secondary" type="button" aria-label={i === 0 ? "Foto principal" : "Usar como principal"} title={i === 0 ? "Foto principal" : "Usar como principal"} disabled={i === 0} onClick={() => set("images", [u, ...f.images.filter((_, j) => j !== i)])} className="absolute bottom-1 left-1 size-8"><Star className={i === 0 ? "fill-current" : ""} /></Button>
            </div>
          ))}
          <label className="flex h-28 w-24 cursor-pointer items-center justify-center border border-dashed border-border text-center text-xs text-muted-foreground">{up ? "Subiendo…" : "+ Agregar"}<input type="file" accept="image/*" multiple className="hidden" onChange={(e) => onFiles(e.target.files)} /></label>
        </div>
      </div>
      <div className="flex flex-wrap gap-6 text-sm">
        <label className="flex items-center gap-2"><Switch checked={f.active} onCheckedChange={(v) => set("active", v)} />Activo</label>
        <label className="flex items-center gap-2"><Switch checked={f.featured} onCheckedChange={(v) => set("featured", v)} />Destacado</label>
        <label className="flex items-center gap-2"><Switch checked={f.is_new} onCheckedChange={(v) => set("is_new", v)} />Novedad</label>
        <label className="flex items-center gap-2"><Switch checked={offer} onCheckedChange={v => { setOffer(v); if (!v) set("promo_price", null); }} />En promoción</label>
      </div>
      <div className="flex gap-3"><Button type="submit" disabled={busy || up}>{busy ? "Guardando…" : "Guardar"}</Button><Button type="button" variant="ghost" onClick={() => navigate({ to: "/admin/productos" })}>Cancelar</Button></div>
    </form>
  );
}
const F = ({ l, children }: { l: string; children: React.ReactNode }) => <div className="space-y-1.5"><Label>{l}</Label>{children}</div>;
