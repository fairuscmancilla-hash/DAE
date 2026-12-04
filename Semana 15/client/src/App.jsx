import { useEffect, useMemo, useState } from "react";
import { Heart, HeartCrack } from "lucide-react";
import { Toaster, toast } from "sonner";

import {
  Button,
  Footer,
  Hero,
  MovieList,
  PremieresSection,
  QuestionForm,
  QuestionsPage,
  SearchBar,
  ShopHeader,
} from "./components/index.js";
import { AuthProvider, useAuth } from "./context/AuthContext.jsx";
import { CartProvider } from "./context/CartContext.jsx";
import { contact, links } from "./data/movies.js";
import { billboardPayload } from "./data/billboard.js";
import useDebounce from "./hooks/useDebounce.js";
import { useHashRoute } from "./hooks/useHashRoute.js";
import { adaptMovies } from "./lib/movieAdapter.js";
import { readFavorites, writeFavorites } from "./lib/storage.js";
import CartPage from "./pages/CartPage.jsx";
import CatalogPage from "./pages/CatalogPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import OrdersPage from "./pages/OrdersPage.jsx";
import ProductDetailPage from "./pages/ProductDetailPage.jsx";
import ProductFormPage from "./pages/ProductFormPage.jsx";

export function StoreApp() {
  const [route, navigate] = useHashRoute();
  const { isAuthenticated, user } = useAuth();
  const movies = useMemo(() => adaptMovies(billboardPayload.peliculas), []);
  const [favorites, setFavorites] = useState(readFavorites);
  const [query, setQuery] = useState("");
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const debouncedQuery = useDebounce(query, 300);
  const hasFilters = query.trim() !== "" || onlyFavorites;
  const favoriteCount = favorites.length;

  useEffect(() => {
    writeFavorites(favorites);
  }, [favorites]);

  useEffect(() => {
    const onUnauthorized = () => navigate("login");
    window.addEventListener("dae15:unauthorized", onUnauthorized);
    return () => window.removeEventListener("dae15:unauthorized", onUnauthorized);
  }, [navigate]);

  const visibleMovies = useMemo(() => {
    const needle = debouncedQuery.trim().toLowerCase();

    return movies.filter((movie) => {
      const matchesText =
        needle === "" ||
        [movie.title, movie.synopsis, movie.classification].some((value) =>
          value.toLowerCase().includes(needle),
        );
      const matchesFavorites = !onlyFavorites || favorites.includes(movie.id);

      return matchesText && matchesFavorites;
    });
  }, [debouncedQuery, favorites, movies, onlyFavorites]);

  function toggleFavorite(id) {
    const movie = movies.find((item) => item.id === id);
    const wasFavorite = favorites.includes(id);

    setFavorites((current) =>
      wasFavorite
        ? current.filter((favoriteId) => favoriteId !== id)
        : [...current, id],
    );

    toast.success(wasFavorite ? "Quitada de favoritas" : "Agregada a favoritas", {
      description: movie?.title,
      icon: wasFavorite ? <HeartCrack size={18} /> : <Heart size={18} />,
    });
  }

  function clearFilters() {
    setQuery("");
    setOnlyFavorites(false);
  }

  const featured = movies[0];
  const routeName = route.name;
  const canManage = Boolean(user?.is_staff);

  return (
    <>
      <ShopHeader routeName={routeName} navigate={navigate} />
      <main>
        {routeName === "catalog" && <CatalogPage onNavigate={navigate} />}

        {routeName === "product" && (
          <ProductDetailPage productId={route.params.id} onNavigate={navigate} />
        )}

        {routeName === "cart" && <CartPage onNavigate={navigate} />}

        {routeName === "login" && (
          <LoginPage onNavigate={navigate} next={route.params.next} />
        )}

        {routeName === "orders" &&
          (isAuthenticated ? (
            <OrdersPage onNavigate={navigate} />
          ) : (
            <LoginPage onNavigate={navigate} next="orders" />
          ))}

        {(routeName === "product-new" || routeName === "product-edit") &&
          (canManage ? (
            <ProductFormPage
              editingId={routeName === "product-edit" ? route.params.id : null}
              onNavigate={navigate}
            />
          ) : (
            <section className="section shop-empty">
              <h2>Administración del catálogo</h2>
              <p>Esta pantalla requiere una cuenta con permisos de personal.</p>
              <Button variant="secondary" onClick={() => navigate("catalog")}>
                Volver al catálogo
              </Button>
            </section>
          ))}

        {routeName === "questions" && <QuestionsPage onNavigate={navigate} />}
        {routeName === "new" && <QuestionForm onNavigate={navigate} />}

        {routeName === "home" && (
          <>
            <Hero
              movie={featured}
              isFavorite={favorites.includes(featured.id)}
              onToggleFavorite={toggleFavorite}
              onClearFilters={clearFilters}
              hasFilters={hasFilters}
            />

            <section id="cartelera" className="section" aria-labelledby="cartelera-titulo">
              <div className="section__heading">
                <h2 id="cartelera-titulo">Cartelera</h2>
                <p>{movies.length} películas en cartelera</p>
              </div>

              <div className="toolbar">
                <SearchBar
                  value={query}
                  onChange={setQuery}
                  onClear={() => setQuery("")}
                  resultCount={visibleMovies.length}
                  totalCount={movies.length}
                />
                <Button
                  variant={onlyFavorites ? "primary" : "ghost"}
                  onClick={() => setOnlyFavorites((current) => !current)}
                  aria-pressed={onlyFavorites}
                >
                  {onlyFavorites ? "★" : "☆"} Solo favoritas ({favoriteCount})
                </Button>
              </div>

              {visibleMovies.length > 0 ? (
                <MovieList
                  movies={visibleMovies}
                  favorites={favorites}
                  onToggleFavorite={toggleFavorite}
                />
              ) : (
                <div className="empty-state">
                  <p>
                    {onlyFavorites
                      ? "Todavía no tienes películas favoritas."
                      : "No hay películas que coincidan con la búsqueda."}
                  </p>
                  <Button variant="secondary" onClick={clearFilters}>
                    Limpiar filtros
                  </Button>
                </div>
              )}
            </section>

            <PremieresSection />
          </>
        )}
      </main>

      <nav className="lab-switcher" aria-label="Laboratorios anteriores">
        <span>Laboratorios anteriores:</span>
        <button type="button" onClick={() => navigate("home")}>
          Cartelera (Lab 11)
        </button>
        <button type="button" onClick={() => navigate("questions")}>
          Preguntas API (Lab 12)
        </button>
        {canManage && (
          <button type="button" onClick={() => navigate("product-new")}>
            Nuevo producto (Lab 13)
          </button>
        )}
      </nav>

      <Footer contact={contact} links={links} />
      <Toaster position="top-right" richColors closeButton />
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <StoreApp />
      </CartProvider>
    </AuthProvider>
  );
}
