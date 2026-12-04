import { useEffect, useState } from "react";
import { toast } from "sonner";

import Button from "../components/Button.jsx";
import { useCart } from "../context/CartContext.jsx";
import { formatMoney } from "../lib/money.js";
import { describeApiError, productService } from "../services/index.js";

export default function ProductDetailPage({ productId, onNavigate }) {
  const [product, setProduct] = useState(null);
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const { addItem } = useCart();

  useEffect(() => {
    let alive = true;
    setStatus("loading");
    productService.get(productId).then(
      (data) => {
        if (!alive) return;
        setProduct(data);
        setQuantity(1);
        setStatus("ready");
      },
      (err) => {
        if (!alive) return;
        setError(describeApiError(err));
        setStatus("error");
      },
    );
    return () => {
      alive = false;
    };
  }, [productId]);

  function changeQuantity(value) {
    setQuantity(value);
  }

  function addToCart() {
    const amount = Math.max(1, Math.min(Number(quantity) || 1, product.stock));
    addItem(product, amount);
    toast.success("Agregado al carrito", {
      description: `${amount} × ${product.name}`,
    });
  }

  if (status === "loading") {
    return (
      <section className="section shop-detail">
        <p role="status">Cargando producto…</p>
      </section>
    );
  }

  if (status === "error" || !product) {
    return (
      <section className="section shop-detail">
        <div className="api-error" role="alert">{error || "Producto no encontrado."}</div>
        <Button variant="secondary" onClick={() => onNavigate("catalog")}>
          Volver al catálogo
        </Button>
      </section>
    );
  }

  return (
    <section className="section shop-detail" aria-labelledby="product-detail-title">
      <div className="shop-detail__top">
        <Button variant="ghost" onClick={() => onNavigate("catalog")}>
          ← Volver al catálogo
        </Button>
        <Button variant="secondary" onClick={() => onNavigate("cart")}>
          Ver carrito
        </Button>
      </div>

      <article className="shop-detail__card">
        <img
          className="shop-detail__image"
          src={product.image_url || product.image}
          alt={product.name}
        />
        <div className="shop-detail__body">
          <span className="product-card__category">{product.category?.name}</span>
          <h2 id="product-detail-title">{product.name}</h2>
          <p className="shop-detail__description">{product.description}</p>
          <p className="shop-detail__price">{formatMoney(product.price)}</p>
          <p className="shop-detail__stock">
            {product.stock > 0
              ? `${product.stock} unidad(es) disponibles`
              : "Producto agotado"}
          </p>

          <label className="shop-quantity">
            Cantidad
            <input
              type="number"
              min="1"
              max={Math.max(1, product.stock)}
              value={quantity}
              onChange={(event) => changeQuantity(event.target.value)}
              disabled={product.stock <= 0}
            />
          </label>

          <Button
            variant="primary"
            onClick={addToCart}
            disabled={product.stock <= 0}
          >
            {product.stock > 0 ? "Agregar al carrito" : "Agotado"}
          </Button>
        </div>
      </article>
    </section>
  );
}
