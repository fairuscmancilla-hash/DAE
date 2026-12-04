// Calls createOrder (the "server") directly, as someone would without the screen: node evidencias/ataque-api.mjs
import { createOrder } from "../src/shop/createOrder.js";
import { PRODUCTS } from "../src/data/products.js";
const ataques = {
  "precio y total inventados (monitor a S/ 0.01)": { customer: { name: "Ana Torres", email: "ana@example.com", phone: "987654321", address: "Av. Cayma 123" }, lines: [{ productId: 5, qty: 1, price: 1 }], payment: { method: "card" }, total: 1 },
  "cantidad inventada (50 parlantes, hay 1)": { customer: { name: "Ana Torres", email: "ana@example.com", phone: "987654321", address: "Av. Cayma 123" }, lines: [{ productId: 8, qty: 50, price: 11000 }], payment: { method: "card" }, total: 0 },
  "cantidad negativa para restar dinero": { customer: { name: "Ana Torres", email: "ana@example.com", phone: "987654321", address: "Av. Cayma 123" }, lines: [{ productId: 6, qty: 1 }, { productId: 3, qty: -10 }], payment: { method: "card" } },
};
for (const [name, payload] of Object.entries(ataques)) {
  try { const o = await createOrder(payload, PRODUCTS); console.log(`${name}\n  -> creado ${o.id}: total ${o.total}, lineas ${JSON.stringify(o.lines)}`); }
  catch (e) { console.log(`${name}\n  -> ${e.message}: ${JSON.stringify(e.errors)}`); }
}
