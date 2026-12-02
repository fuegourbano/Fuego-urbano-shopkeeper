import { createFileRoute, Link, Outlet, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { LogOut, Menu } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import logo from "@/assets/logo-fuego-navidad.png.asset.json";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useQuery, useQueryClient } from "@tanstack/react-query";

export const Route = createFileRoute("/admin")({
  ssr: false,
  head: () => ({ meta: [{ name: "description", content: "Acceso al panel de Fuego Urbano PY." }, { property: "og:title", content: "Acceso al panel — Fuego Urbano PY" }, { property: "og:description", content: "Acceso al panel de Fuego Urbano PY." },{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },{ title: "Panel — Fuego Urbano PY" }, { name: "robots", content: "noindex" }] }),
  component: AdminLayout,
});

const links = [
  { to: "/admin", l: "Resumen" }, { to: "/admin/productos", l: "Productos" }, { to: "/admin/importar", l: "Importar" },
  { to: "/admin/categorias", l: "Categorías" }, { to: "/admin/pedidos", l: "Pedidos" }, { to: "/admin/envios", l: "Envíos" },
  { to: "/admin/cupones", l: "Cupones" }, { to: "/admin/mayoristas", l: "Mayoristas" }, { to: "/admin/ajustes", l: "Ajustes" },
  { to: "/admin/administradores", l: "Administradores" },
] as const;

function AdminLayout() {
  const [nav, setNav] = useState(false);
  const router = useRouter();
  const qc = useQueryClient();
  const access = useQuery({ queryKey: ["admin-access"], queryFn: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) return { user: null, isAdmin: false };
    const role = await supabase.rpc("has_role", { _user_id: data.user.id, _role: "admin" });
    if (role.error) throw role.error;
    return { user: data.user, isAdmin: role.data };
  }, retry: false });
  const signOut = async () => {
    await qc.cancelQueries(); qc.clear();
    await supabase.auth.signOut();
    await router.navigate({ to: "/admin", replace: true });
  };

  if (access.isPending) return <div className="flex min-h-screen items-center justify-center text-muted-foreground">Cargando…</div>;
  if (access.isError) return <div role="alert" className="p-8">No se pudo verificar el acceso. <Button onClick={() => access.refetch()}>Reintentar</Button></div>;
  if (!access.data?.user) return <Login />;
  if (!access.data.isAdmin) return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-3xl">Sin acceso</h1><p className="text-muted-foreground">Esta cuenta no tiene permisos de administrador.</p>
       <Button variant="outline" onClick={signOut}>Cerrar sesión</Button>
    </div>
  );
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[230px_1fr]">
      <aside className={`${nav ? "block" : "hidden"} border-b border-border bg-sidebar p-4 lg:block lg:min-h-screen lg:border-b-0 lg:border-r`}>
        <Link to="/" className="mb-6 hidden items-center gap-2 lg:flex"><img src={logo.url} alt="" className="h-10 w-10" /><span className="font-display text-lg">Panel</span></Link>
        <nav className="space-y-1">{links.map((x) => (
          <Link key={x.to} to={x.to} onClick={() => setNav(false)} activeOptions={{ exact: x.to === "/admin" }} activeProps={{ className: "bg-sidebar-accent text-foreground" }} className="block rounded px-3 py-2 text-sm text-muted-foreground hover:text-foreground">{x.l}</Link>
        ))}</nav>
         <Button variant="ghost" className="mt-6 w-full justify-start" onClick={signOut}><LogOut /> Salir</Button>
      </aside>
      <div>
        <div className="flex items-center justify-between border-b border-border p-4 lg:hidden">
           <Button variant="ghost" size="icon" aria-label="Menú" onClick={() => setNav((v) => !v)}><Menu /></Button><span className="font-display">Fuego Urbano · Panel</span><Link to="/" className="text-xs underline">Ver tienda</Link>
        </div>
        <main className="p-4 md:p-8"><Outlet /></main>
      </div>
    </div>
  );
}

function Login() {
  const qc = useQueryClient();
  const [mode, setMode] = useState<"in" | "up" | "forgot">("in");
  const [email, setEmail] = useState(""); const [pw, setPw] = useState(""); const [busy, setBusy] = useState(false);
  const [hasAdmin, setHasAdmin] = useState(true);
  const [notice, setNotice] = useState("");
  useEffect(() => { supabase.rpc("admin_exists").then(({ data }) => setHasAdmin(!!data)); }, []);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); if (busy) return; setBusy(true); setNotice("");
    try {
       if (mode === "in") {
         const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: pw });
         if (error) toast.error(error.code === "email_not_confirmed" ? "Confirmá tu e-mail antes de ingresar." : "E-mail o contraseña incorrectos. Si ya creaste la cuenta, recuperá tu contraseña.");
         else await qc.invalidateQueries({ queryKey: ["admin-access"] });
       }
      else if (mode === "up") {
          const { data, error } = await supabase.auth.signUp({ email: email.trim(), password: pw, options: { emailRedirectTo: `${window.location.origin}/auth/confirm` } });
         if (error) toast.error(error.message);
         else if (!data.session) {
           setNotice("Revisá tu e-mail y abrí el enlace más reciente una sola vez. Si ya confirmaste la cuenta, ingresá o recuperá tu contraseña; registrarte otra vez no la cambia.");
           setMode("in"); setPw("");
         }
      } else {
         const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/restablecer` });
        if (error) toast.error(error.message); else toast.success("Revisá tu e-mail para restablecer la contraseña.");
      }
    } catch { toast.error("No se pudo conectar. Intentá nuevamente."); }
    finally { setBusy(false); }
  };
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 border border-border bg-card p-6">
        <img src={logo.url} alt="Fuego Urbano" className="mx-auto h-20 w-20" />
        <h1 className="text-center text-3xl">{mode === "in" ? "Ingresar al panel" : mode === "up" ? "Crear administrador" : "Recuperar contraseña"}</h1>
         {mode === "up" && <p className="text-xs text-muted-foreground">Confirmá tu e-mail. El acceso queda pendiente de autorización del propietario.</p>}
          {notice && <p role="status" className="text-sm text-muted-foreground">{notice}</p>}
         <div className="space-y-1.5"><Label htmlFor="admin-email">E-mail</Label><Input id="admin-email" autoComplete="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
         {mode !== "forgot" && <div className="space-y-1.5"><Label htmlFor="admin-password">Contraseña</Label><Input id="admin-password" autoComplete={mode === "in" ? "current-password" : "new-password"} type="password" required minLength={8} value={pw} onChange={(e) => setPw(e.target.value)} /></div>}
        <Button type="submit" className="w-full" disabled={busy}>{mode === "in" ? "Ingresar" : mode === "up" ? "Crear cuenta" : "Enviar enlace"}</Button>
        <div className="flex justify-between text-xs text-muted-foreground">
           <Button type="button" variant="link" className="h-auto px-0 text-xs" onClick={() => setMode(mode !== "in" ? "in" : "forgot")}>{mode !== "in" ? "Volver" : "¿Olvidaste tu contraseña?"}</Button>
           {mode === "in" && <Button type="button" variant="link" className="h-auto px-0 text-xs" onClick={() => setMode("up")}>{hasAdmin ? "Crear cuenta" : "Configuración inicial"}</Button>}
        </div>
      </form>
    </div>
  );
}
