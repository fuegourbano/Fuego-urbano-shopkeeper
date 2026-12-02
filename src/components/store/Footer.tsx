import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Instagram } from "lucide-react";
import logo from "@/assets/logo-fuego-navidad.png.asset.json";
import { metaQuery } from "@/lib/store.functions";
import { useCategoryLinks } from "./Header";
import { StoreImage } from "./StoreImage";

export function Footer() {
  const categoryLinks = useCategoryLinks();
  const { data } = useQuery(metaQuery());
  const s = data?.settings;
  return (
    <footer className="mt-24 border-t border-border bg-card">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 md:grid-cols-4">
        <div>
          <StoreImage src={logo.url} alt="Fuego Urbano" sizes="80px" className="h-20 w-20 rounded-full" />
          <p className="mt-3 text-sm text-muted-foreground">Streetwear y moda urbana. Venta minorista y mayorista en Paraguay.</p>
        </div>
        <div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em]">Tienda</p>
          {categoryLinks.map((c) => <Link key={c.slug} to="/tienda" search={{ cat: c.slug }} className="block py-1 text-sm text-muted-foreground hover:text-foreground">{c.label}</Link>)}
        </div>
        <div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em]">Info</p>
          <Link to="/mayorista" className="block py-1 text-sm text-muted-foreground hover:text-foreground">Mayorista</Link>
          <Link to="/nosotros" className="block py-1 text-sm text-muted-foreground hover:text-foreground">Sobre la marca</Link>
          <Link to="/contacto" className="block py-1 text-sm text-muted-foreground hover:text-foreground">Contacto</Link>
        </div>
        <div className="space-y-2 text-sm text-muted-foreground">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-foreground">Visitanos</p>
          <p>Horario: {s?.hours || "09:00 a 19:00"}</p>
          {s?.address && <p>{s.address}</p>}
          <a href={s?.instagram || "https://www.instagram.com/fuegourbanopy_oficial/"} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 hover:text-foreground"><Instagram className="size-4" /> @fuegourbanopy_oficial</a>
          <p className="text-xs">Sector DTF: @impactotextilpy</p>
        </div>
      </div>
      <p className="border-t border-border py-5 text-center text-xs text-muted-foreground">© {new Date().getFullYear()} Fuego Urbano PY</p>
    </footer>
  );
}
