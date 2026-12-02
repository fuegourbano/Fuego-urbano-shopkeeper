import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Minus, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { productQuery, productsQuery } from "@/lib/store.functions";
import { effectivePrice, formatGs } from "@/lib/pricing";
import { useCart } from "@/lib/cart";
import { Button } from "@/components/ui/button";
import { ProductCard } from "@/components/store/ProductCard";
import { StoreImage } from "@/components/store/StoreImage";

export const Route = createFileRoute("/producto/$slug")({
  loader: async ({ context, params }) => {
    const p = await context.queryClient.ensureQueryData(productQuery(params.slug));
    if (!p) throw notFound();
    return { name: p.name, description: p.description, image: p.images[0] };
  },
  head: ({ loaderData }) => ({ meta: loaderData ? [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }, ...(loaderData.image?.startsWith("https://") ? [{ property: "og:image", content: loaderData.image }, { name: "twitter:image", content: loaderData.image }] : []),
    { title: `${loaderData.name} — Fuego Urbano PY` },
    { name: "description", content: loaderData.description.slice(0, 155) },
    { property: "og:title", content: `${loaderData.name} — Fuego Urbano PY` },
    { property: "og:description", content: loaderData.description.slice(0, 155) },
  ] : [{ title: "Producto no disponible — Fuego Urbano PY" }, { name: "robots", content: "noindex" }] }),
  notFoundComponent: () => <div className="py-32 text-center"><h1 className="text-5xl">Producto no encontrado</h1><Link to="/tienda" className="mt-6 inline-block underline">Volver a la tienda</Link></div>,
  component: ProductPage,
});

function ProductPage() {
  const { slug } = Route.useParams();
  const p = useSuspenseQuery(productQuery(slug)).data;
  if (!p) return null;
  const related = useQuery(productsQuery({ cat: undefined, limit: 4, exclude: p.id, genero: p.gender === "unisex" ? undefined : (p.gender as "hombre" | "mujer") })).data?.products ?? [];
  const { add, setOpen } = useCart();
  const [img, setImg] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [size, setSize] = useState<string | null>(p.sizes.length === 1 ? p.sizes[0] ?? null : null);
  const [color, setColor] = useState<string | null>(p.colors.length === 1 ? p.colors[0] ?? null : null);
  const [qty, setQty] = useState(1);
  const price = effectivePrice(p);
  const out = p.stock <= 0;

  const onAdd = () => {
    if (p.sizes.length && !size) return void toast.error("Elegí un talle");
    if (p.colors.length && !color) return void toast.error("Elegí un color");
    add({ product_id: p.id, slug: p.slug, name: p.name, sku: p.sku, image: p.images[0] ?? "", size, color, qty, unit_price: price, stock: p.stock });
    toast.success("Agregado al carrito", { action: { label: "Ver", onClick: () => setOpen(true) } });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <nav className="mb-6 text-xs uppercase tracking-wider text-muted-foreground"><Link to="/tienda">Tienda</Link> / {p.name}</nav>
      <div className="grid gap-10 md:grid-cols-2">
        <div>
          <button className="block w-full overflow-hidden bg-muted" onClick={() => setZoom(true)} aria-label="Ampliar imagen">
            <StoreImage src={p.images[img]} alt={p.name} priority sizes="(min-width: 1280px) 600px, (min-width: 768px) 50vw, 100vw" className="aspect-[4/5] w-full object-cover" />
          </button>
          {p.images.length > 1 && (
            <div className="mt-3 flex gap-2">{p.images.map((u, i) => (
              <button key={u} onClick={() => setImg(i)} className={`h-20 w-16 overflow-hidden border ${i === img ? "border-primary" : "border-transparent opacity-60"}`}><StoreImage src={u} alt="" sizes="64px" className="h-full w-full object-cover" /></button>
            ))}</div>
          )}
        </div>
        <div>
          {p.is_demo && <p className="mb-3 inline-block border border-border px-2 py-1 text-[10px] uppercase tracking-widest text-muted-foreground">Producto demostrativo</p>}
          <h1 className="text-5xl leading-none md:text-6xl">{p.name}</h1>
          <p className="mt-2 text-xs text-muted-foreground">SKU {p.sku}</p>
          <p className="mt-5 text-2xl font-semibold">{formatGs(price)}{price < p.price && <span className="ml-3 text-lg font-normal text-muted-foreground line-through">{formatGs(p.price)}</span>}</p>
          <p className={`mt-2 text-sm ${out ? "text-destructive" : "text-muted-foreground"}`}>{out ? "Sin stock" : p.stock <= 3 ? `¡Últimas ${p.stock} unidades!` : "Disponible"}</p>

          {p.colors.length > 0 && <Opt label="Color" opts={p.colors} value={color} onChange={setColor} />}
          {p.sizes.length > 0 && <Opt label="Talle" opts={p.sizes} value={size} onChange={setSize} />}

          <div className="mt-6 flex gap-3">
            <div className="flex items-center border border-border">
              <button aria-label="Restar" className="p-3" onClick={() => setQty((q) => Math.max(1, q - 1))}><Minus className="size-4" /></button>
              <span className="w-10 text-center">{qty}</span>
              <button aria-label="Sumar" className="p-3" onClick={() => setQty((q) => Math.min(p.stock, q + 1))}><Plus className="size-4" /></button>
            </div>
            <Button variant="hero" size="xl" className="min-w-0 flex-1 whitespace-normal px-3 leading-tight" disabled={out} onClick={onAdd}>{out ? "Agotado" : "Agregar al carrito"}</Button>
          </div>
          <p className="mt-8 whitespace-pre-line text-muted-foreground">{p.description}</p>
        </div>
      </div>
      {related.length > 0 && (
        <section className="mt-20"><h2 className="mb-6 text-4xl">También te puede gustar</h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">{related.map((r) => <ProductCard key={r.id} p={r} />)}</div></section>
      )}
      {zoom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/95 p-4" onClick={() => setZoom(false)}>
          <button aria-label="Cerrar" className="absolute right-4 top-4"><X className="size-7" /></button>
          <StoreImage src={p.images[img]} alt={p.name} sizes="100vw" className="max-h-full max-w-full object-contain" />
        </div>
      )}
    </div>
  );
}

function Opt({ label, opts, value, onChange }: { label: string; opts: string[]; value: string | null; onChange: (v: string) => void }) {
  return (
    <div className="mt-6">
      <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em]">{label}{value && <span className="ml-2 font-normal text-muted-foreground">{value}</span>}</p>
      <div className="flex flex-wrap gap-2">{opts.map((o) => (
        <button key={o} onClick={() => onChange(o)} className={`min-w-12 border px-4 py-2.5 text-sm transition-colors ${value === o ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-foreground"}`}>{o}</button>
      ))}</div>
    </div>
  );
}
