import { useState } from "react";
import { toast } from "sonner";

import Button from "../components/Button.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useCart } from "../context/CartContext.jsx";
import { formatMoney } from "../lib/money.js";
import { describeApiError, orderService } from "../services/index.js";

export default function CartPage({ onNavigate }) {
  const { items, itemCount, subtotal, updateQuantity, removeItem, clearCart } = useCart();
  const { isAuthenticated, user } = useAuth();
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function confirmOrder() {
    setError(null);
    if (!isAuthenticated) {
      onNavigate("login", { next: "cart" });
      return;
    }

    setSubmitting(true);
    try {
      const order = await orderService.create(items);
      clearCart();
      toast.success(`Pedido #${order.id} confirmado`, {
        description: `Total confirmado por el servidor: ${formatMoney(order.total)}`,
      });
      onNavigate("orders");
    } catch (err) {
      setError(describeApiError(err));
    } finally {
      setSubmitting(false);
    }
  }

  if (items.length === 0) {
    return (
      <section className="section shop-empty" aria-labelledby="cart-empty-title">
        <h2 id="cart-empty-title">Tu carrito está vacío</h2>
        <p>Agrega productos desde el catálogo; el carrito se conserva al recargar.</p>
        <Button variant="primary" onClick={() => onNavigate("catalog")}>
          Ir al catálogo
        </Button>
      </section>
    );
  }

  return (
    <section className="section cart-page" aria-labelledby="cart-title">
      <div className="section__heading">
        <div>
          <h2 id="cart-title">Carrito</h2>
          <p>
            {itemCount} unidad(es) en el carrito compartido
            {user ? ` · sesión de ${user.full_name || user.username}` : " · aún sin ingresar"}
          </p>
        </div>
        <Button variant="ghost" onClick={clearCart}>
          Vaciar carrito
        </Button>
      </div>

      {error && (
        <div className="api-error" role="alert">
          {error}
        </div>
      )}

      <div className="cart-layout">
        <ul className="cart-lines">
          {items.map((item) => (
            <li className="cart-line" key={item.id}>
              <img src={item.image_url} alt="" />
              <div className="cart-line__body">
                <h3>{item.name}</h3>
                <p>
                  {formatMoney(item.price)} · {item.stock} disponibles
                </p>
                <label className="shop-quantity">
                  Cantidad
                  <input
                    type="number"
                    min="1"
                    max={item.stock}
                    value={item.quantity}
                    aria-label={`Cantidad de ${item.name}`}
                    onChange={(event) => updateQuantity(item.id, event.target.value)}
                  />
                </label>
              </div>
              <div className="cart-line__side">
                <strong>{formatMoney(Number(item.price) * item.quantity)}</strong>
                <button
                  type="button"
                  className="link-button"
                  onClick={() => removeItem(item.id)}
                >
                  Quitar
                </button>
              </div>
            </li>
          ))}
        </ul>

        <aside className="cart-summary" aria-labelledby="cart-summary-title">
          <h3 id="cart-summary-title">Resumen</h3>
          <p className="cart-summary__row">
            <span>Unidades</span>
            <strong>{itemCount}</strong>
          </p>
          <p className="cart-summary__row cart-summary__total">
            <span>Total referencial</span>
            <strong>{formatMoney(subtotal)}</strong>
          </p>
          <p className="cart-summary__note">
            Al confirmar, el servidor vuelve a leer precios y stock. Si una unidad ya
            no está disponible, responde 409 y no crea el pedido.
          </p>
          <Button
            variant="primary"
            onClick={confirmOrder}
            disabled={submitting}
            className="cart-summary__button"
          >
            {submitting
              ? "Confirmando…"
              : isAuthenticated
                ? "Confirmar pedido"
                : "Ingresar para confirmar"}
          </Button>
          {!isAuthenticated && (
            <p className="cart-summary__note">
              Puedes armar el carrito sin sesión. El pedido se guarda a tu nombre
              cuando ingresas.
            </p>
          )}
        </aside>
      </div>
    </section>
  );
}
