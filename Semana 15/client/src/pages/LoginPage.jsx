import { useState } from "react";
import { toast } from "sonner";

import Button from "../components/Button.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useCart } from "../context/CartContext.jsx";
import { describeApiError } from "../services/index.js";

export default function LoginPage({ onNavigate, next }) {
  const { isAuthenticated, user, login, logout } = useAuth();
  const { clearCart } = useCart();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const signedIn = await login(username.trim(), password);
      toast.success(`Bienvenido, ${signedIn.full_name || signedIn.username}`);
      onNavigate(next || "catalog");
    } catch (err) {
      setError(describeApiError(err));
    } finally {
      setSubmitting(false);
    }
  }

  if (isAuthenticated) {
    return (
      <section className="section login-page" aria-labelledby="session-title">
        <div className="login-card">
          <h2 id="session-title">Sesión activa</h2>
          <p>
            Ya ingresaste como <strong>{user.full_name || user.username}</strong>. La
            identidad se conserva al recargar la página.
          </p>
          <div className="login-card__actions">
            <Button variant="primary" onClick={() => onNavigate(next || "catalog")}>
              Continuar
            </Button>
            <Button
              variant="secondary"
              onClick={async () => {
                await logout();
                clearCart();
                toast.success("Sesión cerrada");
                onNavigate("catalog");
              }}
            >
              Cerrar sesión
            </Button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="section login-page" aria-labelledby="login-title">
      <div className="login-card">
        <h2 id="login-title">Ingresar a la tienda</h2>
        <p>
          El servidor entrega un token y el cliente lo envía en cada petición. Las
          cuentas de práctica se crean con <code>seed_shop_users</code>.
        </p>

        <form className="login-form" onSubmit={submit} noValidate>
          <label>
            Usuario
            <input
              autoComplete="username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              required
            />
          </label>
          <label>
            Contraseña
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </label>

          {error && (
            <div className="api-error api-error--form" role="alert">
              {error}
            </div>
          )}

          <Button type="submit" variant="primary" disabled={submitting}>
            {submitting ? "Ingresando…" : "Ingresar"}
          </Button>
        </form>

        {next === "orders" && (
          <p className="login-card__note">
            Inicia sesión para ver únicamente tus pedidos.
          </p>
        )}
        {next === "cart" && (
          <p className="login-card__note">
            Inicia sesión para confirmar el carrito a tu nombre.
          </p>
        )}
      </div>
    </section>
  );
}
