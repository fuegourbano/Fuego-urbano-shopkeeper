import { describe, it, expect } from "vitest";
import { effectivePrice, couponDiscount, formatGs, buildWhatsAppMessage, whatsappUrl } from "./pricing";

describe("pricing", () => {
  it("opens the official store WhatsApp with its international number", () => {
    const url = new URL(whatsappUrl("+595 994 649 714", "Hola Fuego Urbano"));
    expect(url.origin).toBe("https://wa.me");
    expect(url.pathname).toBe("/595994649714");
    expect(url.searchParams.get("text")).toBe("Hola Fuego Urbano");
  });
  it("uses promo price when lower and not expired", () => {
    expect(effectivePrice({ price: 150000, promo_price: 120000 })).toBe(120000);
    expect(effectivePrice({ price: 150000, promo_price: 120000, promo_until: "2000-01-01" })).toBe(150000);
  });
  it("formats guaraníes with dots", () => {
    expect(formatGs(150000)).toBe("₲ 150.000");
  });
  it("applies percent coupon only above minimum", () => {
    const c = { code: "X", kind: "percent", value: 10, min_subtotal: 100000, valid_until: null, active: true };
    expect(couponDiscount(c, 200000)).toBe(20000);
    expect(couponDiscount(c, 50000)).toBe(0);
  });
  it("never discounts more than the subtotal", () => {
    expect(couponDiscount({ code: "F", kind: "fixed", value: 999999, min_subtotal: 0, valid_until: null, active: true }, 50000)).toBe(50000);
  });
  it("whatsapp message lists sku, size, color and total", () => {
    const m = buildWhatsAppMessage({ customer_name: "Ana", phone: "0981", city: "Asunción", items: [{ name: "Remera", sku: "S1", qty: 2, size: "M", color: "Negro", unit_price: 100000 }], subtotal: 200000, discount: 0, total: 200000 });
    expect(m).toContain("SKU S1");
    expect(m).toContain("Talle M");
    expect(m).toContain("Color Negro");
    expect(m).toContain("₲ 200.000");
  });
});
