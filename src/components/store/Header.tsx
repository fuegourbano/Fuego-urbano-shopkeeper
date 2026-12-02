import { Link, useNavigate } from "@tanstack/react-router";
import { Menu, Search, ShoppingBag } from "lucide-react";
import { useState } from "react";
import logo from "@/assets/logo-fuego-navidad.png.asset.json";
import { useCart } from "@/lib/cart";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { useQuery } from "@tanstack/react-query";
import { metaQuery } from "@/lib/store.functions";
import { ProductSearch } from "./ProductSearch";
import { Button } from "@/components/ui/button";
import { StoreImage } from "./StoreImage";

const nav = [
  { label: "Tienda", search: {} },
  { label: "Hombre", search: { genero: "hombre" } },
  { label: "Mujer", search: { genero: "mujer" } },
  { label: "Ofertas", search: { oferta: true } },
] as const;

export function useCategoryLinks() {
  const { data } = useQuery(metaQuery());
  return data?.categories.map(c => ({ slug: c.slug, label: c.name })) ?? [];
}

export function Header() {
  const categoryLinks = useCategoryLinks();
  const { count, setOpen } = useCart();
  const [menu, setMenu] = useState(false);
  const [searching, setSearching] = useState(false);
  const navigate = useNavigate();
  const submit = (q: string) => {
    setSearching(false); setMenu(false);
    navigate({ to: "/tienda", search: { q: q.trim() || undefined } });
  };
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4">
        <button aria-label="Abrir menú" className="lg:hidden" onClick={() => setMenu(true)}><Menu className="size-6" /></button>
        <Link to="/" aria-label="Fuego Urbano inicio" className="flex items-center"><StoreImage src={logo.url} alt="Fuego Urbano" loading="eager" sizes="48px" className="h-12 w-12 rounded-full object-contain" /></Link>
        <nav className="hidden flex-1 items-center gap-7 lg:flex">
          {nav.map((n) => (
            <Link key={n.label} to="/tienda" search={n.search} className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground transition-colors hover:text-foreground">{n.label}</Link>
          ))}
          <Link to="/mayorista" className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground hover:text-foreground">Mayorista</Link>
          <Link to="/nosotros" className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground hover:text-foreground">Nosotros</Link>
          <Link to="/contacto" className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground hover:text-foreground">Contacto</Link>
        </nav>
        <div className="ml-auto flex items-center gap-4">
          <Button variant="ghost" size="icon" aria-label="Buscar" aria-expanded={searching} onClick={() => setSearching((s) => !s)}><Search className="size-5" /></Button>
          <button aria-label="Abrir carrito" className="relative" onClick={() => setOpen(true)}>
            <ShoppingBag className="size-5" />
            {count > 0 && <span className="absolute -right-2 -top-2 flex size-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">{count}</span>}
          </button>
        </div>
      </div>
      {searching && (
        <ProductSearch onClose={() => setSearching(false)} onSubmit={submit} />
      )}
      <Sheet open={menu} onOpenChange={setMenu}>
        <SheetContent side="left" className="w-[85vw] max-w-sm overflow-y-auto bg-background p-6">
          <SheetTitle className="sr-only">Menú</SheetTitle>
          <StoreImage src={logo.url} alt="Fuego Urbano" sizes="64px" className="mb-6 h-16 w-16 rounded-full" />
          <div className="space-y-1">
            {nav.map((n) => (
              <Link key={n.label} to="/tienda" search={n.search} onClick={() => setMenu(false)} className="block py-2 font-display text-2xl">{n.label}</Link>
            ))}
          </div>
          <p className="mt-6 text-xs uppercase tracking-[0.2em] text-muted-foreground">Categorías</p>
          <div className="mt-2 space-y-1">
            {categoryLinks.map((c) => (
              <Link key={c.slug} to="/tienda" search={{ cat: c.slug }} onClick={() => setMenu(false)} className="block py-1.5 text-base">{c.label}</Link>
            ))}
          </div>
          <div className="mt-6 space-y-1 border-t border-border pt-4">
            <Link to="/mayorista" onClick={() => setMenu(false)} className="block py-1.5">Ventas mayoristas</Link>
            <Link to="/nosotros" onClick={() => setMenu(false)} className="block py-1.5">Sobre la marca</Link>
            <Link to="/contacto" onClick={() => setMenu(false)} className="block py-1.5">Contacto</Link>
          </div>
        </SheetContent>
      </Sheet>
    </header>
  );
}
