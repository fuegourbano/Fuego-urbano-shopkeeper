import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { pageHead } from "@/lib/page-head";
export const Route = createFileRoute("/admin/ajustes")({ head: () => pageHead("Ajustes del panel", "Datos de contacto y atención de Fuego Urbano."), component: Settings });
const empty = { whatsapp: "", address: "", hours: "09:00 a 19:00", instagram: "https://www.instagram.com/fuegourbanopy_oficial/", email: "", pickup_info: "", delivery_info: "" };
function Settings() {
 const qc = useQueryClient(); const [f, setF] = useState(empty); const [busy, setBusy] = useState(false);
 const query = useQuery({ queryKey: ["admin-settings"], queryFn: async () => { const r = await supabase.from("store_settings").select("*").eq("id", 1).single(); if (r.error) throw r.error; return r.data; } });
 useEffect(() => { if (query.data) setF(query.data); }, [query.data]);
 const save = async (e: React.FormEvent) => { e.preventDefault(); setBusy(true); try { const digits = f.whatsapp.replace(/\D/g, ""); if (digits && (digits.length < 8 || digits.length > 15)) throw new Error("Ingresá el WhatsApp con código de país."); if (f.instagram && !f.instagram.startsWith("https://www.instagram.com/")) throw new Error("Ingresá un enlace válido de Instagram."); const r = await supabase.from("store_settings").upsert({ ...f, whatsapp: digits, id: 1, updated_at: new Date().toISOString() }); if (r.error) throw r.error; await qc.invalidateQueries(); toast.success("Ajustes guardados"); } catch (error) { toast.error(error instanceof Error ? error.message : "No se pudo guardar."); } finally { setBusy(false); } };
 const fields: { key: keyof typeof empty; label: string; long?: boolean }[] = [{ key: "whatsapp", label: "WhatsApp (código de país + número)" }, { key: "email", label: "E-mail" }, { key: "hours", label: "Horario" }, { key: "instagram", label: "Instagram" }, { key: "address", label: "Dirección completa", long: true }, { key: "pickup_info", label: "Información de retiro", long: true }, { key: "delivery_info", label: "Información de entregas", long: true }];
 return <form onSubmit={save} className="max-w-3xl space-y-6"><h1 className="text-4xl">Ajustes de la tienda</h1>{query.isError && <p role="alert" className="text-destructive">No se pudieron cargar los ajustes.</p>}<div className="grid gap-5 sm:grid-cols-2">{fields.map(x => <label key={x.key} className={`space-y-2 text-sm ${x.long ? "sm:col-span-2" : ""}`}><span className="block">{x.label}</span>{x.long ? <Textarea value={f[x.key]} onChange={e => setF({ ...f, [x.key]: e.target.value })} /> : <Input type={x.key === "email" ? "email" : "text"} value={f[x.key]} onChange={e => setF({ ...f, [x.key]: e.target.value })} />}</label>)}</div><Button disabled={busy || query.isPending || query.isError} type="submit">{busy ? "Guardando…" : "Guardar ajustes"}</Button></form>;
}
