/** Shared, browser-safe matching; never invents products or brand metadata. */
export function normalizeSearch(value: string): string {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
}

const synonyms = [
  ["remera", "remeras", "camiseta", "camisetas", "camisa", "camisas"],
  ["pantalon", "pantalones", "calca", "calcas"],
  ["jean", "jeans"],
  ["zapatilla", "zapatillas", "tenis", "sapato", "sapatos"],
  ["calzado", "calzados", "calcado", "calcados"],
  ["bermuda", "bermudas", "short", "shorts"],
  ["gorra", "gorras", "bone", "bones"],
  ["buzo", "buzos", "moletom", "moletons"],
  ["musculosa", "musculosas", "regata", "regatas"],
];

type SearchableProduct = {
  name: string; sku: string; description: string; subcategory?: string;
  category_id: string | null; active: boolean; brand?: string;
};

export function productSearchScore(product: SearchableProduct, query: string, categories: ReadonlyMap<string, string>): number {
  if (!product.active) return 0;
  const tokens = query.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  if (!tokens.length) return 0;
  const fields = [product.name, product.sku, product.brand ?? "", product.category_id ? categories.get(product.category_id) ?? "" : "", product.subcategory ?? "", product.description].map(normalizeSearch);
  let score = 0;
  for (const token of tokens) {
    const alternatives = new Set([token, ...synonyms.filter(group => group.some(word => word.startsWith(token))).flat()]);
    const direct = fields.findIndex(field => field.includes(token));
    const translated = fields.findIndex(field => [...alternatives].some(word => field.includes(word)));
    if (translated < 0) return 0;
    score += direct >= 0 ? 20 - direct : 6 - translated;
  }
  if (normalizeSearch(product.sku) === normalizeSearch(query)) score += 100;
  if (normalizeSearch(product.name).startsWith(normalizeSearch(query))) score += 30;
  return score;
}