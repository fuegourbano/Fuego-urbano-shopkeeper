import { Link, useNavigate } from "@tanstack/react-router";
import { Check, ChevronRight, Heart, ShoppingBag } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import type { Product } from "@/lib/types";
import { effectivePrice, formatGs } from "@/lib/pricing";
import { useCart } from "@/lib/cart";
import { StoreImage } from "./StoreImage";

const FAV_KEY = "fuego-favs-v1";
const readFavs = (): string[] => { try { return JSON.parse(localStorage.getItem(FAV_KEY) ?? "[]"); } catch { return []; } };

function useFavorite(id: string) {
  const [fav, setFav] = useState(false);
  useEffect(() => { setFav(readFavs().includes(id)); }, [id]);
  const toggle = () => {
    const list = readFavs();
    const next = list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
    localStorage.setItem(FAV_KEY, JSON.stringify(next));
    setFav(next.includes(id));
  };
  return [fav, toggle] as const;
}

export function ProductCard({ p, priority = false, sizes = "(min-width: 1280px) 300px, (min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw" }: { p: Product; priority?: boolean; sizes?: string }) {
  const price = effectivePrice(p);
  const onSale = price < p.price;
  const out = p.stock <= 0;
  const off = onSale ? Math.round((1 - price / p.price) * 100) : 0;
  const { add, setOpen } = useCart();
  const navigate = useNavigate();
  const [fav, toggleFav] = useFavorite(p.id);
  const [added, setAdded] = useState(false);
  // A product with a real choice of size or color must be chosen on its page.
  const needsChoice = p.sizes.length > 1 || p.colors.length > 1;
  const quickSizes = p.sizes.length > 1 && p.colors.length <= 1;
  const [picking, setPicking] = useState(false);

  const addSize = (size: string | null) => {
    add({ product_id: p.id, slug: p.slug, name: p.name, sku: p.sku, image: p.images[0] ?? "", size, color: p.colors[0] ?? null, qty: 1, unit_price: price, stock: p.stock });
    setPicking(false);
    setAdded(true);
    setTimeout(() => setAdded(false), 1600);
    toast.success("Agregado al carrito", { action: { label: "Ver", onClick: () => setOpen(true) } });
  };
  const onBuy = () => {
    if (out) return;
    if (quickSizes) return setPicking((v) => !v);
    if (needsChoice) return void navigate({ to: "/producto/$slug", params: { slug: p.slug } });
    addSize(p.sizes[0] ?? null);
  };

  return (
    <article className="product-card group relative flex h-full flex-col">
      <Link to="/producto/$slug" params={{ slug: p.slug }} className="product-link flex flex-1 flex-col focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring">
        <div className="relative aspect-[4/5] overflow-hidden rounded-sm bg-muted">
          {p.images[0] ? (
            <StoreImage src={p.images[0]} alt={p.name} priority={priority} sizes={sizes} className="product-img h-full w-full object-cover" />
          ) : <div className="flex h-full items-center justify-center text-muted-foreground">Sin foto</div>}
          <div className="absolute left-2.5 top-2.5 flex flex-col items-start gap-1">
            {p.is_new && <span className="bg-background px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-foreground">Nuevo</span>}
            {onSale && <span className="bg-wine px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-snow">-{off}%</span>}
            {out && <span className="bg-secondary px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.18em]">Agotado</span>}
          </div>
          {p.is_demo && <span className="absolute bottom-2 right-2 rounded-full bg-background/80 px-2 py-0.5 text-[9px] uppercase tracking-widest text-muted-foreground">Demostrativo</span>}
        </div>
        <div className="flex flex-1 flex-col gap-1 pt-3">
          <p className="line-clamp-2 text-sm font-medium leading-tight">{p.name}</p>
          <p className="flex flex-wrap items-baseline gap-x-2">
            {onSale && <span className="text-xs text-muted-foreground line-through">{formatGs(p.price)}</span>}
            <span className="text-sm font-semibold">{formatGs(price)}</span>
          </p>
        </div>
      </Link>
      <button type="button" onClick={toggleFav} aria-pressed={fav} aria-label={fav ? `Quitar ${p.name} de favoritos` : `Agregar ${p.name} a favoritos`} className="fav-btn absolute right-2 top-2 flex size-9 items-center justify-center">
        <Heart className={`size-4 transition-colors ${fav ? "fill-snow text-snow" : "text-snow/90"}`} />
      </button>
      <div className="pt-3">
        {picking && (
          <div role="group" aria-label={`Talles de ${p.name}`} className="animate-rise mb-2 flex flex-wrap gap-1.5">
            {p.sizes.map((t) => <button key={t} type="button" onClick={() => addSize(t)} className="pill min-w-9 rounded-full border border-border px-2.5 py-1 text-xs">{t}</button>)}
          </div>
        )}
        <button type="button" onClick={onBuy} disabled={out} aria-label={out ? `${p.name} agotado` : quickSizes ? `Agregar ${p.name}: elegir talle` : needsChoice ? `Ver opciones de ${p.name}` : `Agregar ${p.name} al carrito`} aria-expanded={quickSizes ? picking : undefined}
          className={`buy-btn flex h-10 w-full items-center justify-center gap-2 rounded-full border text-[11px] font-semibold uppercase tracking-[0.15em] disabled:opacity-50 ${added ? "buy-done border-foreground" : "border-border text-foreground"}`}>
          {added ? <><Check className="size-4" /> Agregado</> : out ? "Agotado" : <><ShoppingBag className="size-4 shrink-0" /><span className="truncate">{picking ? "Elegí tu talle" : quickSizes ? "Agregar" : needsChoice ? "Opciones" : "Agregar"}</span><ChevronRight className="buy-arrow size-4 shrink-0" /></>}
        </button>
      </div>
    </article>
  );
}
