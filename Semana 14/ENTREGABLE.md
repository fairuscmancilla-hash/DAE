# Laboratorio 14 — Componentes de una aplicación de comercio electrónico

**Estudiante:** Yajaira Mancilla  
**Modalidad:** trabajo individual  
**Curso:** Desarrollo de Aplicaciones Empresariales  
**Docente:** Michael Montgomery Rosell  
**Sección:** 4-C24-A  
**Repositorio:** `https://github.com/fairuscmancilla-hash/DAE.git`  
**Carpeta del laboratorio:** `Semana 14/`  
**API:** `http://127.0.0.1:8003`  
**Cliente:** `http://127.0.0.1:5175`

---

## Resumen

La entrega parte del proyecto acumulado de la Semana 13 y añade el flujo completo de una tienda:

- Autenticación con `TokenAuthentication` de Django REST Framework.
- Dos cuentas de prueba creadas con un comando de administración de Django y visibles en el administrador.
- Identidad y token conservados en el cliente, con la cabecera `Authorization: Token ...` en las peticiones protegidas.
- Carrito compartido entre catálogo, detalle, carrito y cabecera; se conserva en `localStorage` al recargar.
- Pedido creado en el servidor con precio, total, stock y usuario calculados en Django, nunca confiados al cliente.
- Respuesta `409 Conflict` cuando no hay existencias y rollback completo de la transacción.
- Pantallas de catálogo, detalle, carrito, ingreso y “Mis pedidos”, con selector para los laboratorios anteriores.

El resultado se verificó con pruebas automáticas, un recorrido E2E con Chrome y capturas reales.

### Registro de trabajo

La guía pide dejar constancia de quién hizo qué. Este laboratorio lo realizó una sola estudiante, por lo que todas las partes son de su autoría:

| Parte | Pasos de la guía | Responsable |
|-------|------------------|-------------|
| Modelos, migración y administrador de pedidos | 1–2 | Yajaira Mancilla |
| Ingreso por token, serializadores y usuarios de prueba | 3–4 | Yajaira Mancilla |
| Servicio, pantalla de ingreso e identidad en el cliente | 5–6 | Yajaira Mancilla |
| Rutas de la tienda y protección con `IsAuthenticated` | 7 | Yajaira Mancilla |
| Carrito compartido, persistencia y pantalla del carrito | 8–9 | Yajaira Mancilla |
| Creación de pedidos, «mis pedidos» y caso de la última unidad | 10–11 | Yajaira Mancilla |
| Pruebas, evidencias, entregable y repositorio | 12–13 | Yajaira Mancilla |

### Relación con la rúbrica

| Criterio de la rúbrica (5 pts c/u) | Dónde se evidencia |
|------------------------------------|--------------------|
| 1. Base de datos, rutas, vistas y plantillas de la tienda | Sección 1 y sección 4 (flujo completo) |
| 2. Punto de ingreso e identidad del usuario en el cliente | Sección 2 |
| 3. Carrito compartido y conservado entre recargas | Sección 3 |
| 4. Repositorio con la tienda y observaciones (dónde vive el carrito) | Secciones 4.4, 4.5, 6 y 7 |

---

## 1. Base de datos, rutas, vistas y plantillas (5 pts)

### 1.1 Modelos del pedido

Se añadió la app `orders` con dos modelos:

| Modelo | Campos principales | Propósito |
|--------|--------------------|-----------|
| `Order` | `user` (FK a usuario), `created_at`, `status`, `total` | Representa una compra confirmada por el servidor. |
| `OrderItem` | `order` (FK), `product` (FK con `PROTECT`), `quantity`, `unit_price` | Guarda cada línea y conserva el precio del momento de la compra. |

Código (`server/orders/models.py`):

