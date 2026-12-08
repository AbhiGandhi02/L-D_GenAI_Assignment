// Deterministic business logic over the store catalogue.
import { products } from "./data.js";

const words = (text) => text.toLowerCase().match(/[a-z0-9]+/g) ?? [];
// Treat laptop/laptops and accessory/accessories as the same category.
const singular = (text) => text.trim().toLowerCase().replace(/ies$/, "y").replace(/s$/, "");
const withAvailability = (product) => ({ ...product, inStock: product.stock > 0 });

/** "8GB" -> 8; products without RAM (accessories) -> null. */
export function parseRamGB(ram) {
  const match = /^(\d+)\s*GB$/i.exec(ram ?? "");
  return match ? Number(match[1]) : null;
}

function matchProducts(productName) {
  const query = words(productName);
  if (!query.length) return [];
  const exact = products.filter((product) => words(product.name).join(" ") === query.join(" "));
  if (exact.length) return exact;
  return products.filter((product) => query.every((word) => words(product.name).includes(word)));
}

const notFound = (productName) => ({ found: false, message: `"${productName}" is not in the store catalogue.` });

export function searchProduct(productName) {
  const matches = matchProducts(productName);
  return matches.length ? { found: true, currency: "INR", products: matches.map(withAvailability) } : notFound(productName);
}

export function checkStock(productName) {
  const matches = matchProducts(productName);
  return matches.length
    ? { found: true, products: matches.map(({ name, stock }) => ({ name, stock, inStock: stock > 0 })) }
    : notFound(productName);
}

export function filterProducts({ category, maxPrice = Infinity, minRamGB, inStockOnly = false }) {
  const matches = products.filter(
    (product) =>
      singular(product.category) === singular(category) &&
      product.price <= maxPrice &&
      (!inStockOnly || product.stock > 0) &&
      (minRamGB === undefined || (parseRamGB(product.ram) ?? -1) >= minRamGB),
  );
  return {
    count: matches.length,
    currency: "INR",
    products: matches.map(withAvailability),
    ...(matches.length ? {} : { availableCategories: [...new Set(products.map((product) => product.category))] }),
  };
}

/** Bonus: combined price of selected products, with stock and budget checks. */
export function calculateBundle({ items, budget }) {
  const quantities = new Map();
  for (const { productName, quantity } of items) {
    const matches = matchProducts(productName);
    if (matches.length !== 1) {
      return { valid: false, message: matches.length ? `"${productName}" matches several products.` : notFound(productName).message };
    }
    quantities.set(matches[0], (quantities.get(matches[0]) ?? 0) + quantity);
  }

  const lines = [...quantities].map(([{ name, price, stock }, quantity]) => ({
    name, quantity, unitPrice: price, lineTotal: price * quantity, enoughStock: stock >= quantity,
  }));
  const total = lines.reduce((sum, line) => sum + line.lineTotal, 0);
  return {
    valid: true,
    currency: "INR",
    items: lines,
    total,
    purchasable: lines.every((line) => line.enoughStock),
    ...(budget === undefined ? {} : { budget, withinBudget: total <= budget, difference: Math.abs(budget - total) }),
  };
}
