import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { LoaderCircle, Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { productsQuery } from "@/lib/store.functions";
import { effectivePrice, formatGs } from "@/lib/pricing";
import { StoreImage } from "./StoreImage";

export function ProductSearch({ onClose, onSubmit }: { onClose: () => void; onSubmit: (query: string) => void }) {
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const container = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(query.trim()), 180);
    return () => clearTimeout(timer);
  }, [query]);
  useEffect(() => {
    const closeOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !container.current?.contains(event.target)) onClose();
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [onClose]);
  const result = useQuery({ ...productsQuery({ q: debounced, limit: 8 }), enabled: Boolean(debounced), staleTime: 15_000 });
  const pending = query.trim() !== debounced || result.isPending;
  return (
    <div ref={container} className="border-t border-border/60 bg-background px-4 py-3" onKeyDown={event => { if (event.key === "Escape") onClose(); }}>
      <div className="relative mx-auto max-w-3xl">
        <form onSubmit={event => { event.preventDefault(); onSubmit(query.trim()); }} className="flex items-center gap-3">
          <Search className="size-4 shrink-0 text-muted-foreground" />
          <input ref={input} autoFocus type="search" maxLength={80} autoComplete="off" aria-label="Buscar productos" aria-controls="product-search-results" aria-expanded={Boolean(query.trim())} value={query} onChange={event => setQuery(event.target.value)} onKeyDown={event => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              container.current?.querySelector<HTMLAnchorElement>("#product-search-results a")?.focus();
            }
          }} placeholder="Buscar productos…" className="min-w-0 flex-1 bg-transparent py-2 text-base outline-none" />
          <Button type="submit" variant="ghost" size="icon" aria-label="Ver todos los resultados"><Search /></Button>
          <Button type="button" variant="ghost" size="icon" aria-label="Cerrar búsqueda" onClick={onClose}><X /></Button>
        </form>
        {query.trim() && (
          <div id="product-search-results" aria-label="Resultados de búsqueda" aria-busy={pending} className="absolute left-0 right-0 top-full max-h-[min(60dvh,32rem)] overflow-y-auto border border-border bg-background shadow-md" onKeyDown={event => {
            if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
            event.preventDefault();
            const links = Array.from(event.currentTarget.querySelectorAll<HTMLAnchorElement>("a"));
            const index = links.findIndex(link => link === document.activeElement);
            if (event.key === "ArrowUp" && index === 0) input.current?.focus();
            else links[index + (event.key === "ArrowDown" ? 1 : -1)]?.focus();
          }}>
            {pending ? <p role="status" className="flex items-center gap-2 p-4 text-sm text-muted-foreground"><LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" />Buscando…</p>
              : result.isError ? <p role="status" className="p-4 text-sm text-muted-foreground">No pudimos completar la búsqueda. Intentá nuevamente.</p>
              : result.data?.products.length ? <>
                <ul className="divide-y divide-border">
                  {result.data.products.map(product => (
                    <li key={product.id}>
                      <Link to="/producto/$slug" params={{ slug: product.slug }} onClick={onClose} className="flex items-center gap-3 p-3 transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:outline-none">
                        {product.images[0] ? <StoreImage src={product.images[0]} alt={product.name} sizes="48px" className="h-16 w-12 shrink-0 object-cover" /> : <span className="flex h-16 w-12 shrink-0 items-center justify-center bg-muted text-[10px] text-muted-foreground">Sin foto</span>}
                        <span className="min-w-0 flex-1"><span className="block break-words text-sm font-medium">{product.name}</span><span className="mt-1 block text-sm text-muted-foreground">{formatGs(effectivePrice(product))}</span></span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <Button variant="ghost" className="h-11 w-full rounded-none border-t border-border" onClick={() => onSubmit(query.trim())}>Ver todos los resultados ({result.data.total})</Button>
              </> : <p role="status" className="p-4 text-sm text-muted-foreground">No encontramos productos</p>}
          </div>
        )}
      </div>
    </div>
  );
}