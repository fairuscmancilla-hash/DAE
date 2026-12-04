import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import ProductCard from "../components/ProductCard/index.js";
import { AuthProvider } from "../context/AuthContext.jsx";
import { CartProvider, useCart } from "../context/CartContext.jsx";
import { AUTH_STORAGE_KEY } from "../lib/authStorage.js";
import { CART_STORAGE_KEY } from "../lib/cart.js";
import ShopHeader from "../components/ShopHeader.jsx";

const product = {
  id: 1,
  name: "Café molido",
  price: "12.50",
  stock: 3,
  image_url: "/media/coffee.png",
  category: { id: 1, name: "Drinks" },
};

function CartHarness() {
  const { itemCount, addItem } = useCart();
  return (
    <div>
      <span>Unidades: {itemCount}</span>
      <button onClick={() => addItem(product, 2)}>Agregar dos</button>
    </div>
  );
}

beforeEach(() => {
  window.localStorage.clear();
});

describe("shared cart", () => {
  it("keeps the same state for every consumer and survives a remount", () => {
    const first = render(
      <CartProvider>
        <CartHarness />
      </CartProvider>,
    );

    fireEvent.click(screen.getByText("Agregar dos"));
    expect(screen.getByText("Unidades: 2")).toBeInTheDocument();
    expect(window.localStorage.getItem(CART_STORAGE_KEY)).toContain("Café molido");

    first.unmount();
    render(
      <CartProvider>
        <CartHarness />
      </CartProvider>,
    );
    expect(screen.getByText("Unidades: 2")).toBeInTheDocument();
  });
});

describe("store header", () => {
  it("shows the identity and the cart counter from the persisted session", () => {
    window.localStorage.setItem(
      AUTH_STORAGE_KEY,
      JSON.stringify({
        access: "access-abc",
        refresh: "refresh-abc",
        user: { id: 1, username: "cliente1", full_name: "Cliente Uno" },
      }),
    );
    window.localStorage.setItem(
      CART_STORAGE_KEY,
      JSON.stringify([{ ...product, quantity: 2, category: "Drinks" }]),
    );

    render(
      <AuthProvider>
        <CartProvider>
          <ShopHeader routeName="catalog" navigate={vi.fn()} />
        </CartProvider>
      </AuthProvider>,
    );

    expect(screen.getByText(/Cliente Uno/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Carrito, 2 unidad/ })).toBeInTheDocument();
    expect(screen.getByText("Salir")).toBeInTheDocument();
  });
});

describe("product card actions", () => {
  it("reports view and add without losing the Lab 13 actions", () => {
    const onView = vi.fn();
    const onAdd = vi.fn();
    const onEdit = vi.fn();
    const onDelete = vi.fn();

    render(
      <ProductCard
        product={product}
        onView={onView}
        onAdd={onAdd}
        onEdit={onEdit}
        onDelete={onDelete}
      />,
    );

    fireEvent.click(screen.getByText("Ver detalle"));
    fireEvent.click(screen.getByText("Agregar"));
    expect(onView).toHaveBeenCalledWith(product);
    expect(onAdd).toHaveBeenCalledWith(product);
    expect(screen.getByText("Editar")).toBeInTheDocument();
    expect(screen.getByText("Eliminar")).toBeInTheDocument();
  });
});
