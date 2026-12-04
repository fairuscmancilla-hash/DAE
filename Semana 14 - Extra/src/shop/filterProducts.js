// Part 1: filter the client catalog. Pure function: it never mutates `products`.
//
//   query     text searched in the name; case-insensitive and trimmed ("" does not filter)
//   category  a category name; "all" (or "") does not filter
//   maxPrice  maximum price in CENTS, inclusive; null does not filter
//
// The three filters are COMBINED: a product is shown only if it passes every active filter.
// Returns a new array that keeps the original order.
export function filterProducts(products, { query = "", category = "all", maxPrice = null } = {}) {
  const text = String(query ?? "").trim().toLowerCase();
  const anyCategory = category === "all" || category === "" || category == null;
  const anyPrice = maxPrice === null || maxPrice === undefined;

  return products.filter((product) => {
    const matchesText = text === "" || product.name.toLowerCase().includes(text);
    const matchesCategory = anyCategory || product.category === category;
    const matchesPrice = anyPrice || product.price <= maxPrice;
    return matchesText && matchesCategory && matchesPrice;
  });
}
