import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/restablecer")({
  head: () => ({ meta: [{ name: "description", content: "Nueva contraseña de Fuego Urbano PY." }, { property: "og:title", content: "Nueva contraseña — Fuego Urbano PY" }, { property: "og:description", content: "Nueva contraseña de Fuego Urbano PY." },{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },{ title: "Nueva contraseña — Fuego Urbano PY" }, { name: "robots", content: "noindex" }] }),
  component: Reset,
});
function Reset() {
  const [recovery, setRecovery] = useState(false); const [busy, setBusy] = useState(false);
  useEffect(() => {
    setRecovery(new URLSearchParams(window.location.hash.slice(1)).get("type") === "recovery");
  }, []);
  const [pw, setPw] = useState(""); const navigate = useNavigate();
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recovery) return;
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pw });
    setBusy(false);
    if (error) return void toast.error(error.message);
    toast.success("Contraseña actualizada"); navigate({ to: "/admin" });
  };
  if (!recovery) return <div className="mx-auto max-w-sm px-4 py-24"><h1 className="text-3xl">Enlace de recuperación requerido</h1><p className="mt-4 text-muted-foreground">Solicitá un nuevo enlace desde el panel.</p><Button className="mt-4" onClick={() => navigate({ to: "/admin" })}>Volver al panel</Button></div>;
  return (
    <form onSubmit={submit} className="mx-auto max-w-sm space-y-4 px-4 py-24">
      <h1 className="text-4xl">Nueva contraseña</h1>
      <Input type="password" required minLength={8} value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Mínimo 8 caracteres" />
      <Button type="submit" disabled={busy} className="w-full">Guardar</Button>
    </form>
  );
}
