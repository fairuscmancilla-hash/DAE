export const PAYMENT_METHODS = ["card", "yape"];

// Part 2: validate a COMPLETE order and return EVERY error as { field, code }.
// This is the SERVER validation: the form may repeat it to help the user, but this is the one that counts.
//
//   field "name"        code "nombre"     trimmed name has at least 3 characters
//   field "email"       code "email"      user@domain.ext, no spaces
//   field "phone"       code "telefono"   9 digits starting with 9
//   field "address"     code "direccion"  at least 5 characters
//   field "lines"       code "vacio"      the order has at least one line
//   field "lines[i]"    code "producto"   the product exists in the catalog
//                       code "cantidad"   qty is an INTEGER >= 1
//                       code "stock"      qty does not exceed the product stock
//   field "payment"     code "pago"       the method is one of PAYMENT_METHODS
//
// Errors follow the order of the form. A value that is not text (null, number) is invalid and never throws.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^9\d{8}$/;

const text = (value) => (typeof value === "string" ? value.trim() : null);

function validateLine(line, index, catalog) {
  const field = `lines[${index}]`;
  const product = catalog.find((p) => p.id === line?.productId);
  if (!product) return { field, code: "producto" };
  if (!Number.isInteger(line.qty) || line.qty < 1) return { field, code: "cantidad" };
  if (line.qty > product.stock) return { field, code: "stock" };
  return null;
}

export function validateOrder(order, catalog) {
  const errors = [];
  const customer = order?.customer ?? {};

  const name = text(customer.name);
  if (name === null || name.length < 3) errors.push({ field: "name", code: "nombre" });

  const email = text(customer.email);
  if (email === null || !EMAIL.test(email)) errors.push({ field: "email", code: "email" });

  const phone = text(customer.phone);
  if (phone === null || !PHONE.test(phone)) errors.push({ field: "phone", code: "telefono" });

  const address = text(customer.address);
  if (address === null || address.length < 5) errors.push({ field: "address", code: "direccion" });

  const lines = Array.isArray(order?.lines) ? order.lines : [];
  if (lines.length === 0) {
    errors.push({ field: "lines", code: "vacio" });
  } else {
    lines.forEach((line, index) => {
      const error = validateLine(line, index, catalog);
      if (error) errors.push(error);
    });
  }

  if (!PAYMENT_METHODS.includes(order?.payment?.method)) errors.push({ field: "payment", code: "pago" });

  return errors;
}
