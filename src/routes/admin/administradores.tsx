import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { pageHead } from "@/lib/page-head";
import { authorizeAdministrator, listAdministrators } from "@/lib/admin-access.functions";

export const Route = createFileRoute("/admin/administradores")({
  head: () => ({ meta: [...pageHead("Administradores", "Gestión segura de accesos autorizados al panel de Fuego Urbano PY.").meta, { name: "robots", content: "noindex" }] }),
  component: Administrators,
});

function Administrators() {
  const list = useServerFn(listAdministrators);
  const authorize = useServerFn(authorizeAdministrator);
  const qc = useQueryClient();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const access = useQuery({ queryKey: ["admin-administrators"], queryFn: () => list(), retry: false });
  const statuses: Record<string, string> = { activo: "Activo", pendiente_registro: "Pendiente de registro", pendiente_confirmacion: "Pendiente de confirmación" };
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      await authorize({ data: { email } });
      setEmail("");
      await qc.invalidateQueries({ queryKey: ["admin-administrators"] });
      toast.success("E-mail autorizado");
    } catch { toast.error("No se pudo autorizar el e-mail. Intentá nuevamente."); }
    finally { setBusy(false); }
  }
  return <div className="space-y-6">
    <h1 className="text-4xl">Administradores</h1>
    <form onSubmit={submit} className="flex max-w-2xl flex-wrap items-end gap-3">
      <div className="min-w-0 flex-1 space-y-1.5"><Label htmlFor="authorized-email">E-mail del administrador</Label><Input id="authorized-email" type="email" autoComplete="email" maxLength={254} required value={email} onChange={e => setEmail(e.target.value)} /></div>
      <Button type="submit" disabled={busy}><UserPlus />{busy ? "Autorizando…" : "Autorizar e-mail"}</Button>
    </form>
    {access.isPending && <p role="status" className="text-muted-foreground">Cargando…</p>}
    {access.isError && <div role="alert" className="flex items-center gap-3 text-destructive">No se pudieron cargar los accesos.<Button variant="outline" onClick={() => access.refetch()}>Reintentar</Button></div>}
    <div className="divide-y divide-border">{access.data?.map(entry => <div key={entry.email} className="flex flex-wrap items-center justify-between gap-2 py-4"><p className="min-w-0 break-all font-medium">{entry.email}</p><p className="text-sm text-muted-foreground">{statuses[entry.status] ?? entry.status}</p></div>)}</div>
  </div>;
}