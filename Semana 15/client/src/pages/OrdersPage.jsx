import { useEffect, useState } from "react";

import Button from "../components/Button.jsx";
import { formatMoney } from "../lib/money.js";
import { describeApiError, orderService } from "../services/index.js";

function normalizeOrders(payload) {
  if (Array.isArray(payload)) return payload;
  return payload?.results || [];
}

export default function OrdersPage({ onNavigate }) {
  const [orders, setOrders] = useState([]);
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState(null);

  function load() {
    setStatus("loading");
    setError(null);
    orderService.list().then(
      (data) => {
        setOrders(normalizeOrders(data));
        setStatus("ready");
      },
      (err) => {
        setError(describeApiError(err));
        setStatus("error");
      },
    );
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <section className="section orders-page" aria-labelledby="orders-title">
      <div className="section__heading">
        <div>
          <h2 id="orders-title">Mis pedidos</h2>
          <p>Solo se muestran los pedidos del usuario autenticado.</p>
        </div>
        <Button variant="secondary" onClick={load}>
          Actualizar
        </Button>
      </div>

      {status === "loading" && <p role="status">Cargando pedidos…</p>}
      {status === "error" && (
        <div className="api-error" role="alert">
          {error}
        </div>
      )}

      {status === "ready" && orders.length === 0 && (
        <div className="shop-empty">
          <h3>Todavía no tienes pedidos</h3>
          <p>Confirma un carrito y aparecerá aquí con el total calculado por el servidor.</p>
          <Button variant="primary" onClick={() => onNavigate("catalog")}>
            Ir al catálogo
          </Button>
        </div>
      )}

      {status === "ready" && orders.length > 0 && (
        <div className="order-list">
          {orders.map((order) => (
            <article className="order-card" key={order.id}>
              <header className="order-card__header">
                <div>
                  <h3>Pedido #{order.id}</h3>
                  <p>{new Date(order.created_at).toLocaleString("es-PE")}</p>
                </div>
                <span className={`order-status order-status--${order.status}`}>
                  {order.status_label || order.status}
                </span>
              </header>

              <ul className="order-card__items">
                {order.items?.map((item) => (
                  <li key={item.id}>
                    <span>
                      {item.quantity} × {item.product_name}
                    </span>
                    <strong>{formatMoney(item.subtotal)}</strong>
                  </li>
                ))}
              </ul>

              <footer className="order-card__footer">
                <span>{order.item_count} unidad(es)</span>
                <strong>{formatMoney(order.total)}</strong>
              </footer>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