```python
class Order(models.Model):
    """A purchase confirmed by the server for one user."""

    class Status(models.TextChoices):
        PENDING = "pending", "Pendiente"
        PAID = "paid", "Pagado"
        CANCELLED = "cancelled", "Cancelado"

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="orders"
    )
    created_at = models.DateTimeField(auto_now_add=True)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
    total = models.DecimalField(max_digits=12, decimal_places=2, default=0)


class OrderItem(models.Model):
    """The product name and unit price are copied when the order is created."""

    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items")
    product = models.ForeignKey(Product, on_delete=models.PROTECT, related_name="order_items")
    quantity = models.PositiveIntegerField()
    unit_price = models.DecimalField(max_digits=10, decimal_places=2)
```

`unit_price` se copia al crear la línea. Si el producto cambia de precio después, el pedido histórico conserva el valor original. `OrderItem.product` usa `on_delete=PROTECT` para no borrar productos que ya forman parte de un pedido.

La migración inicial quedó en `orders/migrations/0001_initial.py` y se aplicó con:

```powershell
& .venv/Scripts/python.exe manage.py migrate
```

### 1.2 Administrador

`orders/admin.py` registra ambos modelos. `OrderAdmin` incluye `OrderItemInline` como bloque de líneas dentro del formulario del pedido, además de `list_display`, `list_filter`, búsqueda y campos de solo lectura para fecha y total.

Código (`server/orders/admin.py`):

```python
class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    fields = ["product", "quantity", "unit_price"]
    readonly_fields = ["unit_price"]


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ["id", "user", "created_at", "status", "total"]
    list_filter = ["status", "created_at"]
    search_fields = ["user__username", "items__product__name"]
    readonly_fields = ["created_at", "total"]
    inlines = [OrderItemInline]
```

![Pedidos finales en el administrador](evidencias/capturas/11-admin-pedidos-final.png)

![Usuarios de prueba en el administrador](evidencias/capturas/12-admin-usuarios.png)

### 1.3 Rutas y vistas de la API

| Método | Ruta | Autenticación | Respuesta |
|--------|------|---------------|-----------|
| `POST` | `/api/auth/login/` | Pública | `200` con `token` y datos del usuario; `400` con credenciales inválidas. |
| `POST` | `/api/auth/logout/` | Token | `204`; elimina el token del servidor. |
| `GET` | `/api/auth/me/` | Token | Identidad actual. |
| `GET` | `/api/orders/` | Token | Solo los pedidos del usuario autenticado. |
| `POST` | `/api/orders/` | Token | Crea el pedido, calcula el total y descuenta stock. |
| `GET` | `/api/orders/<id>/` | Token | Detalle; devuelve `404` si el pedido es de otro usuario. |
| `GET` | `/api/catalog/...` | Pública | Catálogo acumulado de la Semana 13. |
| `GET` | `/api/docs/` | Pública | Documentación OpenAPI generada con drf-spectacular. |

Las vistas de pedidos heredan de `OrderQuerysetMixin`, que declara `permission_classes = [IsAuthenticated]` y filtra el queryset con `user=self.request.user`. Ocultar la pantalla en React no es suficiente: la API también exige el token.

Código (`server/orders/views.py`):

```python
class OrderQuerysetMixin:
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Order.objects.filter(user=self.request.user).prefetch_related(
            "items__product"
        )


class OrderListCreateView(OrderQuerysetMixin, generics.ListCreateAPIView):
    """GET lists only the caller's orders; POST confirms a new purchase."""

    def get_serializer_class(self):
        if self.request.method == "POST":
            return OrderCreateSerializer
        return OrderSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        order = serializer.save()
        output = OrderSerializer(order, context=self.get_serializer_context())
        return Response(output.data, status=status.HTTP_201_CREATED)


class OrderDetailView(OrderQuerysetMixin, generics.RetrieveAPIView):
    serializer_class = OrderSerializer
```

Casos de prueba (`server/orders/tests.py`):

| Prueba | Resultado esperado | Estado |
|--------|--------------------|--------|
| `test_orders_require_a_token` | Sin token, `GET /api/orders/` responde `401`. | OK |
| `test_list_only_returns_the_callers_orders` | Cada usuario ve solo sus pedidos. | OK |
| `test_detail_cannot_read_another_users_order` | El pedido de otro usuario responde `404`. | OK |

### 1.4 Vistas y plantillas del cliente

