import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { administratorEmail, requireAdministrator } from "./admin-access";

export const listAdministrators = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await requireAdministrator(context.supabase, context.userId);
    const { data, error } = await context.supabase.rpc("list_admin_access");
    if (error) throw new Error("No se pudieron cargar los accesos.");
    return data ?? [];
  });

export const authorizeAdministrator = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { email: string }) => administratorEmail.parse(input))
  .handler(async ({ data, context }) => {
    await requireAdministrator(context.supabase, context.userId);
    const { error } = await context.supabase.rpc("authorize_admin_email", { _email: data.email });
    if (error) throw new Error("No se pudo autorizar el e-mail.");
    return { success: true };
  });