import { z } from "zod";

export const administratorEmail = z.object({
  email: z.string().trim().toLowerCase().email("Ingresá un e-mail válido.").max(254),
});

export async function requireAdministrator(client: {
  rpc: (name: "has_role", args: { _user_id: string; _role: "admin" }) => PromiseLike<{ data: boolean | null; error: unknown }>;
}, userId: string) {
  const { data, error } = await client.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (error || data !== true) throw new Error("No tenés permisos de administrador.");
}