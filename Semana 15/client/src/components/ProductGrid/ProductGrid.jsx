import ProductCard from "../ProductCard/index.js";

export default function ProductGrid({ products, onView, onAdd, onEdit, onDelete }) {
  return (
    <div className="product-grid">
      {products.map((product) => (
        <ProductCard
          key={product.id}
          product={product}
          onView={onView}
          onAdd={onAdd}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}
    </div>
  );
}
