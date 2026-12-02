import { describe, expect, it } from "vitest";
import { validateImport } from "./import-products";
const product = { sku: "TEST-1", nombre: "Remera", precio_minorista: "150000", stock: "4" };
describe("spreadsheet import", () => {
  it("imports subcategories", () => { expect(validateImport([{ ...product, subcategoria: "Oversized" }], [], [], false)[0]?.product?.subcategory).toBe("Oversized"); });
  it("requires a promotional price for offers", () => { expect(validateImport([{ ...product, oferta: "si" }], [], [], false)[0]?.errors).toContain("Oferta requiere precio promocional"); });
  it("rejects promotions above retail", () => { expect(validateImport([{ ...product, precio_promocional: "160000" }], [], [], false)[0]?.errors.length).toBeGreaterThan(0); });
  it("rejects missing required fields", () => { expect(validateImport([{ ...product, sku: "" }], [], [], false)[0]?.product).toBeNull(); });
  it("rejects duplicate SKUs within the spreadsheet", () => { expect(validateImport([product, product], [], [], false)[1]?.errors).toContain("SKU duplicado en la planilla"); });
  it("requires authorization to update existing SKUs", () => {
    expect(validateImport([product], [], ["TEST-1"], false)[0]?.errors).toContain("SKU existente: autorizá la actualización");
    expect(validateImport([product], [], ["TEST-1"], true)[0]?.errors).toEqual([]);
  });
  it("preserves integer prices and stock", () => { expect(validateImport([product], [], [], false)[0]?.product).toMatchObject({ price: 150000, stock: 4 }); });
});