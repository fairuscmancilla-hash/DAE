import { toast } from "sonner";

import Button from "../components/Button.jsx";
import CatalogError from "../components/CatalogError/index.js";
import CatalogSkeleton from "../components/CatalogSkeleton/index.js";
import CategoryFilter from "../components/CategoryFilter/index.js";
import ProductGrid from "../components/ProductGrid/index.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useCart } from "../context/CartContext.jsx";
import useCatalog from "../hooks/useCatalog.js";
import { describeApiError } from "../services/index.js";

export default function CatalogPage({ onNavigate }) {
  const {
    status,
    categories,
    error,
    visibleProducts,
    selectedCategory,
    selectCategory,
    reload,
    removeProduct,
  } = useCatalog();
  const { user } = useAuth();
  const { addItem } = useCart();
  const canManage = Boolean(user?.is_staff);

  async function handleDelete(product) {
    if (!window.confirm(`¿Eliminar "${product.name}"?`)) return;
    try {
      await removeProduct(product.id);
    } catch (err) {
      window.alert(describeApiError(err));
    }
  }

  function handleAdd(product) {
    if (Number(product.stock) <= 0) return;
    addItem(product, 1);
    toast.success("Agregado al carrito", { description: product.name });
  }

  return (
    <section className="section catalog-page" aria-labelledby="catalog-title">
      <div className="section__heading">
        <div>
          <h2 id="catalog-title">Catálogo de productos</h2>
          <p>
            Datos de Django REST Framework · el carrito se comparte entre pantallas y
            sobrevive a las recargas
          </p>
        </div>
        {canManage && (
          <Button variant="primary" onClick={() => onNavigate("product-new")}>
            + Nuevo producto
          </Button>
        )}
      </div>

      {status === "loading" && <CatalogSkeleton />}
      {status === "error" && <CatalogError message={describeApiError(error)} onRetry={reload} />}
      {status === "ready" && (
        <>
          <CategoryFilter
            categories={categories}
            selected={selectedCategory}
            onSelect={selectCategory}
          />
          <p className="catalog-count" role="status">
            {visibleProducts.length} producto(s) · precios y stock confirmados por el servidor
          </p>
          <ProductGrid
            products={visibleProducts}
            onView={(product) => onNavigate("product", { id: product.id })}
            onAdd={handleAdd}
            onEdit={canManage ? (product) => onNavigate("product-edit", { id: product.id }) : undefined}
            onDelete={canManage ? handleDelete : undefined}
          />
        </>
      )}
    </section>
  );
}
