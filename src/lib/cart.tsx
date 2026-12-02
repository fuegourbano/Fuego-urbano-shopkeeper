import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type CartItem = {
  key: string; product_id: string; slug: string; name: string; sku: string; image?: string;
  size: string | null; color: string | null; qty: number; unit_price: number; stock: number;
};

type Ctx = {
  items: CartItem[]; count: number; subtotal: number; open: boolean; setOpen: (v: boolean) => void;
  add: (i: Omit<CartItem, "key">) => void; setQty: (key: string, qty: number) => void; remove: (key: string) => void; clear: () => void;
};
const CartCtx = createContext<Ctx | null>(null);
const KEY = "fuego-cart-v1";

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    try { const raw = localStorage.getItem(KEY); if (raw) setItems(JSON.parse(raw)); } catch { /* ignore */ }
    setLoaded(true);
  }, []);
  useEffect(() => { if (loaded) localStorage.setItem(KEY, JSON.stringify(items)); }, [items, loaded]);

  const value = useMemo<Ctx>(() => ({
    items, open, setOpen,
    count: items.reduce((s, i) => s + i.qty, 0),
    subtotal: items.reduce((s, i) => s + i.qty * i.unit_price, 0),
    add: (i) => setItems((prev) => {
      const key = `${i.product_id}|${i.size ?? ""}|${i.color ?? ""}`;
      const ex = prev.find((p) => p.key === key);
      if (ex) return prev.map((p) => p.key === key ? { ...p, qty: Math.min(p.qty + i.qty, i.stock) } : p);
      return [...prev, { ...i, key, qty: Math.min(i.qty, i.stock) }];
    }),
    setQty: (key, qty) => setItems((prev) => prev.map((p) => p.key === key ? { ...p, qty: Math.max(1, Math.min(qty, p.stock)) } : p)),
    remove: (key) => setItems((prev) => prev.filter((p) => p.key !== key)),
    clear: () => setItems([]),
  }), [items, open]);
  return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>;
}

export function useCart() {
  const c = useContext(CartCtx);
  if (!c) throw new Error("useCart outside provider");
  return c;
}
