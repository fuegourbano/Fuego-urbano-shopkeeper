import { supabase } from "@/integrations/supabase/client";

export async function uploadProductImage(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Seleccioná una imagen válida.");
  const bitmap = await createImageBitmap(file).catch(() => { throw new Error("No se pudo abrir la foto. Usá JPG, PNG o WebP."); });
  const scale = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale); canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) { bitmap.close(); throw new Error("No se pudo procesar la foto."); }
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height); bitmap.close();
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/webp", 0.88));
  if (!blob) throw new Error("No se pudo procesar la foto.");
  const path = `${crypto.randomUUID()}.webp`;
  const { error } = await supabase.storage.from("product-images").upload(path, blob, { contentType: "image/webp", upsert: false });
  if (error) throw error;
  return `/api/public/product-images/${path}`;
}

export function slugify(s: string) {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);
}

export const ORDER_STATUSES = [
  { v: "nuevo", l: "Nuevo" }, { v: "en_contacto", l: "En contacto" }, { v: "confirmado", l: "Confirmado" },
  { v: "en_preparacion", l: "En preparación" }, { v: "concluido", l: "Concluido" }, { v: "cancelado", l: "Cancelado" },
];
