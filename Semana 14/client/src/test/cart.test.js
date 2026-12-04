import { beforeEach, describe, expect, it } from "vitest";

import {
  CART_STORAGE_KEY,
  cartReducer,
  cartTotals,
  readCart,
  writeCart,
} from "../lib/cart.js";

const coffee = {
  id: 1,
  name: "Café molido",
  price: "12.50",
  stock: 3,
  category: { name: "Drinks" },
  image_url: "/media/coffee.png",
};

const tea = { id: 2, name: "Té verde", price: "4.25", stock: 1 };

beforeEach(() => {
  window.localStorage.clear();
});

describe("cart reducer", () => {
  it("adds a product and caps it at the available stock", () => {
    const once = cartReducer([], { type: "add", product: coffee, quantity: 1 });
    const twice = cartReducer(once, { type: "add", product: coffee, quantity: 5 });

    expect(twice).toHaveLength(1);
    expect(twice[0].quantity).toBe(3);
    expect(twice[0].price).toBe("12.50");
    expect(twice[0].category).toBe("Drinks");
  });

  it("ignores products with no stock and updates a stored snapshot", () => {
    expect(
      cartReducer([], { type: "add", product: { ...coffee, stock: 0 }, quantity: 1 }),
    ).toEqual([]);

    const older = cartReducer([], { type: "add", product: coffee, quantity: 1 });
    const updated = cartReducer(older, {
      type: "add",
      product: { ...coffee, price: "13.90", stock: 9 },
      quantity: 1,
    });

    expect(updated[0].price).toBe("13.90");
    expect(updated[0].stock).toBe(9);
    expect(updated[0].quantity).toBe(2);
  });

  it("changes quantity, removes at zero and clears the cart", () => {
    const items = [
      { ...coffee, quantity: 2 },
      { ...tea, quantity: 1 },
    ];

    const capped = cartReducer(items, { type: "setQuantity", id: 1, quantity: 8 });
    expect(capped[0].quantity).toBe(3);

    const removed = cartReducer(capped, { type: "setQuantity", id: 2, quantity: 0 });
    expect(removed).toHaveLength(1);

    expect(cartReducer(removed, { type: "clear" })).toEqual([]);
  });

  it("calculates units and a two-decimal subtotal", () => {
    const items = [
      { ...coffee, quantity: 2 },
      { ...tea, quantity: 1 },
    ];
    expect(cartTotals(items)).toEqual({ itemCount: 3, subtotal: 29.25 });
  });

  it("persists and restores the cart, dropping invalid lines", () => {
    writeCart([
      { ...coffee, quantity: 2 },
      { ...tea, quantity: 0 },
      { id: null, name: "Basura", quantity: 1 },
    ]);

    expect(window.localStorage.getItem(CART_STORAGE_KEY)).toContain("Café molido");
    expect(readCart()).toEqual([
      {
        id: 1,
        name: "Café molido",
        price: "12.50",
        image_url: "/media/coffee.png",
        stock: 3,
        category: "Drinks",
        quantity: 2,
      },
    ]);
  });

  it("survives corrupted local storage", () => {
    window.localStorage.setItem(CART_STORAGE_KEY, "{not-json");
    expect(readCart()).toEqual([]);
  });
});
