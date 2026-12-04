import { orderTotal } from "./orderTotal.js";
import { validateOrder } from "./validateOrder.js";

// Part 4: the SERVER logic when an order arrives (in the course, the Django REST Framework view).
//
//   payload  { customer, lines, payment, total? }   `total` is the browser estimate: it is NOT used
//   catalog  the server catalog
//
// 1. Validate the WHOLE order again; on errors throw Error("Pedido inválido") with an `errors` property.
// 2. Recompute subtotal, shipping and total with the catalog (never with `price` or `total` from the payload).
// 3. Return the created order; each line keeps the catalog name and the catalog price of this moment.
let counter = 0;

export async function createOrder(payload, catalog) {
  const errors = validateOrder(payload, catalog);
  if (errors.length > 0) throw Object.assign(new Error("Pedido inválido"), { errors });

  const { subtotal, shipping, total } = orderTotal(payload.lines, catalog);
  const lines = payload.lines.map(({ productId, qty }) => {
    const product = catalog.find((p) => p.id === productId);
    return { productId, name: product.name, qty, unitPrice: product.price };
  });

  counter += 1;
  return {
    id: `PED-${String(counter).padStart(4, "0")}`,
    status: "creado",
    customer: { ...payload.customer },
    payment: { method: payload.payment.method },
    lines,
    subtotal,
    shipping,
    total,
  };
}
