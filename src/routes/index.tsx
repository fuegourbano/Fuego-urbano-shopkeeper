import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Instagram } from "lucide-react";
import logo from "@/assets/logo-fuego-navidad.png.asset.json";
import interior from "@/assets/tienda-interior.jpg.asset.json";
import pared from "@/assets/tienda-pared.jpg.asset.json";
import { Button } from "@/components/ui/button";
import { ProductCard } from "@/components/store/ProductCard";
import { useCategoryLinks } from "@/components/store/Header";
import { metaQuery, productsQuery } from "@/lib/store.functions";
import type { Product } from "@/lib/types";
import { StoreImage } from "@/components/store/StoreImage";
import { Reveal, GoldRule, xmasImage, categoryCover } from "@/components/store/Christmas";

const qNew = { nuevo: true, limit: 8 };
const qFeat = { destacado: true, limit: 8 };
const qSale = { oferta: true, limit: 4 };
const qMen = { genero: "hombre" as const, limit: 4 };
const qWomen = { genero: "mujer" as const, limit: 4 };

export const Route = createFileRoute("/")({
  head: () => ({
    links: [{ rel: "preload", as: "image", href: xmasImage("hero").src, imageSrcSet: xmasImage("hero").srcSet, imageSizes: "100vw", fetchPriority: "high" }],
    meta: [{ property: "og:type", content: "website" }, ...(interior.url.startsWith("https://") ? [{ property: "og:image", content: interior.url }, { name: "twitter:image", content: interior.url }] : []), { name: "twitter:card", content: "summary_large_image" },
      { title: "Navidad 2026 | Fuego Urbano PY — Streetwear" },
      { name: "description", content: "Tienda oficial Fuego Urbano PY: remeras, jeans, conjuntos, calzados y accesorios streetwear. Minorista y mayorista." },
      { property: "og:title", content: "Navidad 2026 | Fuego Urbano PY" },
      { property: "og:description", content: "Streetwear premium en Paraguay. Comprá online y finalizá por WhatsApp." },
    ],
  }),
  loader: ({ context }) => {
    return Promise.all([context.queryClient.ensureQueryData(metaQuery()), ...[qNew, qFeat, qSale, qMen, qWomen].map((q) => context.queryClient.ensureQueryData(productsQuery(q)))]);
  },
  component: Home,
});

function Rail({ title, products, link }: { title: string; products: Product[]; link: React.ReactNode }) {
  if (!products.length) return null;
  return (
    <section className="mx-auto max-w-7xl px-4 pt-20">
      <div className="mb-6 flex items-end justify-between gap-4">
        <h2 className="text-4xl md:text-5xl">{title}</h2>
        {link}
      </div>
      <div className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-4 md:overflow-visible md:px-0">
        {products.map((p) => <div key={p.id} className="w-[62vw] shrink-0 snap-start md:w-auto"><ProductCard p={p} sizes="(min-width: 1280px) 300px, (min-width: 768px) 25vw, 62vw" /></div>)}
      </div>
    </section>
  );
}

const more = (search: Record<string, unknown>) => (
  <Link to="/tienda" search={search} className="shrink-0 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground hover:text-foreground">Ver todo →</Link>
);