La interfaz es una SPA React con router de hash. Las “plantillas” son componentes JSX:

| Ruta | Pantalla | Función |
|------|----------|---------|
| `#/catalog` | Catálogo | Lista productos, filtro por categoría, agregar al carrito y abrir detalle. |
| `#/product/<id>` | Detalle | Muestra información ampliada y permite agregar unidades. |
| `#/cart` | Carrito | Edita cantidades, elimina líneas, muestra total provisional y confirma el pedido. |
| `#/login` | Ingreso | Formulario controlado, error de credenciales y conservación del destino. |
| `#/orders` | Mis pedidos | Lista los pedidos del usuario; si no hay sesión, muestra el ingreso. |
| `#/home`, `#/questions`, `#/new`, `#/product-new` | Labs 11–13 | Compatibilidad con el proyecto acumulado. |

![Catálogo de la tienda](evidencias/capturas/01-catalogo.png)

![Detalle de producto](evidencias/capturas/03-detalle-producto.png)

![Carrito con líneas y total provisional](evidencias/capturas/02-carrito.png)

![Mis pedidos](evidencias/capturas/07-mis-pedidos.png)

![Vista móvil](evidencias/capturas/09-vista-movil.png)

### 1.5 Estructura del proyecto

![Estructura del proyecto](evidencias/capturas/13-estructura-proyecto.png)

Los puntos de entrada son:

- Servidor: `server/manage.py`, configuración en `server/config/`, apps `accounts`, `orders`, `catalog` y `quiz`.
- Cliente: `client/src/main.jsx` monta `App`; `client/src/App.jsx` compone providers, rutas y pantallas.

---

## 2. Punto de ingreso e identidad del usuario (5 pts)

### 2.1 Ingreso en el servidor

`accounts/serializers.py` contiene:

- `UserSerializer`: `id`, `username`, `email`, nombres, `full_name` e `is_staff`.
- `LoginSerializer`: valida usuario y contraseña con `django.contrib.auth.authenticate`.
- `LoginResponseSerializer`: documenta la forma `{token, user}`.

`LoginView` usa `Token.objects.get_or_create(user=user)` y responde con el token de DRF. `LogoutView` elimina el token; `MeView` permite confirmar la identidad actual. `rest_framework.authtoken` está instalado y migrado.

Código (`server/accounts/serializers.py` y `server/accounts/views.py`):

```python
class LoginSerializer(serializers.Serializer):
    """Credentials are validated on the server; the token is issued only once."""

    username = serializers.CharField(max_length=150)
    password = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate(self, attrs):
        user = authenticate(
            request=self.context.get("request"),
            username=attrs.get("username"),
            password=attrs.get("password"),
        )
        if user is None:
            raise serializers.ValidationError({"detail": "Usuario o contraseña incorrectos."})
        if not user.is_active:
            raise serializers.ValidationError({"detail": "La cuenta está inactiva."})
        attrs["user"] = user
        return attrs


class LoginView(APIView):
    """POST /api/auth/login/ -> {token, user}. No token is needed to enter."""

    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        serializer = LoginSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data["user"]
        token, _ = Token.objects.get_or_create(user=user)
        return Response({"token": token.key, "user": UserSerializer(user).data})
```

Casos de prueba (`server/accounts/tests.py`):

| Prueba | Resultado esperado | Estado |
|--------|--------------------|--------|
| `test_login_returns_token_and_identity` | Credenciales válidas: `200` con `token` y `user`. | OK |
| `test_login_rejects_wrong_password_without_creating_token` | Contraseña incorrecta: `400` y no se crea token. | OK |
| `test_me_requires_a_token_and_returns_the_owner` | `/api/auth/me/` sin token `401`; con token devuelve al dueño. | OK |
| `test_logout_invalidates_the_token` | Después de salir, el token deja de funcionar. | OK |

### 2.2 Prueba desde un cliente REST

Evidencia completa en `evidencias/api-auth.txt`:

