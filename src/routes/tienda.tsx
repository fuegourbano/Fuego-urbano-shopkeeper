import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery, keepPreviousData } from "@tanstack/react-query";
import { z } from "zod";
import { LayoutGrid, SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { ProductCard } from "@/components/store/ProductCard";
import { useCategoryLinks } from "@/components/store/Header";
import { facetsQuery, metaQuery, productsQuery, type ProductFilters } from "@/lib/store.functions";
import { Button } from "@/components/ui/button";

const searchSchema = z.object({
  q: z.string().optional(), cat: z.string().optional(), genero: z.enum(["hombre", "mujer"]).optional(),
  talle: z.string().optional(), color: z.string().optional(), min: z.coerce.number().optional(), max: z.coerce.number().optional(),
  stock: z.coerce.boolean().optional(), oferta: z.coerce.boolean().optional(), nuevo: z.coerce.boolean().optional(),
  destacado: z.coerce.boolean().optional(), page: z.coerce.number().optional(),
});
type S = z.infer<typeof searchSchema>;
const PER = 12;
const toFilters = (s: S): ProductFilters => ({ ...s, limit: PER, page: s.page ?? 1 });

export const Route = createFileRoute("/tienda")({
  validateSearch: (s) => searchSchema.parse(s),
  head: () => ({ meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
    { title: "Tienda — Fuego Urbano PY" },
    { name: "description", content: "Catálogo completo de streetwear: remeras, jeans, bermudas, conjuntos, calzados y accesorios." },
    { property: "og:title", content: "Tienda — Fuego Urbano PY" },
    { property: "og:description", content: "Explorá todo el catálogo de Fuego Urbano." },
  ] }),
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) => Promise.all([context.queryClient.ensureQueryData(metaQuery()), context.queryClient.ensureQueryData(productsQuery(toFilters(deps))), context.queryClient.ensureQueryData(facetsQuery())]),
  component: Shop,
});

function title(s: S, categoryLinks: { slug: string; label: string }[]) {
  if (s.q) return `“${s.q}”`;
  if (s.cat) return categoryLinks.find((c) => c.slug === s.cat)?.label ?? "Tienda";
  if (s.oferta) return "Ofertas";
  if (s.nuevo) return "Nuevos ingresos";
  if (s.destacado) return "Destacados";
  if (s.genero) return s.genero === "hombre" ? "Hombre" : "Mujer";
  return "Tienda";
}

function Shop() {
  const categoryLinks = useCategoryLinks();
  const s = Route.useSearch();
  const navigate = useNavigate({ from: "/tienda" });
  const { data } = useQuery({ ...productsQuery(toFilters(s)), placeholderData: keepPreviousData });
  const facets = useSuspenseQuery(facetsQuery()).data;
  const [show, setShow] = useState(false);
  const set = (patch: Partial<S>) => navigate({ search: (prev) => ({ ...prev, ...patch, page: undefined }) });
  const page = s.page ?? 1;
  const pages = Math.max(1, Math.ceil((data?.total ?? 0) / PER));
  const chip = (active: boolean) => `pill rounded-full border px-4 py-1.5 text-xs uppercase tracking-wider ${active ? "pill-active" : "border-border text-muted-foreground"}`;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <div className="flex items-end justify-between gap-4">
        <div><h1 className="text-5xl md:text-7xl">{title(s, categoryLinks)}</h1><p className="mt-2 text-sm text-muted-foreground">{data?.total ?? 0} productos</p></div>
        <Button variant="outline" className="rounded-full" onClick={() => setShow((v) => !v)}><SlidersHorizontal /> Filtros</Button>
      </div>
      <div className="-mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-2" role="group" aria-label="Categorías">
        <button className={chip(!s.cat)} aria-pressed={!s.cat} onClick={() => set({ cat: undefined })}><span className="flex items-center gap-2 whitespace-nowrap"><LayoutGrid className="size-3.5" />Todas</span></button>
        {categoryLinks.map((c) => <button key={c.slug} className={chip(s.cat === c.slug)} aria-pressed={s.cat === c.slug} onClick={() => set({ cat: c.slug })}><span className="whitespace-nowrap">{c.label}</span></button>)}
      </div>
      {show && (
        <div className="mt-6 space-y-5 rounded-sm border border-border bg-card p-5">
          <Group label="Público">
            <button className={chip(!s.genero)} onClick={() => set({ genero: undefined })}>Todos</button>
            <button className={chip(s.genero === "hombre")} onClick={() => set({ genero: "hombre" })}>Hombre</button>
            <button className={chip(s.genero === "mujer")} onClick={() => set({ genero: "mujer" })}>Mujer</button>
          </Group>
          {facets.sizes.length > 0 && <Group label="Talle">
            <button className={chip(!s.talle)} onClick={() => set({ talle: undefined })}>Todos</button>
            {facets.sizes.map((t) => <button key={t} className={chip(s.talle === t)} onClick={() => set({ talle: t })}>{t}</button>)}
          </Group>}
          {facets.colors.length > 0 && <Group label="Color">
            <button className={chip(!s.color)} onClick={() => set({ color: undefined })}>Todos</button>
            {facets.colors.map((t) => <button key={t} className={chip(s.color === t)} onClick={() => set({ color: t })}>{t}</button>)}
          </Group>}
          <Group label="Precio (₲)">
            <input type="number" inputMode="numeric" placeholder="Mín." defaultValue={s.min} onBlur={(e) => set({ min: e.target.value ? Number(e.target.value) : undefined })} className="w-32 border border-input bg-background px-3 py-2 text-sm" />
            <input type="number" inputMode="numeric" placeholder="Máx." defaultValue={s.max} onBlur={(e) => set({ max: e.target.value ? Number(e.target.value) : undefined })} className="w-32 border border-input bg-background px-3 py-2 text-sm" />
          </Group>
          <Group label="Otros">
            <button className={chip(!!s.stock)} onClick={() => set({ stock: s.stock ? undefined : true })}>Con stock</button>
            <button className={chip(!!s.oferta)} onClick={() => set({ oferta: s.oferta ? undefined : true })}>En oferta</button>
            <button className={chip(!!s.nuevo)} onClick={() => set({ nuevo: s.nuevo ? undefined : true })}>Nuevos</button>
          </Group>
          <Link to="/tienda" className="text-xs uppercase tracking-wider text-muted-foreground underline">Limpiar filtros</Link>
        </div>
      )}
      <div className="mt-8 grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-3 md:gap-x-5 lg:grid-cols-4">
        {data?.products.map((p, i) => <ProductCard key={p.id} p={p} priority={i === 0} />)}
      </div>
      {data && data.products.length === 0 && <p className="py-20 text-center text-muted-foreground">{s.q ? "No encontramos productos" : "No encontramos productos con esos filtros."}</p>}
      {pages > 1 && (
        <div className="mt-12 flex items-center justify-center gap-2">
          {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
            <Link key={n} to="/tienda" search={(prev) => ({ ...prev, page: n })} className={`pill flex size-10 items-center justify-center rounded-full border ${n === page ? "pill-active" : "border-border"}`}>{n}</Link>
          ))}
        </div>
      )}
    </div>
  );
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">{label}</p><div className="flex flex-wrap gap-2">{children}</div></div>;
}
