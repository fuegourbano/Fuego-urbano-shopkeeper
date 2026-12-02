import type { ImgHTMLAttributes } from "react";
import { imageSources } from "@/lib/image-loading";

type Props = ImgHTMLAttributes<HTMLImageElement> & { priority?: boolean };

/** Keeps the existing img element and classes; only changes file delivery. */
export function StoreImage({ src, priority = false, loading, sizes = "100vw", ...props }: Props) {
  return <img {...imageSources(src)} {...props} sizes={sizes} loading={priority ? "eager" : loading ?? "lazy"} decoding="async" fetchPriority={priority ? "high" : "auto"} />;
}