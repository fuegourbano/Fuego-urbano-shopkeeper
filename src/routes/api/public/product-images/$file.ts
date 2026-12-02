import { createFileRoute } from "@tanstack/react-router";
import variants from "@/assets/product-image-variants.json";
type Photo = { variants: { width: number; key: string }[] };
const photos: Record<string, Photo> = variants;
export const Route = createFileRoute("/api/public/product-images/$file")({
  server: { handlers: { GET: async ({ params, request }) => {
    if (!/^[a-f0-9-]{36}\.webp$/.test(params.file)) return new Response("Not found", { status: 404 });
    const { publicClient } = await import("@/lib/public-client.server");
    // Authorize publication using the unprivileged catalog client before any
    // privileged storage read. Never accept an arbitrary bucket or object path.
    const path = `/api/public/product-images/${params.file}`;
    const published = await publicClient().from("products").select("id").eq("active", true).contains("images", [path]).limit(1);
    if (published.error || !published.data?.length) return new Response("Not found", { status: 404 });
    const width = new URL(request.url).searchParams.get("w");
    const photo = photos[params.file];
    const variant = width ? photo?.variants.find(v => String(v.width) === width) : photo?.variants.at(-1);
    if (width && !variant) return new Response("Not found", { status: 404 });
    // Store bytes in the browser but reauthorize publication on every reuse.
    // CDN/static institutional photos are immutable; private product photos are not.
    const etag = variant ? `"${variant.key.split("/").at(-1)}"` : undefined;
    const headers = new Headers({ "Content-Type": "image/webp", "Cache-Control": "private, no-cache, max-age=0, must-revalidate", "X-Content-Type-Options": "nosniff" });
    if (etag) headers.set("ETag", etag);
    if (etag && request.headers.get("If-None-Match") === etag) return new Response(null, { status: 304, headers });
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin.storage.from("product-images").download(variant?.key ?? params.file);
    if (error || !data) return new Response("Not found", { status: 404 });
    return new Response(data, { headers });
  } } },
});