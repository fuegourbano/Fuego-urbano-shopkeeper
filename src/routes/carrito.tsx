import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useCart } from "@/lib/cart";
import { formatGs } from "@/lib/pricing";
import { Button } from "@/components/ui/button";
import { CartLines } from "@/components/store/CartDrawer";
import { ProductCard } from "@/components/store/ProductCard";
import { productsQuery } from "@/lib/store.functions";

export const Route = createFileRoute("/carrito")({
  head: () => ({ meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
    { title: "Carrito — Fuego Urbano PY" }, { name: "description", content: "Revisá los productos de tu carrito." },
    { property: "og:title", content: "Carrito — Fuego Urbano PY" }, { property: "og:description", content: "Tu carrito de compras." },
  ] }),
  component: CartPage,
});

function CartPage() {
  const { items, subtotal } = useCart();
  const recs = useQuery(productsQuery({ destacado: true, limit: 4 })).data?.products.filter((p) => !items.some((i) => i.product_id === p.id)) ?? [];
  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="text-5xl md:text-7xl">Carrito</h1>
      {items.length === 0 ? (
        <div className="py-20 text-center"><p className="text-muted-foreground">Tu carrito está vacío.</p><Button asChild variant="hero" size="xl" className="mt-6"><Link to="/tienda">Ir a la tienda</Link></Button></div>
      ) : (
        <div className="mt-8 grid gap-10 md:grid-cols-[1fr_360px]">
          <CartLines />
          <aside className="h-fit space-y-3 border border-border bg-card p-6">
            <div className="flex justify-between"><span>Subtotal</span><span className="font-semibold">{formatGs(subtotal)}</span></div>
            <p className="text-xs text-muted-foreground">Cupones y envío se calculan en el siguiente paso.</p>
            <Button asChild variant="hero" size="xl" className="w-full"><Link to="/checkout">Continuar</Link></Button>
          </aside>
        </div>
      )}
      {recs.length > 0 && <section className="mt-20"><h2 className="mb-6 text-4xl">Completá tu look</h2><div className="grid grid-cols-2 gap-4 md:grid-cols-4">{recs.slice(0, 4).map((p) => <ProductCard key={p.id} p={p} />)}</div></section>}
    </div>
  );
}
