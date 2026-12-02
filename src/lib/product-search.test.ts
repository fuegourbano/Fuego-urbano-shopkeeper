import { describe, expect, it } from "vitest";
import { normalizeSearch, productSearchScore } from "./product-search";

const categories = new Map([["tops", "Remeras"], ["pants", "Pantalones y jeans"]]);
const product = { name: "Remera Dimont", description: "Algodón fresco", sku: "CAM-003", category_id: "tops", active: true };
const score = (q: string, p: Parameters<typeof productSearchScore>[0] = product) => productSearchScore(p, q, categories);

describe("public catalog search", () => {
  it("finds remera by name and reme by prefix", () => {
    expect(score("remera")).toBeGreaterThan(0);
    expect(score("reme")).toBeGreaterThan(0);
  });
  it("recognizes camisa and Portuguese camiseta", () => {
    expect(score("camisa")).toBeGreaterThan(0);
    expect(score("camiseta")).toBeGreaterThan(0);
  });
  it("ignores case, accents and special characters", () => {
    expect(normalizeSearch("PÁNTALÓN!" )).toBe("pantalon");
    expect(score("RÉMERA!!!")).toBe(score("remera"));
    expect(score("CAM003")).toBeGreaterThan(0);
  });
  it("matches description", () => { expect(score("algodon")).toBeGreaterThan(0); });
  it("matches category without requiring its words in the name", () => {
    expect(score("remera", { ...product, name: "Musculosa", description: "", sku: "MUS-001" })).toBeGreaterThan(0);
  });
  it("matches existing brand text", () => { expect(score("dimont")).toBeGreaterThan(0); });
  it("recognizes pantalón, jeans and Portuguese calça", () => {
    const pants = { ...product, name: "Pantalon Jean Cargo Baggy", category_id: "pants" };
    for (const query of ["pantalón", "jeans", "calça"]) expect(score(query, pants)).toBeGreaterThan(0);
  });
  it("recognizes zapatilla and Portuguese tênis", () => {
    const shoes = { ...product, name: "Zapatillas Plataforma Rojas", category_id: null };
    for (const query of ["zapatilla", "tênis"]) expect(score(query, shoes)).toBeGreaterThan(0);
  });
  it("never returns unpublished products", () => { expect(score("remera", { ...product, active: false })).toBe(0); });
  it("requires every search term and rejects empty punctuation", () => {
    expect(score("remera inexistente")).toBe(0);
    expect(score("!!!")).toBe(0);
  });
});