```text
POST /api/auth/login/ valido -> HTTP 200
  user: {'id': 2, 'username': 'cliente1', 'full_name': 'Cliente Uno', ...}
  token: ************ (recibido, longitud 40)

POST /api/auth/login/ invalido -> HTTP 400
  body: {"detail":["Usuario o contraseña incorrectos."]}

GET /api/orders/ sin token -> HTTP 401
GET /api/orders/ con token -> HTTP 200
  pedidos del usuario: 2
```

El token real no se copia al entregable: se muestra redactado.

### 2.3 Servicio y pantalla de ingreso en React

- `src/services/authService.js`: `login`, `logout`, `me`.
- `src/services/apiClient.js`: lee el token en cada petición y añade `Authorization: Token <token>`.
- `src/context/AuthContext.jsx`: conserva `{token, user}` en estado y en `localStorage` (`dae14.auth`).
- `src/pages/LoginPage.jsx`: formulario controlado, mensaje de error y botón de salida.
- `src/components/ShopHeader.jsx`: muestra “Hola, …” y la opción “Salir”.

La identidad se mantiene en todas las pantallas y sobrevive a una recarga. Si el servidor responde `401`, el cliente limpia la sesión y emite `dae14:unauthorized`. La identidad se obtiene una sola vez, en la respuesta del ingreso, y se reutiliza desde el estado; no se consulta `/api/auth/me/` en cada pantalla.

Código (`client/src/services/apiClient.js`):

```javascript
// The token is read on every request, so login and logout take effect at once.
apiClient.interceptors.request.use((config) => {
  const { token } = readAuth();
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Token ${token}`;
  }
  return config;
});

