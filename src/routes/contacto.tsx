import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Clock, Instagram, MapPin, MessageCircle, Truck } from "lucide-react";
import { metaQuery } from "@/lib/store.functions";
import { formatGs, whatsappUrl } from "@/lib/pricing";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/contacto")({
  head: () => ({ meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
    { title: "Contacto — Fuego Urbano PY" }, { name: "description", content: "Horarios, dirección, WhatsApp e Instagram de Fuego Urbano." },
    { property: "og:title", content: "Contacto — Fuego Urbano PY" }, { property: "og:description", content: "Contactá a Fuego Urbano." },
  ] }),
  component: Contact,
});

function Contact() {
  const m = useQuery(metaQuery()).data;
  const s = m?.settings;
  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <h1 className="text-6xl md:text-8xl">Contacto</h1>
      <div className="mt-10 grid gap-px border border-border bg-border md:grid-cols-2">
        <Box icon={<Clock />} t="Horario">{s?.hours || "09:00 a 19:00"}</Box>
        <Box icon={<MapPin />} t="Dirección">{s?.address || "Consultá la dirección por WhatsApp o Instagram."}</Box>
        <Box icon={<MessageCircle />} t="WhatsApp">{s?.whatsapp ? <Button asChild variant="whatsapp" className="mt-2"><a href={whatsappUrl(s.whatsapp, "¡Hola Fuego Urbano!")} target="_blank" rel="noreferrer">Escribinos</a></Button> : "Próximamente"}</Box>
        <Box icon={<Instagram />} t="Instagram"><a className="underline" href={s?.instagram || "https://www.instagram.com/fuegourbanopy_oficial/"} target="_blank" rel="noreferrer">@fuegourbanopy_oficial</a></Box>
        <Box icon={<Truck />} t="Entregas y retiro">
          {s?.delivery_info && <p>{s.delivery_info}</p>}{s?.pickup_info && <p className="mt-1">{s.pickup_info}</p>}
          <ul className="mt-2 space-y-1">{m?.shipping.map((x) => <li key={x.id}>{x.name}: {x.price == null ? "a confirmar" : x.price === 0 ? "sin costo" : formatGs(x.price)}</li>)}</ul>
        </Box>
      </div>
    </div>
  );
}
const Box = ({ icon, t, children }: { icon: React.ReactNode; t: string; children: React.ReactNode }) => (
  <div className="bg-background p-8"><div className="mb-3 flex items-center gap-2 [&_svg]:size-5">{icon}<h2 className="text-2xl">{t}</h2></div><div className="text-muted-foreground">{children}</div></div>
);
