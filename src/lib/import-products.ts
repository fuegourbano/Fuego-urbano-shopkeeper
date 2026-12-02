import { z } from "zod";
import { slugify } from "./admin";

const integer = (required = false) => z.preprocess(v => v === "" || v == null ? (required ? undefined : 0) : Number(v), z.number().int().nonnegative());
const optionalPrice = z.preprocess(v => v === "" || v == null ? null : Number(v), z.number().int().nonnegative().nullable());
const schema = z.object({ sku: z.string().trim().min(1).max(80), nombre: z.string().trim().min(1).max(200), descripcion: z.string().default(""), categoria: z.string().default(""), publico: z.enum(["hombre", "mujer", "unisex"]).default("unisex"), precio_minorista: integer(true), precio_promocional: optionalPrice, stock: integer(), colores: z.string().default(""), tamanos: z.string().default(""), imagen_url: z.string().default(""), imagen_url_2: z.string().default(""), imagen_url_3: z.string().default(""), estado: z.string().default("activo"), destacado: z.string().default("no") });
export const IMPORT_COLUMNS = ["sku", "nombre", "descripcion", "categoria", "subcategoria", "publico", "precio_minorista", "precio_promocional", "colores", "tamanos", "stock", "imagen_url", "imagen_url_2", "imagen_url_3", "estado", "destacado", "oferta"];
export function validateImport(raw: Record<string, unknown>[], categories: { id: string; slug: string; name: string }[], existingSkus: string[], allowUpdate: boolean) {
  const seen = new Set<string>();
  return raw.map((input, index) => {
    const normalized = Object.fromEntries(Object.entries(input).map(([k, v]) => [k.trim().toLowerCase(), v == null ? "" : String(v).trim()]));
    if (!normalized["publico"]) normalized["publico"] = "unisex";
    const result = schema.safeParse(normalized);
    const errors: string[] = [];
    if (!result.success) return { line: index + 2, sku: normalized["sku"] ?? "", errors: result.error.issues.map(e => `${e.path.join(".")}: valor inválido`), product: null };
    const r = result.data;
    const skuKey = r.sku.toLowerCase();
    if (seen.has(skuKey)) errors.push("SKU duplicado en la planilla");
    seen.add(skuKey);
    if (!allowUpdate && existingSkus.some(s => s.toLowerCase() === skuKey)) errors.push("SKU existente: autorizá la actualización");
    const category = categories.find(c => c.slug.toLowerCase() === r.categoria.toLowerCase() || c.name.toLowerCase() === r.categoria.toLowerCase());
    if (r.categoria && !category) errors.push("Categoría desconocida");
    if (r.precio_promocional != null && (r.precio_promocional <= 0 || r.precio_promocional >= r.precio_minorista)) errors.push("La promoción debe ser menor al precio minorista y mayor a cero");
    const images = [r.imagen_url, r.imagen_url_2, r.imagen_url_3].filter(Boolean);
    if (images.some(u => { try { return new URL(u).protocol !== "https:"; } catch { return true; } })) errors.push("Las imágenes deben usar enlaces HTTPS válidos");
    const list = (s: string) => s.split(/[,;|]/).map(v => v.trim()).filter(Boolean);
    const offer = normalized["oferta"]?.toLowerCase();
    if (offer && !["si", "sí", "no", "true", "false", "1", "0"].includes(offer)) errors.push("Oferta: valor inválido");
    if (["si", "sí", "true", "1"].includes(offer ?? "") && r.precio_promocional == null) errors.push("Oferta requiere precio promocional");
    const product = { sku: r.sku, name: r.nombre, description: r.descripcion, subcategory: normalized["subcategoria"] ?? "", slug: slugify(`${r.nombre}-${r.sku}`), category_id: category?.id ?? null, gender: r.publico, price: r.precio_minorista, promo_price: ["no", "false", "0"].includes(offer ?? "") ? null : r.precio_promocional, stock: r.stock, colors: list(r.colores), sizes: list(r.tamanos), images, active: !["inactivo", "no", "false", "0"].includes(r.estado.toLowerCase()), featured: ["si", "sí", "true", "1"].includes(r.destacado.toLowerCase()), is_demo: false };
    return { line: index + 2, sku: r.sku, errors, product };
  });
}