// A stale token is removed from the React session, never silently retried.
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = String(error?.config?.url || "");
    if (error?.response?.status === 401 && !url.includes("auth/login")) {
      window.dispatchEvent(new Event("dae14:unauthorized"));
    }
    return Promise.reject(error);
  },
);
```

Código (`client/src/context/AuthContext.jsx`):

```jsx
export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(readAuth);

  const login = useCallback(async (username, password) => {
    const data = await authService.login(username, password);
    const next = { token: data.token, user: data.user };
    writeAuth(next);
    setAuth(next);
    return data.user;
  }, []);

  const value = useMemo(
    () => ({ ...auth, isAuthenticated: Boolean(auth.token && auth.user), login, logout }),
    [auth, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
```

Casos de prueba del cliente:

| Prueba | Archivo | Estado |
|--------|---------|--------|
| Ingresa mediante el endpoint de autenticación | `shopServices.test.js` | OK |
| Mantiene una sola dirección base con la cabecera del token | `api.test.js` | OK |
| Muestra la identidad y el contador desde la sesión guardada | `shopComponents.test.jsx` | OK |
| Conserva el destino después del ingreso | `router.test.js` | OK |

![Pantalla de ingreso](evidencias/capturas/04-login.png)

![Error de credenciales](evidencias/capturas/05-login-error.png)

### 2.4 Cuentas de prueba

El comando `seed_shop_users` crea o actualiza `cliente1` y `cliente2`. La contraseña se lee de `DAE_DEMO_PASSWORD` o de `--password` y no se escribe en el repositorio:

```powershell
$env:DAE_DEMO_PASSWORD = '<definida en clase>'
& .venv/Scripts/python.exe manage.py seed_shop_users
```

La pantalla de administración permite comprobar que ambas cuentas existen; la contraseña no se muestra (ver la captura «Usuarios de prueba en el administrador» de la sección 1.2).

**Observación sobre el paso 4.** La guía indica crear los usuarios desde el administrador. Se usó un comando de administración para que cualquiera pueda reproducir las cuentas sin escribir la contraseña en el repositorio. El resultado es el mismo: dos usuarios normales de Django visibles y editables en `/admin/auth/user/`. Por la misma razón, la contraseña del administrador se toma de `DAE_ADMIN_PASSWORD` y no está escrita en el código ni en `settings.py`.

**Cliente REST.** Las respuestas de éxito y de fallo se obtuvieron llamando a la API real con un cliente HTTP programado y quedaron registradas en `evidencias/api-auth.txt`. Se pueden reproducir desde PowerShell con `Invoke-RestMethod`, o con Postman o Thunder Client:

```powershell
$body = @{ username = "cliente1"; password = "<contraseña local>" } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri "http://127.0.0.1:8003/api/auth/login/" -ContentType "application/json" -Body $body
```

---

## 3. Carrito compartido y persistente (5 pts)

### 3.1 Estado compartido

`src/context/CartContext.jsx` envuelve toda la aplicación dentro de `App`. El carrito es un `useReducer` con las acciones:

- `add`: agrega un producto y respeta el stock conocido.
- `setQuantity`: cambia la cantidad; si baja a cero, elimina la línea.
- `remove`: quita una línea.
- `clear`: vacía el carrito.

`cartTotals` calcula las unidades y el subtotal referencial redondeado a dos decimales. `ShopHeader` muestra el contador de unidades en todas las pantallas.

Código (`client/src/lib/cart.js`, reducer del carrito):

```javascript
export function cartReducer(items, action) {
  switch (action.type) {
    case "add": {
      const { product } = action;
      const stock = Number(product?.stock) || 0;
      if (!product?.id || stock <= 0) return items;

      const requested = Math.max(1, Math.floor(Number(action.quantity) || 1));
      const existing = items.find((item) => item.id === product.id);
      if (existing) {
        return items.map((item) =>
          item.id === product.id
            ? { ...toLine(product, Math.min(stock, item.quantity + requested)) }
            : item,
        );
      }
      return [...items, toLine(product, Math.min(stock, requested))];
    }

    case "setQuantity": {
      const quantity = Math.floor(Number(action.quantity));
      if (!Number.isFinite(quantity) || quantity <= 0) {
        return items.filter((item) => item.id !== action.id);
      }
      return items
        .map((item) =>
          item.id === action.id
            ? { ...item, quantity: Math.min(quantity, Math.max(0, item.stock)) }
            : item,
        )
        .filter((item) => item.quantity > 0);
    }

    case "remove":
      return items.filter((item) => item.id !== action.id);

    case "clear":
      return [];

    default:
      return items;
  }
}
```

Código (`client/src/context/CartContext.jsx`):

```jsx
export function CartProvider({ children }) {
  const [items, dispatch] = useReducer(cartReducer, undefined, readCart);

  useEffect(() => {
    writeCart(items);
  }, [items]);

  const addItem = useCallback((product, quantity = 1) => {
    dispatch({ type: "add", product, quantity });
  }, []);

  // updateQuantity, removeItem and clearCart dispatch the other actions.
  const totals = useMemo(() => cartTotals(items), [items]);
  // ...
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
```

### 3.2 Persistencia

`src/lib/cart.js` guarda el carrito en `localStorage` con la clave `dae14.cart`. Al iniciar, `readCart` valida la estructura y descarta líneas inválidas. Cada cambio se escribe mediante un efecto de `CartProvider`.

```javascript
export const CART_STORAGE_KEY = "dae14.cart";

export function writeCart(items) {
  if (typeof window === "undefined" || !window.localStorage) return;
  window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
}
```

El carrito se vacía al cerrar sesión desde la cabecera o desde la pantalla de sesión activa, y también se vacía después de confirmar un pedido.

![Carrito con sesión activa](evidencias/capturas/06-carrito-con-sesion.png)

### 3.3 Total provisional

La pantalla del carrito muestra “Total referencial”. El total definitivo lo calcula el servidor al confirmar, usando los precios actuales. Si una unidad dejó de estar disponible, la API responde `409` y no crea el pedido.

Casos de prueba del carrito (`client/src/test/cart.test.js` y `shopComponents.test.jsx`):

| Prueba | Resultado esperado | Estado |
|--------|--------------------|--------|
| Agrega un producto y lo limita al stock disponible | Nunca supera el stock conocido. | OK |
| Ignora productos sin stock | No se agrega la línea. | OK |
| Cambia la cantidad, elimina en cero y vacía el carrito | Las tres operaciones del paso 8 funcionan. | OK |
| Calcula unidades y subtotal con dos decimales | Contador y total provisional correctos. | OK |
| Guarda y restaura el carrito, descartando líneas inválidas | El carrito sobrevive a la recarga. | OK |
| Sobrevive a un `localStorage` corrupto | El carrito arranca vacío sin romper la página. | OK |
| Muestra la identidad y el contador desde la sesión guardada | La cabecera usa el mismo carrito que las pantallas. | OK |

---

## 4. Cierre del flujo de compra y última unidad (pasos 10–12)

### 4.1 Creación del pedido

El cliente envía solamente identificadores y cantidades:

```json
{
  "lines": [
    { "product_id": 2, "quantity": 2 },
    { "product_id": 4, "quantity": 1 }
  ]
}
```

`OrderCreateSerializer`:

1. Rechaza líneas duplicadas, productos inexistentes y cantidades menores que 1.
2. Abre una transacción atómica.
3. Bloquea los productos con `select_for_update()`.
4. Comprueba stock.
5. Calcula el total con `Decimal` y redondeo a centavos.
6. Crea `Order` y `OrderItem` con el precio del servidor.
7. Descuenta stock y guarda los productos.

Código (`server/orders/serializers.py`, método `create` de `OrderCreateSerializer`):

```python
def create(self, validated_data):
    request = self.context["request"]
    requested = {line["product_id"]: line["quantity"] for line in validated_data["lines"]}

    with transaction.atomic():
        products = {
            product.id: product
            for product in Product.objects.select_for_update().filter(id__in=requested)
        }
        missing = sorted(set(requested) - set(products))
        if missing:
            raise serializers.ValidationError(
                {"lines": f"Producto(s) inexistente(s): {', '.join(map(str, missing))}."}
            )

        for product_id, quantity in requested.items():
            product = products[product_id]
            if quantity > product.stock:
                raise InsufficientStock({
                    "detail": (
                        f"Stock insuficiente para «{product.name}»: "
                        f"quedan {product.stock} unidad(es)."
                    ),
                    "product_id": product_id,
                    "available": product.stock,
                })

        total = money(sum(
            (products[pid].price * qty for pid, qty in requested.items()), Decimal("0")
        ))
        order = Order.objects.create(user=request.user, total=total)

        items = []
        for product_id, quantity in requested.items():
            product = products[product_id]
            items.append(OrderItem(
                order=order, product=product, quantity=quantity, unit_price=product.price
            ))
            product.stock -= quantity
            product.save(update_fields=["stock", "updated_at"])
        OrderItem.objects.bulk_create(items)

    return order
```

`InsufficientStock` es una `APIException` con `status_code = 409`.

La respuesta `201` incluye el pedido con estado inicial `pending`, sus líneas, subtotales y total. La lista `GET /api/orders/` solo devuelve los pedidos del usuario autenticado.

### 4.2 Evidencia del flujo completo

El recorrido E2E agregó 2 audífonos y 1 café, recargó la página (el carrito conservó 3 unidades), ingresó como `cliente1`, confirmó el pedido y lo encontró en el administrador:

```text
catalogo: 9 productos visibles
persistencia: el carrito conserva 3 unidades después de recargar
carrito: 2 líneas y total S/ 198.70
checkout sin sesión: redirige al ingreso y conserva el carrito
login fallido: HTTP 400 · Usuario o contraseña incorrectos.
login correcto: HTTP 200 con token de DRF
pedido: HTTP 201 · id 1 · total 198.70
admin: 1 pedido(s) en la base de datos
consola: 0 error(es)
```

### 4.3 Caso de la última unidad

Se dejó “Green tea 100 g” con stock 1 y se probaron dos pedidos seguidos con contextos de navegador distintos:

```text
stock inicial de «Green tea 100 g»: 1
cliente1: primer pedido HTTP 201 · id 2 · total 9.50
stock después del primer pedido: 0
cliente2: segundo pedido HTTP 409
API: {"detail":"Stock insuficiente para «Green tea 100 g»: quedan 0 unidad(es).","product_id":"2","available":"0"}
interfaz: No hay stock suficiente para completar el pedido. Stock insuficiente para «Green tea 100 g»: quedan 0 unidad(es).
stock después del segundo intento: 0
```

El primer pedido descontó la unidad; el segundo no creó pedido ni modificó el stock. La interfaz mostró el error y conservó el carrito para que el usuario pudiera ajustarlo.

![Segundo pedido rechazado por falta de stock](evidencias/capturas/10-ultima-unidad-409.png)

Casos de prueba de pedidos (`server/orders/tests.py`):

| Prueba | Resultado esperado | Estado |
|--------|--------------------|--------|
| `test_create_order_uses_server_price_and_reduces_stock` | `201`, precio y total del servidor, stock descontado. | OK |
| `test_insufficient_stock_returns_409_and_rolls_back` | `409`; no se crea pedido ni cambia el stock. | OK |
| `test_last_unit_can_be_bought_only_once` | Primer pedido `201`, segundo `409`, stock final `0`. | OK |
| `test_duplicate_lines_are_rejected` | Producto repetido en dos líneas: `400`. | OK |
| `test_unknown_product_and_zero_quantity_are_rejected` | Producto inexistente o cantidad `0`: `400`. | OK |

### 4.4 Momento del descuento de stock

**Decisión:** el stock se descuenta al crear el pedido, dentro de la misma transacción que crea `Order` y `OrderItem`. No se espera al pago porque el laboratorio no implementa pasarela de pago y porque reservar la unidad al confirmar evita sobreventa.

**Justificación:**

- El pedido se crea con estado `pending`; la unidad queda reservada desde ese momento.
- El precio y el total se congelan en las líneas del pedido.
- Si falla cualquier comprobación, la transacción hace rollback y no queda ni pedido ni descuento.

**Si dos pedidos llegaran exactamente a la vez:**

- En PostgreSQL o MySQL, `select_for_update()` bloquea la fila del producto: el segundo pedido espera, vuelve a leer el stock y recibe `409` si ya no alcanza.
- En SQLite, las escrituras se serializan y `select_for_update()` no ofrece bloqueo de fila real; para producción se usaría PostgreSQL/MySQL.
- Como refuerzo adicional se podría usar una actualización condicional (`UPDATE ... SET stock = stock - cantidad WHERE stock >= cantidad`) y una restricción `CHECK (stock >= 0)`.
- Si el negocio quisiera reservas temporales, se agregaría un estado `reserved` con expiración antes de confirmar el pedido.

### 4.5 Tabla servidor/cliente de piezas implementadas

| Pieza | Dónde vive | Responsabilidad |
|-------|------------|-----------------|
| Modelos `Order` / `OrderItem` | `server/orders/models.py` | Persistencia del pedido y de sus líneas. |
| Migración y admin | `server/orders/migrations/`, `server/orders/admin.py` | Tablas y edición con líneas en bloque. |
| Serializer de creación | `server/orders/serializers.py` | Valida líneas, calcula total y descuenta stock. |
| Vistas de pedidos | `server/orders/views.py`, `urls.py` | Lista, crea y detalla solo pedidos del usuario. |
| Ingreso y token | `server/accounts/` | Login, logout, identidad y token DRF. |
| Configuración | `server/config/settings.py` | `authtoken`, `TokenAuthentication`, CORS y OpenAPI. |
| Usuarios demo | `server/orders/management/commands/seed_shop_users.py` | Crea `cliente1` y `cliente2` con contraseña local. |
| Servicios del cliente | `client/src/services/` | Login, pedidos y cabecera Authorization. |
| Identidad | `client/src/context/AuthContext.jsx`, `lib/authStorage.js` | Estado y persistencia de `{token, user}`. |
| Carrito | `client/src/context/CartContext.jsx`, `lib/cart.js` | Estado compartido, operaciones y `localStorage`. |
| Rutas y pantallas | `client/src/App.jsx`, `client/src/pages/` | Catálogo, detalle, carrito, ingreso y pedidos. |
| Cabecera | `client/src/components/ShopHeader.jsx` | Usuario, salida y contador del carrito. |
| Estilos | `client/src/styles/shop.css` | Diseño responsive de la tienda. |

---

## 5. Pruebas y resultados

### 5.1 Pruebas del servidor

```text
Found 85 test(s).
System check identified no issues (0 silenced).
Ran 85 tests
OK
```

Incluyen autenticación, pedidos aislados por usuario, creación con precio del servidor, stock insuficiente, rollback, última unidad, líneas duplicadas y productos inexistentes. Salida completa en `evidencias/pruebas-servidor.txt`.

### 5.2 Pruebas del cliente

```text
Test Files  12 passed (12)
Tests       43 passed (43)
```

Salida completa en `evidencias/pruebas-cliente.txt`. El build de producción de Vite también finalizó correctamente; salida en `evidencias/build-cliente.txt`.

### 5.3 Recorrido E2E

Se ejecutó con Chrome headless y Playwright sobre la API y el cliente reales. Evidencias:

- `evidencias/playwright-e2e.txt`: catálogo, persistencia, carrito, login fallido/correcto, pedido y admin.
- `evidencias/ultima-unidad.txt`: dos pedidos seguidos con stock 1.
- `evidencias/api-auth.txt`: respuestas REST de éxito, fallo y `401`.
- `evidencias/capturas/`: 13 capturas del flujo, incluida la estructura del proyecto.

---

## 6. Dónde vive el carrito y por qué (criterio 4 de la rúbrica)

El carrito vive en `CartProvider`, por encima de todas las pantallas, y se apoya en `useReducer` y `localStorage`. Esa ubicación permite que catálogo, detalle, carrito y cabecera lean exactamente el mismo estado sin pasar props por toda la jerarquía. `localStorage` resuelve la persistencia entre recargas; el servidor no guarda el carrito porque todavía es una intención de compra y no un pedido confirmado.

La sesión vive en `AuthProvider` y `authStorage`, separada del carrito. El token se lee en cada petición mediante un interceptor de Axios. Así, al iniciar o cerrar sesión, las siguientes llamadas usan la identidad correcta sin reconstruir el cliente HTTP.

---

## 7. Observaciones

- **Cuentas y contraseñas.** Ninguna contraseña queda escrita en el repositorio: el administrador usa `DAE_ADMIN_PASSWORD` y los clientes de prueba, `DAE_DEMO_PASSWORD`. La base SQLite no se versiona.
- **Base de datos.** SQLite basta para el laboratorio, pero no ofrece bloqueo por fila; en producción se usaría PostgreSQL para que `select_for_update()` serialice dos compras simultáneas.
- **Proyecto acumulado.** Se conservaron las pantallas de las semanas 11 a 13. Los componentes nuevos de la tienda están en `pages/` y en `components/`; los anteriores mantienen su organización original.
- **Siguiente paso.** En la semana 15 el token de DRF se reemplaza por JWT y en la semana 16 se agrega la pasarela de pago en modo de pruebas; el estado `paid` del pedido ya está previsto en el modelo.

---

## 8. Conclusiones

1. Los cuatro componentes de la tienda (base de datos, rutas, vistas y plantillas) quedaron implementados y conectados: el pedido se guarda con sus líneas, la API expone rutas protegidas y React muestra catálogo, detalle, carrito, ingreso y «mis pedidos».
2. El punto de ingreso valida las credenciales con el sistema de autenticación de Django y devuelve un token. El cliente guarda la identidad una sola vez, la envía en la cabecera `Authorization` y sabe en todo momento quién está dentro.
3. El carrito es un único estado compartido (`CartProvider`) que todas las pantallas leen, y se conserva en `localStorage`, por lo que sobrevive a la recarga de la página.
4. Las reglas de negocio importantes (precio, total, stock y dueño del pedido) se calculan en el servidor. El caso de la última unidad lo demuestra: el segundo pedido recibe `409` y la base de datos permanece consistente.
5. Las 85 pruebas del servidor, las 43 del cliente y el recorrido E2E confirman que la tienda funciona de punta a punta.
