# Cliente — Laboratorio 14

Cliente React + Vite de la tienda acumulada. Consume la API de Django en `http://127.0.0.1:8003`.

## Arranque

```powershell
cd "Semana 14/client"
npm install
Copy-Item .env.example .env.local
npm run dev -- --host 127.0.0.1 --port 5175
```

`.env.local` debe apuntar a la API:

```dotenv
VITE_API_BASE_URL=http://127.0.0.1:8003
```

Abrir `http://127.0.0.1:5175/#/catalog`.

## Arquitectura

### Identidad

- `src/context/AuthContext.jsx`: estado `{token, user}`, login, logout y evento de sesión no autorizada.
- `src/lib/authStorage.js`: persistencia en `localStorage` con clave `dae14.auth`.
- `src/services/apiClient.js`: interceptor que agrega `Authorization: Token <token>` en cada petición.
- `src/services/authService.js`: `login`, `logout`, `me`.
- `src/pages/LoginPage.jsx`: formulario controlado y mensaje de error.

### Carrito

- `src/context/CartContext.jsx`: `useReducer` con `add`, `setQuantity`, `remove` y `clear`.
- `src/lib/cart.js`: reducer, totales y persistencia en `localStorage` con clave `dae14.cart`.
- `src/components/ShopHeader.jsx`: contador visible en todas las pantallas, nombre del usuario y salida.
- `src/pages/CartPage.jsx`: detalle, cantidades, total referencial y confirmación del pedido.

El total del carrito es una estimación local. Al confirmar, el servidor vuelve a leer precios y stock; el valor definitivo es el que devuelve la API.

## Rutas

| Hash | Pantalla |
|------|----------|
| `#/catalog` | Catálogo y filtro por categoría |
| `#/product/<id>` | Detalle del producto |
| `#/cart` | Carrito compartido y persistente |
| `#/login?next=cart` | Ingreso conservando el destino |
| `#/orders` | Mis pedidos (protegida en cliente y servidor) |
| `#/home`, `#/questions`, `#/new`, `#/product-new` | Labs 11–13 acumulados |

## Flujo de compra

1. El catálogo agrega productos al carrito.
2. El carrito se comparte entre pantallas y sobrevive a la recarga.
3. Si no hay sesión, “Ingresar para confirmar” lleva al login sin perder el carrito.
4. Al confirmar, se envían solo `product_id` y `quantity`.
5. El servidor calcula el total y descuenta stock.
6. La pantalla “Mis pedidos” muestra solo los pedidos del usuario.
7. Si la API responde `409`, el carrito no se borra y se muestra el error.

## Pruebas

```powershell
npm test
npm run build
```

Resultado: **12 archivos, 43 pruebas, OK** y build correcto. Salidas en `../evidencias/pruebas-cliente.txt` y `../evidencias/build-cliente.txt`.

## Evidencias

Las capturas del flujo están en `../evidencias/capturas/`. La explicación completa, decisiones y tabla de piezas está en `../ENTREGABLE.md`.
