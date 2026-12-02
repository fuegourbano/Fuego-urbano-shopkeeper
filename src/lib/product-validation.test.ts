import { expect, it } from "vitest";
import { productNumbers } from "./product-validation";
it("rejects promotional prices above retail", () => { expect(productNumbers.safeParse({ price: 150000, promo_price: 160000, stock: 4 }).success).toBe(false); });
it("accepts optional promotions", () => { expect(productNumbers.parse({ price: 150000, promo_price: null, stock: 4 }).promo_price).toBeNull(); });
it("rejects negative stock", () => { expect(productNumbers.safeParse({ price: 150000, promo_price: null, stock: -1 }).success).toBe(false); });