import assets from "@/assets/image-variants.json";
import products from "@/assets/product-image-variants.json";

type Variant = { width: number; url: string };
type ImageVariants = { width: number; height: number; variants: Variant[] };
const images: Record<string, ImageVariants> = { ...assets };
for (const [file, image] of Object.entries(products)) {
  const url = `/api/public/product-images/${file}`;
  images[url] = { ...image, variants: image.variants.map(v => ({ width: v.width, url: `${url}?w=${v.width}` })) };
}

/** Presentation-only mapping: never change persisted product photo references. */
export function imageSources(src: string | undefined) {
  const image = src ? images[src] : undefined;
  if (!image) return { src };
  return {
    src: image.variants.at(-1)?.url ?? src,
    srcSet: image.variants.map(v => `${v.url} ${v.width}w`).join(", "),
    width: image.width,
    height: image.height,
  };
}