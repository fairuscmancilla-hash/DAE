import { formatMoney } from "../../lib/money.js";

export default function ProductCard({ product, onView, onAdd, onEdit, onDelete }) {
  const hasActions = Boolean(onView || onAdd || onEdit || onDelete);

  return (
    <article className="product-card">
      <img src={product.image_url || product.image} alt={product.name} loading="lazy" />
      <div className="product-card__body">
        <span className="product-card__category">{product.category?.name}</span>
        <h3>{product.name}</h3>
        <p>{product.description}</p>
        <div className="product-card__meta">
          <strong>{formatMoney(product.price)}</strong>
          <span>{product.stock} und.</span>
        </div>
        {hasActions && (
          <div className="product-card__actions">
            {onView && (
              <button className="btn btn-secondary btn-sm" onClick={() => onView(product)}>
                Ver detalle
              </button>
            )}
            {onAdd && (
              <button
                className="btn btn-primary btn-sm"
                onClick={() => onAdd(product)}
                disabled={Number(product.stock) <= 0}
              >
                {Number(product.stock) > 0 ? "Agregar" : "Agotado"}
              </button>
            )}
            {onEdit && (
              <button className="btn btn-secondary btn-sm" onClick={() => onEdit(product)}>
                Editar
              </button>
            )}
            {onDelete && (
              <button className="btn btn-danger btn-sm" onClick={() => onDelete(product)}>
                Eliminar
              </button>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
