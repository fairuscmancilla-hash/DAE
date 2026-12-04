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
copy .env.example .env          # settings.py lo carga al arrancar; pon tu propia DJANGO_SECRET_KEY y contraseñas
python manage.py migrate
python manage.py seed_catalog   # productos y admin (contraseña DAE_ADMIN_PASSWORD del .env)
python manage.py seed_shop_users  # cliente1 y cliente2 (DAE_DEMO_PASSWORD del .env)
python manage.py runserver 127.0.0.1:8003
```

> Apaga antes el servidor de la Semana 14 si sigue encendido: usa el mismo puerto 8003.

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

## Pruebas

```powershell
cd server; .venv\Scripts\python.exe manage.py test   # 94 pruebas
cd client; npm test                                    # 46 pruebas
```

## Entregables

- `ENTREGABLE.md` y `ENTREGABLE.docx`: desarrollo, evidencias reales, auditoría (16 comprobaciones) y conclusiones.
- `evidencias/`: salidas de la API, del navegador y de las pruebas, más capturas.
- `server/.env.example`, `client/.env.example`: variables requeridas sin secretos.
