# Semana 15 — Seguridad en una aplicación de comercio electrónico

Laboratorio 15 de DAE. Parte del proyecto de la Semana 14 y agrega seguridad a la tienda.

## Cambios principales

- **JWT** con `djangorestframework-simplejwt`: obtención (`/api/auth/token/`), refresco (`/api/auth/token/refresh/`) y login compatible (`/api/auth/login/`).
- **Permisos por recurso**: catálogo público para lectura; mutaciones de catálogo solo `is_staff`; pedidos solo autenticados y filtrados por dueño.
- **Cliente React**: token en `authStorage` + interceptor Axios con `Authorization: Bearer ...`, refresco automático ante 401 y cierre de sesión si falla el refresco.
- **Servidor como fuente de verdad**: el total del pedido se recalcula con precios de BD; el cliente no puede fijar `total`/`price`.
- **Variables de entorno**: `DJANGO_SECRET_KEY`, `CORS_ALLOWED_ORIGINS`, `VITE_API_BASE_URL`.

## Ejecución

### Servidor

```powershell
cd server
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
python manage.py migrate
python manage.py runserver 127.0.0.1:8003
```

### Cliente

```powershell
cd client
npm install
copy .env.example .env.local
npm run dev
```

## Verificación rápida

- Sin token: `GET /api/orders/` -> `401`.
- Con token: `GET /api/orders/` -> `200`.
- Cliente con token expirado: interceptor intenta refresh; si falla, redirige a login.
- Pedido ajeno: `GET /api/orders/:id/` de otro usuario -> `404`.
- Total manipulado: el servidor ignora total enviado y recalcula desde BD.

## Entregables

- `ENTREGABLE.md`: desarrollo, evidencias descritas, auditoría y conclusiones.
- `server/.env.example`, `client/.env.example`: variables requeridas sin secretos.
