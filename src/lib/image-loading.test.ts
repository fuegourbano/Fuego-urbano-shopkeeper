import { describe, expect, it } from "vitest";
import { imageSources } from "./image-loading";
import originals from "@/assets/image-variants.json";
import products from "@/assets/product-image-variants.json";

describe("existing photo responsive delivery", () => {
  it("offers a 320px mobile version and the original full dimensions for every existing product photo", () => {
    for (const [file, photo] of Object.entries(products)) {
      const result = imageSources(`/api/public/product-images/${file}`);
      expect(result.srcSet).toContain(`?w=320 320w`);
      expect(result.srcSet).toContain(`?w=${photo.width} ${photo.width}w`);
      expect(result.width).toBe(photo.width);
      expect(result.height).toBe(photo.height);
    }
  });
  it("serves WebP versions of every existing institutional and catalog CDN image", () => {
    for (const src of Object.keys(originals)) {
      expect(imageSources(src).src).toMatch(/\.webp$/);
      expect(imageSources(src).srcSet).toContain("320w");
    }
  });
  it("preserves unknown or newly uploaded photo references as a safe fallback", () => {
    expect(imageSources("/api/public/product-images/new.webp")).toEqual({ src: "/api/public/product-images/new.webp" });
  });
});