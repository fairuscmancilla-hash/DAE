export function filterProducts(products, { query = "", category = "all", maxPrice = null } = {}) {
  const q = query.trim().toLowerCase();
  return products.filter((p) => {
    const byQuery = q === "" || p.name.toLowerCase().includes(q);
    const byCategory = category === "all" || category === "" || p.category === category;
    const byPrice = maxPrice === null || p.price <= maxPrice;
    // Fix 1: every active filter must hold (AND); the AI switched to OR when text and category were both set.
    return byQuery && byCategory && byPrice;
  });
}
