export const CART_STORAGE_KEY = "dae14.cart";

function toLine(product, quantity) {
  return {
    id: product.id,
    name: product.name,
    price: String(product.price ?? "0"),
    image_url: product.image_url || product.image || "",
    stock: Number(product.stock) || 0,
    category: product.category?.name || product.category || "",
    quantity: Math.max(1, Math.floor(Number(quantity) || 1)),
  };
}

export function cartReducer(items, action) {
  switch (action.type) {
    case "add": {
      const { product } = action;
      const stock = Number(product?.stock) || 0;
      if (!product?.id || stock <= 0) return items;

      const requested = Math.max(1, Math.floor(Number(action.quantity) || 1));
      const existing = items.find((item) => item.id === product.id);
      if (existing) {
        return items.map((item) =>
          item.id === product.id
            ? {
                ...toLine(product, Math.min(stock, item.quantity + requested)),
              }
            : item,
        );
      }
      return [...items, toLine(product, Math.min(stock, requested))];
    }

    case "setQuantity": {
      const quantity = Math.floor(Number(action.quantity));
      if (!Number.isFinite(quantity) || quantity <= 0) {
        return items.filter((item) => item.id !== action.id);
      }
      return items
        .map((item) =>
          item.id === action.id
            ? { ...item, quantity: Math.min(quantity, Math.max(0, item.stock)) }
            : item,
        )
        .filter((item) => item.quantity > 0);
    }

    case "remove":
      return items.filter((item) => item.id !== action.id);

    case "clear":
      return [];

    default:
      return items;
  }
}

export function readCart() {
  if (typeof window === "undefined" || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && Number(item.id) > 0 && Number(item.quantity) > 0)
      .map((item) => {
        const stock = Number(item.stock) || 0;
        return {
          id: Number(item.id),
          name: String(item.name || "Producto"),
          price: String(item.price ?? "0"),
          image_url: item.image_url || "",
          stock,
          category:
            typeof item.category === "string"
              ? item.category
              : item.category?.name || "",
          quantity: Math.min(Math.floor(Number(item.quantity)), stock),
        };
      })
      .filter((item) => item.quantity > 0);
  } catch {
    return [];
  }
}

export function writeCart(items) {
  if (typeof window === "undefined" || !window.localStorage) return;
  window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
}

export function cartTotals(items) {
  const itemCount = items.reduce((total, item) => total + item.quantity, 0);
  const subtotal =
    Math.round(
      items.reduce(
        (total, item) => total + Number(item.price) * item.quantity,
        0,
      ) * 100,
    ) / 100;
  return { itemCount, subtotal };
}
