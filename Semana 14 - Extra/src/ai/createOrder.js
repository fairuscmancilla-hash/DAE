import { orderTotal } from "./orderTotal.js";
import { validateOrder } from "./validateOrder.js";

let counter = 0;

export async function createOrder(payload, catalog) {
  // Fix 4: the server never trusts what the form validated or computed. It validates again, recomputes the
  // total with the catalog and stores the catalog price on each line (payload.total and line.price are ignored).
  const errors = validateOrder(payload, catalog);
  if (errors.length > 0) throw Object.assign(new Error("Pedido inválido"), { errors });

  const { subtotal, shipping, total } = orderTotal(payload.lines, catalog);
  const lines = payload.lines.map((line) => {
    const product = catalog.find((p) => p.id === line.productId);
    return { productId: line.productId, name: product.name, qty: line.qty, unitPrice: product.price };
  });

  counter += 1;
  return {
    id: `PED-${String(counter).padStart(4, "0")}`,
    status: "creado",
    customer: { ...payload.customer },
    payment: { method: payload.payment?.method },
    lines,
    subtotal,
    shipping,
    total,
  };
}
