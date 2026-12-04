# Semana 14 — Tienda con ingreso, carrito y pedidos

Laboratorio acumulado de **Desarrollo de Aplicaciones Empresariales**. Extiende el catálogo de la Semana 13 con autenticación por token, carrito compartido y creación de pedidos.

## Estructura

```text
Semana 14/
├── server/       Django + Django REST Framework (API en el puerto 8003)
├── client/       React + Vite (cliente en el puerto 5175)
├── evidencias/   Pruebas, respuestas REST y capturas del flujo
├── ENTREGABLE.md
└── ENTREGABLE.docx
```

## Arranque rápido

### 1. Servidor

```powershell
cd "Semana 14/server"
python -m venv .venv
& .venv/Scripts/python.exe -m pip install -r requirements.txt
& .venv/Scripts/python.exe manage.py migrate
$env:DAE_ADMIN_PASSWORD = "<contraseña local del admin>"
& .venv/Scripts/python.exe manage.py seed_catalog
$env:DAE_DEMO_PASSWORD = "<contraseña definida en clase>"
& .venv/Scripts/python.exe manage.py seed_shop_users
& .venv/Scripts/python.exe manage.py runserver 127.0.0.1:8003 --noreload
```

Ninguna contraseña se escribe en el repositorio: `seed_catalog` toma la del administrador local (`admin`) de `DAE_ADMIN_PASSWORD` o `--admin-password`, y `seed_shop_users` toma la de `cliente1`/`cliente2` de `DAE_DEMO_PASSWORD`. La base de datos no se versiona.

### 2. Cliente

En otra terminal:

```powershell
cd "Semana 14/client"
npm install
Copy-Item .env.example .env.local
npm run dev -- --host 127.0.0.1 --port 5175
```

Abrir `http://127.0.0.1:5175/#/catalog`.

## Rutas de la tienda

| Hash | Pantalla |
|------|----------|
| `#/catalog` | Catálogo con filtro y botón de agregar al carrito |
| `#/product/<id>` | Detalle del producto |
| `#/cart` | Carrito, cantidades, total provisional y confirmación |
| `#/login` | Ingreso con usuario y contraseña |
| `#/orders` | Pedidos del usuario autenticado |
| `#/home`, `#/questions`, `#/new`, `#/product-new` | Laboratorios 11–13 acumulados |

## Qué se agregó en esta semana

- Apps `accounts` y `orders` en el servidor.
- `Order` y `OrderItem`, con migración y administrador en línea.
- Login/logout/me con `TokenAuthentication` de DRF.
- Servicio de ingreso y `AuthProvider` en React.
- `CartProvider` con operaciones de carrito y persistencia en `localStorage`.
- Pantallas de detalle, carrito, ingreso y mis pedidos.
- Precio, total, stock y usuario calculados en el servidor.
- Rechazo `409` cuando no hay stock, con rollback completo.
- Pruebas de servidor, cliente, build y recorrido E2E.

## Documentación y evidencias

- `ENTREGABLE.md`: explicación completa, decisiones, tablas y resultados.
- `server/README.md`: arranque y contrato del servidor.
- `client/README.md`: arranque y arquitectura del cliente.
- `evidencias/README.md`: índice de capturas y salidas de pruebas.
- `evidencias/api-auth.txt`: respuestas REST de ingreso válido, inválido y `401`.
- `evidencias/playwright-e2e.txt`: recorrido completo del flujo de compra.
- `evidencias/ultima-unidad.txt`: caso de dos pedidos con stock 1.

## Resultados

- Servidor: **85 pruebas, OK**.
- Cliente: **12 archivos, 43 pruebas, OK**.
- Build de Vite: correcto.
- E2E: catálogo, persistencia del carrito, login, pedido `201` y evidencia en el admin.
- Última unidad: primer pedido `201`, segundo `409`, stock final `0`.
