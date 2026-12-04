export const SHIPPING_COST = 1000; // S/ 10.00
export const FREE_SHIPPING_FROM = 20000; // free shipping from S/ 200.00, inclusive

// Part 3: compute the order total. Everything is an INTEGER amount of cents.
//
//   lines    [{ productId, qty, price? }]   `price` is what the browser saw: it is NOT used
//   catalog  [{ id, price, ... }]           the catalog price is the one that counts
//
//   subtotal = sum of (catalog price x qty)
//   shipping = SHIPPING_COST, unless the subtotal is 0 (nothing to ship) or reaches FREE_SHIPPING_FROM (inclusive)
//   total    = subtotal + shipping
//
// An unknown productId throws Error("Producto desconocido: 42").
export function orderTotal(lines, catalog) {
  let subtotal = 0;
  for (const line of lines) {
    const product = catalog.find((p) => p.id === line.productId);
    if (!product) throw new Error(`Producto desconocido: ${line.productId}`);
    subtotal += product.price * line.qty;
  }
  const shipping = subtotal === 0 || subtotal >= FREE_SHIPPING_FROM ? 0 : SHIPPING_COST;
  return { subtotal, shipping, total: subtotal + shipping };
}
