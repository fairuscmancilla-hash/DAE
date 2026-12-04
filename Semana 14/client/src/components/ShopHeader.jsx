import { useState } from "react";
import { LogOut, Package, ShoppingCart, UserRound } from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "../context/AuthContext.jsx";
import { useCart } from "../context/CartContext.jsx";

export default function ShopHeader({ routeName, navigate }) {
  const { isAuthenticated, user, logout } = useAuth();
  const { itemCount, clearCart } = useCart();
  const [leaving, setLeaving] = useState(false);

  async function handleLogout() {
    setLeaving(true);
    try {
      await logout();
      clearCart();
      toast.success("Sesión cerrada", {
        description: "El carrito local también se vació.",
      });
      navigate("catalog");
    } finally {
      setLeaving(false);
    }
  }

  return (
    <header className="shop-header">
      <button className="shop-header__brand" type="button" onClick={() => navigate("catalog")}>
        DAE <span>Tienda</span>
      </button>

      <nav className="shop-header__nav" aria-label="Navegación de la tienda">
        <button
          type="button"
          className={routeName === "catalog" || routeName === "product" ? "is-active" : ""}
          aria-current={routeName === "catalog" || routeName === "product" ? "page" : undefined}
          onClick={() => navigate("catalog")}
        >
          Catálogo
        </button>
        <button
          type="button"
          className={routeName === "orders" ? "is-active" : ""}
          aria-current={routeName === "orders" ? "page" : undefined}
          onClick={() => navigate("orders")}
        >
          <Package size={16} aria-hidden="true" />
          Mis pedidos
        </button>
      </nav>

      <div className="shop-header__session">
        <button
          type="button"
          className={`shop-cart-link ${routeName === "cart" ? "is-active" : ""}`}
          aria-current={routeName === "cart" ? "page" : undefined}
          aria-label={`Carrito, ${itemCount} unidad(es)`}
          onClick={() => navigate("cart")}
        >
          <ShoppingCart size={18} aria-hidden="true" />
          Carrito
          <span className="shop-cart-count">{itemCount}</span>
        </button>

        {isAuthenticated ? (
          <>
            <span className="shop-header__user">
              <UserRound size={16} aria-hidden="true" />
              Hola, <strong>{user.full_name || user.username}</strong>
            </span>
            <button
              type="button"
              className="shop-header__logout"
              onClick={handleLogout}
              disabled={leaving}
            >
              <LogOut size={15} aria-hidden="true" />
              {leaving ? "Saliendo…" : "Salir"}
            </button>
          </>
        ) : (
          <button
            type="button"
            className={`shop-header__login ${routeName === "login" ? "is-active" : ""}`}
            onClick={() => navigate("login")}
          >
            <UserRound size={16} aria-hidden="true" />
            Ingresar
          </button>
        )}
      </div>
    </header>
  );
}
