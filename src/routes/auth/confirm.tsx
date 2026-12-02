import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/page-head";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/auth/confirm")({
  ssr: false,
  head: () => pageHead("Confirmación de cuenta", "Confirmación segura del acceso al panel de Fuego Urbano PY."),
  component: ConfirmAccount,
});

function ConfirmAccount() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [message, setMessage] = useState("");
  useEffect(() => {
    let cancelled = false;
    const confirm = async () => {
      const params = new URLSearchParams(window.location.hash.slice(1));
      const query = new URLSearchParams(window.location.search);
      const linkError = params.get("error") || query.get("error");
      // The auth client consumes and persists implicit tokens during initialization.
      // getUser waits for that initialization and verifies the identity remotely.
      const { data, error } = await supabase.auth.getUser();
      if (cancelled) return;
      window.history.replaceState(null, "", window.location.pathname);
      if (data.user && !error) {
        await qc.invalidateQueries({ queryKey: ["admin-access"] });
        if (!cancelled) await navigate({ to: "/admin", replace: true });
      } else {
        setMessage(linkError ? "El enlace ya fue utilizado o venció. Si confirmaste tu cuenta, ingresá al panel o recuperá tu contraseña." : "No se pudo confirmar la sesión. Abrí el enlace más reciente de tu e-mail o ingresá al panel.");
      }
    };
    void confirm().catch(() => { if (!cancelled) setMessage("No se pudo conectar. Intentá ingresar al panel nuevamente."); });
    return () => { cancelled = true; };
  }, [navigate, qc]);
  return <div className="mx-auto max-w-sm space-y-4 px-4 py-24">
    <h1 className="text-3xl">Confirmación de cuenta</h1>
    <p role="status" className="text-muted-foreground">{message || "Verificando tu cuenta…"}</p>
    {message && <Button onClick={() => navigate({ to: "/admin", replace: true })}>Volver al panel</Button>}
  </div>;
}