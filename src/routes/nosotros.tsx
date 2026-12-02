import { createFileRoute, Link } from "@tanstack/react-router";
import interior from "@/assets/tienda-interior.jpg.asset.json";
import pared from "@/assets/tienda-pared.jpg.asset.json";
import logo from "@/assets/logo-fuego-navidad.png.asset.json";
import { Button } from "@/components/ui/button";
import { StoreImage } from "@/components/store/StoreImage";

export const Route = createFileRoute("/nosotros")({
  head: () => ({ meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
    { title: "Sobre la marca — Fuego Urbano PY" }, { name: "description", content: "Conocé la historia y el estilo de Fuego Urbano, streetwear paraguayo." },
    { property: "og:title", content: "Sobre la marca — Fuego Urbano PY" }, { property: "og:description", content: "Más que ropa, una actitud." },
  ] }),
  component: () => (
    <div className="mx-auto max-w-7xl px-4 py-12">
      <StoreImage src={logo.url} alt="Fuego Urbano" sizes="96px" className="h-24 w-24" />
      <h1 className="mt-6 max-w-4xl text-6xl leading-none md:text-8xl">Nacimos en la calle.</h1>
      <div className="mt-12 grid gap-6 md:grid-cols-2">
        <StoreImage src={interior.url} alt="Interior de la tienda" priority sizes="(min-width: 1280px) 600px, (min-width: 768px) 50vw, 100vw" className="aspect-[4/5] w-full object-cover" />
        <div className="flex flex-col justify-end gap-6">
          <StoreImage src={pared.url} alt="Pared de remeras" sizes="(min-width: 1280px) 600px, (min-width: 768px) 50vw, 100vw" className="aspect-square w-full object-cover" />
          <p className="text-lg text-muted-foreground">Fuego Urbano es moda urbana con identidad. Remeras oversized, jeans, conjuntos, calzados y accesorios para quienes viven el streetwear como forma de expresión. Vendemos al por menor y al por mayor, con atención de 09:00 a 19:00.</p>
          <Button asChild variant="hero" size="xl" className="w-fit"><Link to="/tienda">Ver colección</Link></Button>
        </div>
      </div>
    </div>
  ),
});
