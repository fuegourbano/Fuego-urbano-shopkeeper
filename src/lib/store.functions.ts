import { createServerFn } from "@tanstack/react-start";
import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { publicClient } from "./public-client.server";
import { productSearchScore } from "./product-search";

export const getStoreMeta = createServerFn({ method: "GET" }).handler(async () => {
  const sb = publicClient();
  const [cats, settings, ship] = await Promise.all([
    sb.from("categories").select("*").eq("active", true).order("sort"),
    sb.from("store_settings").select("*").eq("id", 1).maybeSingle(),
    sb.from("shipping_methods").select("*").eq("active", true).order("sort"),
  ]);
  return { categories: cats.data ?? [], settings: settings.data, shipping: ship.data ?? [] };
});

const filterSchema = z.object({
  q: z.string().max(80).optional(),
  cat: z.string().max(60).optional(),
  genero: z.enum(["hombre", "mujer"]).optional(),
  talle: z.string().max(10).optional(),
  color: z.string().max(30).optional(),
  min: z.number().int().nonnegative().optional(),
  max: z.number().int().nonnegative().optional(),
  stock: z.boolean().optional(),
  oferta: z.boolean().optional(),
  nuevo: z.boolean().optional(),
  destacado: z.boolean().optional(),
  page: z.number().int().min(1).max(1000).optional(),
  limit: z.number().int().min(1).max(48).optional(),
  exclude: z.string().uuid().optional(),
});
export type ProductFilters = z.infer<typeof filterSchema>;

export const listProducts = createServerFn({ method: "GET" })
  .inputValidator((d: unknown) => filterSchema.parse(d ?? {}))
  .handler(async ({ data }) => {
    const sb = publicClient();
    const limit = data.limit ?? 12;
    const page = data.page ?? 1;
    let q = sb.from("products").select("*", { count: "exact" }).eq("active", true);
    if (data.cat) {
      const { data: c } = await sb.from("categories").select("id").eq("slug", data.cat).maybeSingle();
      q = q.eq("category_id", c?.id ?? "00000000-0000-0000-0000-000000000000");
    }
    if (data.genero) q = q.in("gender", [data.genero, "unisex"]);
    if (data.talle) q = q.contains("sizes", [data.talle]);
    if (data.color) q = q.contains("colors", [data.color]);
    if (data.min != null) q = q.gte("price", data.min);
    if (data.max != null) q = q.lte("price", data.max);
    if (data.stock) q = q.gt("stock", 0);
    if (data.oferta) q = q.not("promo_price", "is", null);
    if (data.nuevo) q = q.eq("is_new", true);
    if (data.destacado) q = q.eq("featured", true);
    if (data.exclude) q = q.neq("id", data.exclude);
    if (data.q?.trim()) {
      // Read only publicly visible, already-filtered rows. Match before pagination.
      const { data: categories, error: categoryError } = await sb.from("categories").select("id,name").eq("active", true);
      if (categoryError) throw new Error("No pudimos completar la búsqueda.");
      const categoryNames = new Map((categories ?? []).map(category => [category.id, category.name]));
      const matches: { product: import("./types").Product; score: number }[] = [];
      const batchSize = 500;
      for (let offset = 0; ; offset += batchSize) {
        const { data: batch, error } = await q.order("featured", { ascending: false }).order("created_at", { ascending: false }).order("id").range(offset, offset + batchSize - 1);
        if (error) throw new Error("No pudimos completar la búsqueda.");
        for (const product of batch ?? []) {
          const score = productSearchScore(product, data.q, categoryNames);
          if (score > 0) matches.push({ product, score });
        }
        if (!batch || batch.length < batchSize) break;
      }
      matches.sort((a, b) => b.score - a.score);
      return { products: matches.slice((page - 1) * limit, page * limit).map(match => match.product), total: matches.length };
    }
    const { data: rows, count, error } = await q
      .order("featured", { ascending: false })
      .order("created_at", { ascending: false })
      .range((page - 1) * limit, page * limit - 1);
    if (error) {
      console.error(error);
      return { products: [], total: 0 };
    }
    return { products: rows ?? [], total: count ?? 0 };
  });

export const getProduct = createServerFn({ method: "GET" })
  .inputValidator((d: { slug: string }) => z.object({ slug: z.string().min(1).max(200) }).parse(d))
  .handler(async ({ data }) => {
    const { data: p } = await publicClient().from("products").select("*").eq("slug", data.slug).eq("active", true).maybeSingle();
    return p;
  });

export const getFacets = createServerFn({ method: "GET" }).handler(async () => {
  const { data } = await publicClient().from("products").select("sizes, colors").eq("active", true).limit(2000);
  const sizes = new Set<string>(), colors = new Set<string>();
  (data ?? []).forEach((r) => { r.sizes.forEach((s) => sizes.add(s)); r.colors.forEach((c) => colors.add(c)); });
  return { sizes: [...sizes], colors: [...colors].sort() };
});

export const metaQuery = () => queryOptions({ queryKey: ["store-meta"], queryFn: () => getStoreMeta(), staleTime: 60_000 });
export const productsQuery = (f: ProductFilters) => queryOptions({ queryKey: ["products", f], queryFn: () => listProducts({ data: f }) });
export const productQuery = (slug: string) => queryOptions({ queryKey: ["product", slug], queryFn: () => getProduct({ data: { slug } }) });
export const facetsQuery = () => queryOptions({ queryKey: ["facets"], queryFn: () => getFacets(), staleTime: 60_000 });
