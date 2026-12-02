import { Link } from "@tanstack/react-router";
import { Minus, Plus, Trash2 } from "lucide-react";
import { useCart } from "@/lib/cart";
import { formatGs } from "@/lib/pricing";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { StoreImage } from "./StoreImage";

export function CartLines({ compact = false }: { compact?: boolean }) {
  const { items, setQty, remove } = useCart();
  return (
    <ul className="divide-y divide-border">
      {items.map((i) => (
        <li key={i.key} className="flex gap-3 py-4">
          <StoreImage src={i.image} alt={i.name} sizes={compact ? "80px" : "112px"} className={compact ? "h-24 w-20 object-cover" : "h-32 w-28 object-cover"} />
          <div className="flex flex-1 flex-col">
            <p className="text-sm font-medium">{i.name}</p>
            <p className="text-xs text-muted-foreground">SKU {i.sku}{i.size ? ` · Talle ${i.size}` : ""}{i.color ? ` · ${i.color}` : ""}</p>
            <p className="mt-1 text-sm">{formatGs(i.unit_price)}</p>
            <div className="mt-auto flex items-center justify-between pt-2">
              <div className="flex items-center border border-border">
                <button aria-label="Restar" className="p-2 disabled:opacity-40" disabled={i.qty <= 1} onClick={() => setQty(i.key, i.qty - 1)}><Minus className="size-3" /></button>
                <span className="w-8 text-center text-sm">{i.qty}</span>
                <button aria-label="Sumar" className="p-2 disabled:opacity-40" disabled={i.qty >= i.stock} onClick={() => setQty(i.key, i.qty + 1)}><Plus className="size-3" /></button>
              </div>
              <button aria-label="Quitar" onClick={() => remove(i.key)} className="text-muted-foreground hover:text-foreground"><Trash2 className="size-4" /></button>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function CartDrawer() {
  const { open, setOpen, items, subtotal } = useCart();
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent className="flex w-full flex-col bg-background p-0 sm:max-w-md">
        <SheetTitle className="border-b border-border p-5 font-display text-2xl">Tu carrito</SheetTitle>
        <div className="flex-1 overflow-y-auto px-5">
          {items.length === 0 ? <p className="py-16 text-center text-muted-foreground">Tu carrito está vacío.</p> : <CartLines compact />}
        </div>
        {items.length > 0 && (
          <div className="space-y-3 border-t border-border p-5">
            <div className="flex justify-between text-sm"><span>Subtotal</span><span className="font-semibold">{formatGs(subtotal)}</span></div>
            <Button asChild variant="hero" size="xl" className="w-full" onClick={() => setOpen(false)}><Link to="/checkout">Finalizar pedido</Link></Button>
            <Button asChild variant="ghost" className="w-full" onClick={() => setOpen(false)}><Link to="/carrito">Ver carrito</Link></Button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
