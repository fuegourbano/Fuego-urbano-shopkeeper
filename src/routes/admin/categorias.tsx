import { createFileRoute } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { AdminCollection } from "@/components/store/AdminCollection";
import { slugify } from "@/lib/admin";
import { pageHead } from "@/lib/page-head";
export const Route = createFileRoute("/admin/categorias")({ head: () => pageHead("Categorías del panel", "Administración de categorías de Fuego Urbano."), component: Categories });
function Categories() { return <AdminCollection title="Categorías" queryKey="admin-cats" defaults={{ name: "", slug: "", sort: "0", active: true }} fields={[{ key: "name", label: "Nombre", required: true }, { key: "slug", label: "Identificador" }, { key: "sort", label: "Orden", type: "number" }, { key: "active", label: "Activa", type: "switch" }]}
load={async () => { const r = await supabase.from("categories").select("*").order("sort"); if (r.error) throw r.error; return r.data; }}
save={async (f, id) => { const row = { name: String(f["name"]).trim(), slug: slugify(String(f["slug"] || f["name"])), sort: Number(f["sort"]), active: Boolean(f["active"]) }; const r = id ? await supabase.from("categories").update(row).eq("id", id) : await supabase.from("categories").insert(row); if (r.error) throw r.error; }}
remove={async id => { const r = await supabase.from("categories").delete().eq("id", id); if (r.error) throw r.error; }} values={r => ({ name: r.name, slug: r.slug, sort: String(r.sort), active: r.active })} describe={r => ({ title: r.name, detail: `${r.slug} · Orden ${r.sort} · ${r.active ? "Activa" : "Inactiva"}` })} />; }