function Home() {
  const categoryLinks = useCategoryLinks();
  const nuevos = useSuspenseQuery(productsQuery(qNew)).data.products;
  const dest = useSuspenseQuery(productsQuery(qFeat)).data.products;
  const ofertas = useSuspenseQuery(productsQuery(qSale)).data.products;
  const hombre = useSuspenseQuery(productsQuery(qMen)).data.products;
  const mujer = useSuspenseQuery(productsQuery(qWomen)).data.products;
  return (
    <>
      <section className="grain relative -mt-16 flex min-h-[calc(100svh-72px)] items-end overflow-hidden">
        <img {...xmasImage("hero")} sizes="100vw" alt="Tienda Fuego Urbano decorada para Navidad" fetchPriority="high" decoding="async" className="animate-slow-zoom absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-background/40" />
        <div className="bg-fade absolute inset-0" />
        <div className="relative mx-auto w-full max-w-7xl px-4 pb-10 pt-28">
          <StoreImage src={logo.url} alt="Fuego Urbano" sizes="(min-width: 768px) 96px, 80px" className="animate-rise mb-6 h-20 w-20 rounded-full md:h-24 md:w-24" />
          <div className="animate-rise" style={{ animationDelay: "60ms" }}><GoldRule label="Christmas Experience 2026" /></div>
          <h1 className="animate-rise mt-4 max-w-4xl text-5xl leading-[0.92] md:text-8xl" style={{ animationDelay: "120ms" }}>El estilo también se viste de Navidad</h1>
          <p className="animate-rise mt-5 max-w-md text-base text-muted-foreground" style={{ animationDelay: "240ms" }}>Descubrí nuestra colección especial y encontrá el look perfecto para estas fiestas.</p>
          <div className="animate-rise mt-8 flex flex-wrap gap-3" style={{ animationDelay: "360ms" }}>
            <Button asChild variant="gold" size="xl"><Link to="/tienda">Explorar colección</Link></Button>
            <Button asChild variant="heroOutline" size="xl"><Link to="/tienda" search={{ oferta: true }}>Ver ofertas</Link></Button>
          </div>
        </div>
      </section>

      <div className="overflow-hidden border-y border-border bg-wine py-3">
        <div className="animate-marquee flex w-max gap-12 font-display text-lg text-snow/80">
          {Array.from({ length: 2 }).flatMap((_, k) => ["Especial de Navidad", "Streetwear", "Regalos para esta Navidad", "Minorista y mayorista", "Envíos a todo el país", "Retiro en tienda", "Moda urbana"].map((t) => <span key={`${k}-${t}`}>{t}</span>))}
        </div>
      </div>

      <section className="relative overflow-hidden pt-24">
        <div className="relative mx-auto max-w-7xl px-4">
          <Reveal>
            <GoldRule label="Edición especial" />
            <div className="mt-3 mb-8 flex items-end justify-between gap-4">
              <h2 className="text-4xl md:text-6xl">Christmas Collection 2026</h2>
              {more({ destacado: true })}
            </div>
          </Reveal>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {(dest.length ? dest : nuevos).slice(0, 8).map((p) => (
              <Reveal key={p.id} className="h-full"><ProductCard p={p} /></Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-4 px-4 pt-20 md:grid-cols-2">
        {[
          { img: "regalos" as const, k: "Regalos para esta Navidad", t: "Regalá estilo", search: {} },
          { img: "santa" as const, k: "Especial de Navidad", t: "Looks para las fiestas", search: { nuevo: true } },
        ].map((b) => (
          <Reveal key={b.k}>
            <Link to="/tienda" search={b.search} className="cat-card relative block aspect-[4/3] overflow-hidden rounded-sm">
              <img {...xmasImage(b.img)} sizes="(min-width: 768px) 50vw, 100vw" alt={b.k} loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-1000 cat-img" />
              <div className="bg-fade absolute inset-0" />
              <div className="absolute bottom-6 left-6 right-6"><GoldRule label={b.k} /><span className="mt-2 block font-display text-4xl md:text-5xl">{b.t} →</span></div>
            </Link>
          </Reveal>
        ))}
      </section>

      <Rail title="Últimas novedades" products={nuevos} link={more({ nuevo: true })} />

      <section className="mx-auto max-w-7xl px-4 pt-20">
        <GoldRule label="Comprá por estilo" /><h2 className="mb-6 mt-2 text-4xl md:text-5xl">Categorías</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {categoryLinks.map((c) => (
            <Link key={c.slug} to="/tienda" search={{ cat: c.slug }} className="cat-card relative flex aspect-[3/2] items-end overflow-hidden rounded-sm bg-card p-4 md:p-5">
              <img src={categoryCover(c.slug)} alt="" loading="lazy" decoding="async" width={768} height={512} className="cat-img absolute inset-0 h-full w-full object-cover" />
              <div className="bg-fade absolute inset-0" />
              <span className="relative flex w-full items-center justify-between gap-2 font-display text-xl md:text-3xl"><span className="min-w-0">{c.label}</span><span className="cat-arrow shrink-0 text-base">→</span></span>
            </Link>
          ))}
        </div>
      </section>

      <Rail title="Destacados" products={dest} link={more({ destacado: true })} />

      {ofertas.length > 0 && (
        <section className="mx-auto mt-20 max-w-7xl px-4">
          <div className="py-6 md:py-10">
            <GoldRule label="Especial de Navidad" /><div className="mb-6 mt-2 flex items-end justify-between"><h2 className="text-5xl md:text-6xl">Ofertas especiales</h2>{more({ oferta: true })}</div>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">{ofertas.map((p) => <ProductCard key={p.id} p={p} />)}</div>
          </div>
        </section>
      )}

      <section className="mx-auto grid max-w-7xl gap-4 px-4 pt-20 md:grid-cols-2">
        <Link to="/tienda" search={{ genero: "hombre" }} className="group relative block aspect-[4/5] overflow-hidden md:aspect-[4/3]">
          <StoreImage src={pared.url} alt="Remeras en la pared de la tienda" sizes="(min-width: 1280px) 600px, 50vw" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
          <div className="bg-fade absolute inset-0" /><span className="absolute bottom-6 left-6 font-display text-5xl">Hombre →</span>
        </Link>
        <Link to="/tienda" search={{ genero: "mujer" }} className="group relative block aspect-[4/5] overflow-hidden md:aspect-[4/3]">
          <StoreImage src={mujer[0]?.images[0] ?? interior.url} alt="Moda femenina" sizes="(min-width: 1280px) 600px, 50vw" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
          <div className="bg-fade absolute inset-0" /><span className="absolute bottom-6 left-6 font-display text-5xl">Mujer →</span>
        </Link>
      </section>

      <Rail title="Moda masculina" products={hombre} link={more({ genero: "hombre" })} />
      <Rail title="Moda femenina" products={mujer} link={more({ genero: "mujer" })} />

      <section className="mx-auto mt-24 grid max-w-7xl items-center gap-10 px-4 md:grid-cols-2">
        <StoreImage src={pared.url} alt="Tienda Fuego Urbano" sizes="(min-width: 1280px) 600px, (min-width: 768px) 50vw, 100vw" className="aspect-[4/5] w-full object-cover" />
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-muted-foreground">Nuestra tienda</p>
          <h2 className="mt-3 text-5xl md:text-6xl">Más que ropa. Una actitud.</h2>
          <p className="mt-5 text-muted-foreground">Fuego Urbano nace de la cultura de la calle. Seleccionamos prendas con carácter para quienes no siguen tendencias: las crean. Visitanos en nuestro local o comprá online.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild variant="hero" size="xl"><Link to="/nosotros">Conocenos</Link></Button>
            <Button asChild variant="heroOutline" size="xl"><a href="https://www.instagram.com/fuegourbanopy_oficial/" target="_blank" rel="noreferrer"><Instagram /> Instagram</a></Button>
          </div>
        </div>
      </section>

      <section className="mx-auto mt-24 max-w-7xl px-4">
        <div className="grid gap-px border border-border bg-border md:grid-cols-2">
          <div className="bg-background p-8 md:p-12"><h3 className="text-3xl">Minorista</h3><p className="mt-3 text-muted-foreground">Elegí tus prendas, armá tu carrito y finalizá el pedido por WhatsApp.</p><Button asChild variant="link" className="mt-4 px-0"><Link to="/tienda">Ir a la tienda →</Link></Button></div>
          <div className="bg-background p-8 md:p-12"><h3 className="text-3xl">Mayorista</h3><p className="mt-3 text-muted-foreground">¿Tenés un comercio? Consultá condiciones y precios mayoristas directamente con nosotros.</p><Button asChild variant="link" className="mt-4 px-0"><Link to="/mayorista">Consultar →</Link></Button></div>
        </div>
      </section>
    </>
  );
}
