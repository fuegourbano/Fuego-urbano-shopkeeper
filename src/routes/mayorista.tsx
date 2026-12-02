import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import pared from "@/assets/tienda-pared.jpg.asset.json";
import { metaQuery } from "@/lib/store.functions";
import { whatsappUrl } from "@/lib/pricing";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StoreImage } from "@/components/store/StoreImage";

export const Route = createFileRoute("/mayorista")({
  head: () => ({ meta: [{ property: "og:type", content: "website" }, ...(pared.url.startsWith("https://") ? [{ property: "og:image", content: pared.url }, { name: "twitter:image", content: pared.url }] : []), { name: "twitter:card", content: "summary_large_image" },
    { title: "Ventas mayoristas — Fuego Urbano PY" }, { name: "description", content: "Comprá al por mayor para tu comercio. Consultá condiciones con Fuego Urbano." },
    { property: "og:title", content: "Ventas mayoristas — Fuego Urbano PY" }, { property: "og:description", content: "Streetwear al por mayor en Paraguay." },
  ] }),
  component: Wholesale,
});

function Wholesale() {
  const meta = useQuery(metaQuery()).data;
  const [f, setF] = useState({ name: "", phone: "", city: "", business_type: "", products: "", quantity: "" });
  const [sent, setSent] = useState(false);
  const up = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.from("wholesale_leads").insert(f);
    if (error) return void toast.error("No pudimos enviar tu consulta.");
    setSent(true); toast.success("¡Consulta enviada!");
  };
  const wa = meta?.settings?.whatsapp ? whatsappUrl(meta.settings.whatsapp, `Hola, soy ${f.name || "…"} de ${f.city || "…"}. Me interesa comprar al por mayor${f.products ? `: ${f.products}` : ""}.`) : null;
  return (
    <>
      <section className="relative flex h-[50vh] items-end overflow-hidden">
        <StoreImage src={pared.url} alt="Prendas Fuego Urbano" priority className="absolute inset-0 h-full w-full object-cover" />
        <div className="bg-fade absolute inset-0" />
        <div className="relative mx-auto w-full max-w-7xl px-4 pb-10"><h1 className="text-6xl md:text-8xl">Mayorista</h1></div>
      </section>
      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-14 md:grid-cols-2">
        <div className="space-y-4 text-muted-foreground">
          <p className="text-lg text-foreground">¿Tenés un local o vendés ropa? Trabajamos con revendedores y comercios de todo el Paraguay.</p>
          <p>Las condiciones, precios y cantidades mínimas se coordinan directamente con nuestro equipo. Dejanos tus datos y te contactamos.</p>
        </div>
        {sent ? <div className="border border-border bg-card p-8"><h2 className="text-3xl">¡Gracias!</h2><p className="mt-2 text-muted-foreground">Recibimos tu consulta. Te contactaremos pronto.</p>{wa && <Button asChild variant="whatsapp" size="xl" className="mt-6"><a href={wa} target="_blank" rel="noreferrer">Escribir por WhatsApp</a></Button>}</div> : (
          <form onSubmit={submit} className="grid gap-4 border border-border bg-card p-6 sm:grid-cols-2">
            <F l="Nombre *"><Input required maxLength={120} value={f.name} onChange={up("name")} /></F>
            <F l="Teléfono *"><Input required type="tel" minLength={5} maxLength={40} value={f.phone} onChange={up("phone")} /></F>
            <F l="Ciudad *"><Input required maxLength={80} value={f.city} onChange={up("city")} /></F>
            <F l="Tipo de comercio"><Input maxLength={80} value={f.business_type} onChange={up("business_type")} /></F>
            <F l="Productos de interés"><Input maxLength={200} value={f.products} onChange={up("products")} /></F>
            <F l="Cantidad aproximada"><Input maxLength={60} value={f.quantity} onChange={up("quantity")} /></F>
            <div className="flex flex-wrap gap-3 sm:col-span-2">
              <Button type="submit" variant="hero" size="xl">Enviar consulta</Button>
              {wa && <Button asChild variant="whatsapp" size="xl"><a href={wa} target="_blank" rel="noreferrer">WhatsApp</a></Button>}
            </div>
          </form>
        )}
      </div>
    </>
  );
}
const F = ({ l, children }: { l: string; children: React.ReactNode }) => <div className="space-y-1.5"><Label>{l}</Label>{children}</div>;
