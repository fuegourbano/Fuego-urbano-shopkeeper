import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";

export type AdminValues = Record<string, string | boolean>;
export type AdminField = { key: string; label: string; type?: "text" | "number" | "date" | "textarea" | "switch" | "select"; required?: boolean; options?: { value: string; label: string }[] };
export function AdminCollection<T extends { id: string }>({ title, queryKey, fields, defaults, load, save, remove, values, describe }: {
  title: string; queryKey: string; fields: AdminField[]; defaults: AdminValues;
  load: () => Promise<T[]>; save: (form: AdminValues, id: string | null) => Promise<void>;
  remove: (id: string) => Promise<void>; values: (row: T) => AdminValues; describe: (row: T) => { title: string; detail: string };
}) {
  const qc = useQueryClient();
  const rows = useQuery({ queryKey: [queryKey], queryFn: load });
  const [form, setForm] = useState<AdminValues | null>(null);
  const [id, setId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); if (!form) return; setBusy(true);
    try { await save(form, id); setForm(null); await qc.invalidateQueries(); toast.success("Guardado"); }
    catch (error) { toast.error(error instanceof Error ? error.message : "No se pudo guardar."); }
    finally { setBusy(false); }
  };
  const del = async (rowId: string) => {
    if (!window.confirm("¿Eliminar este registro?")) return;
    try { await remove(rowId); await qc.invalidateQueries(); toast.success("Eliminado"); }
    catch (error) { toast.error(error instanceof Error ? error.message : "No se pudo eliminar."); }
  };
  return <div className="max-w-5xl">
    <div className="flex items-center justify-between gap-4"><h1 className="text-4xl">{title}</h1><Button onClick={() => { setId(null); setForm({ ...defaults }); }}><Plus /> Nuevo</Button></div>
    {form && <form onSubmit={submit} className="mt-6 space-y-5 border-y border-border py-6">
      <h2 className="text-2xl">{id ? "Editar" : "Nuevo registro"}</h2>
      <div className="grid gap-4 sm:grid-cols-2">{fields.map(field => <label key={field.key} className="space-y-2 text-sm">
        <span className="block">{field.label}{field.required ? " *" : ""}</span>
        {field.type === "switch" ? <Switch checked={Boolean(form[field.key])} onCheckedChange={v => setForm({ ...form, [field.key]: v })} />
          : field.type === "select" ? <select className="h-9 w-full border border-input bg-background px-3" value={String(form[field.key] ?? "")} onChange={e => setForm({ ...form, [field.key]: e.target.value })}>{field.options?.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
          : field.type === "textarea" ? <Textarea value={String(form[field.key] ?? "")} onChange={e => setForm({ ...form, [field.key]: e.target.value })} />
          : <Input type={field.type ?? "text"} min={field.type === "number" ? 0 : undefined} step={field.type === "number" ? 1 : undefined} required={field.required} value={String(form[field.key] ?? "")} onChange={e => setForm({ ...form, [field.key]: e.target.value })} />}
      </label>)}</div>
      <div className="flex gap-3"><Button disabled={busy} type="submit">{busy ? "Guardando…" : "Guardar"}</Button><Button type="button" variant="ghost" onClick={() => setForm(null)}>Cancelar</Button></div>
    </form>}
    {rows.isError && <p role="alert" className="mt-6 text-destructive">No se pudieron cargar los registros.</p>}
    <div className="mt-6 divide-y divide-border">{rows.data?.map(row => { const d = describe(row); return <div key={row.id} className="flex items-center gap-3 py-4"><div className="min-w-0 flex-1"><p className="break-words font-medium">{d.title}</p><p className="break-words text-sm text-muted-foreground">{d.detail}</p></div><Button variant="ghost" size="icon" aria-label={`Editar ${d.title}`} onClick={() => { setId(row.id); setForm(values(row)); }}><Pencil /></Button><Button variant="ghost" size="icon" aria-label={`Eliminar ${d.title}`} onClick={() => del(row.id)}><Trash2 /></Button></div>; })}</div>
    {rows.isPending && <p className="py-8 text-muted-foreground">Cargando…</p>}
    {rows.data?.length === 0 && <p className="py-8 text-muted-foreground">Sin registros.</p>}
  </div>;
}