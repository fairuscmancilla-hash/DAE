import { createContext, useCallback, useContext, useEffect, useMemo, useReducer } from "react";

import { cartReducer, cartTotals, readCart, writeCart } from "../lib/cart.js";

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [items, dispatch] = useReducer(cartReducer, undefined, readCart);

  useEffect(() => {
    writeCart(items);
  }, [items]);

  const addItem = useCallback((product, quantity = 1) => {
    dispatch({ type: "add", product, quantity });
  }, []);

  const updateQuantity = useCallback((id, quantity) => {
    dispatch({ type: "setQuantity", id, quantity });
  }, []);

  const removeItem = useCallback((id) => {
    dispatch({ type: "remove", id });
  }, []);

  const clearCart = useCallback(() => {
    dispatch({ type: "clear" });
  }, []);

  const totals = useMemo(() => cartTotals(items), [items]);

  const value = useMemo(
    () => ({
      items,
      ...totals,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    }),
    [items, totals, addItem, updateQuantity, removeItem, clearCart],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const value = useContext(CartContext);
  if (!value) throw new Error("useCart debe usarse dentro de CartProvider");
  return value;
}
