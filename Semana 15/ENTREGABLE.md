# Laboratorio 15 — Seguridad en una aplicación de comercio electrónico

**Estudiante:** Yajaira Cerrón Mancilla  
**Modalidad:** trabajo individual  
**Curso:** Desarrollo de Aplicaciones Empresariales  
**Docente:** Michael Montgomery Rosell  
**Sección:** 4-C24-B  
**Repositorio:** `https://github.com/fairuscmancilla-hash/DAE.git`  
**Carpeta del laboratorio:** `Semana 15/`

---

## Resumen

El laboratorio parte de la tienda de la Semana 14 y la asegura:

- **Autenticación JWT** con `djangorestframework-simplejwt`: token de acceso de 15 minutos y de refresco de 1 día, enviados como `Authorization: Bearer`.
- **Permisos por recurso:** el catálogo se lee sin sesión; crear, modificar y borrar productos queda solo para el personal (`is_staff`); los pedidos exigen token y cada persona ve solo los suyos.
- **Cliente React:** el token vive en un solo módulo (`authStorage`) y lo añade el interceptor de Axios. Ante un 401 refresca una vez; si el refresco tampoco vale, cierra la sesión y lleva a `#/login`.
- **El servidor decide:** el total se recalcula con los precios de la base de datos y el pedido ajeno responde 404.
- **Variables de entorno:** clave secreta, modo de depuración y orígenes permitidos se leen de `server/.env`; en React solo va la dirección del API.
- **Auditoría:** 16 comprobaciones con hallazgo, corrección y lo que queda pendiente.

| Verificación | Resultado |
|--------------|-----------|
| Pruebas del servidor (`manage.py test`) | **94 de 94, OK** |
| Pruebas del cliente (`vitest`) | **46 de 46, OK** |
| Build del cliente (`vite build`) | correcto; el JavaScript empaquetado no contiene ningún token |
| API real con cliente REST (`scripts/api_evidence.py`) | códigos esperados en los pasos 3, 4, 5, 8 y 9 |
| Cliente real en el navegador (Playwright) | refresco automático y regreso al ingreso comprobados |

### Registro de trabajo

| Parte | Pasos | Responsable |
|-------|-------|-------------|
| JWT en el servidor, rutas y prueba con cliente REST | 1–4 | Yajaira Cerrón Mancilla |
| Permisos por recurso y su comprobación desde fuera | 5 | Yajaira Cerrón Mancilla |
| Cliente React: token en un solo lugar, interceptor y caducidad | 6–7 | Yajaira Cerrón Mancilla |
| Total del servidor, acceso indebido y variables de entorno | 8–10 | Yajaira Cerrón Mancilla |
| Auditoría, entregable y repositorio | 11–12 | Yajaira Cerrón Mancilla |

### Relación con la rúbrica

| Criterio (5 pts c/u) | Dónde se evidencia |
|----------------------|--------------------|
| 1. Autenticación por token en la API y su consumo desde el cliente | Secciones 1 y 3 |
| 2. Recursos públicos frente a los que exigen identidad, comprobado con y sin sesión | Sección 2 |
| 3. Auditoría contra la lista de comprobaciones y correcciones | Sección 6 |
| 4. Repositorio e informe de la auditoría | Secciones 6, 7 y 8 |

---

## 1. Autenticación por token en la API (pasos 1–4)

### 1.1 Instalación y configuración (pasos 1 y 2)

`server/requirements.txt` incluye `djangorestframework-simplejwt>=5.3`. En `server/config/settings.py`:

```python
REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": [
        "rest_framework_simplejwt.authentication.JWTAuthentication",
    ],
    "DEFAULT_PERMISSION_CLASSES": [
        "rest_framework.permissions.IsAuthenticated",
    ],
    # pagination and schema as in week 14
}

SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(minutes=15),
    "REFRESH_TOKEN_LIFETIME": timedelta(days=1),
    "ROTATE_REFRESH_TOKENS": False,
    "AUTH_HEADER_TYPES": ("Bearer",),
}
```

El permiso por defecto es «exige identidad»: cada recurso público lo declara explícitamente.

### 1.2 Rutas de obtención y refresco (paso 3)

`server/accounts/urls.py`:

```python
path("token/", TokenObtainPairView.as_view(), name="token_obtain_pair"),
path("token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
```

`POST /api/auth/login/` también devuelve `{access, refresh, user}`, para que la pantalla de ingreso reciba la identidad en la misma respuesta.

**Prueba desde un cliente REST** con las cuentas de práctica (`evidencias/api-seguridad.txt`). Las contraseñas se leen del `.env` local y los tokens no se imprimen:

```text
token con credenciales válidas   -> HTTP 200  {"refresh": "<jwt 232 caracteres>", "access": "<jwt 231 caracteres>"}
token con contraseña incorrecta  -> HTTP 401  {"detail": "No active account found with the given credentials"}
refresh con refresh válido       -> HTTP 200  {"access": "<jwt 231 caracteres>"}
refresh con refresh inventado    -> HTTP 401  {"detail": "Token is invalid", "code": "token_not_valid"}
```

### 1.3 Pedidos sin token y con token (paso 4)

```text
GET /api/orders/ sin Authorization                    -> HTTP 401
GET /api/orders/ con Authorization: Bearer <access>   -> HTTP 200  {"count": 0, "results": []}
GET /api/orders/ con el esquema viejo 'Token <...>'   -> HTTP 401
```

Sin token, el servidor rechaza la petición antes de tocar los datos. Con un JWT válido identifica a la persona y filtra los pedidos por `user=request.user`.

**Casos de prueba** (`server/accounts/tests.py`):

| Prueba | Resultado esperado | Estado |
|--------|--------------------|--------|
| `test_login_returns_token_and_identity` | `200` con `access`, `refresh` y `user` | OK |
| `test_login_rejects_wrong_password_without_issuing_tokens` | `400` y ningún token | OK |
| `test_token_pair_and_refresh_routes` | par de tokens `200`, refresco `200`, refresco inventado `401` | OK |
| `test_an_expired_access_token_is_rejected` | token de acceso vencido → `401` | OK |
| `test_the_old_drf_token_scheme_is_not_accepted_for_the_store` | `Token abc` en pedidos → `401` | OK |
| `test_me_requires_a_token_and_returns_the_owner` | sin token `401`; con Bearer, el dueño | OK |

---

## 2. Permisos por recurso (paso 5)

`server/catalog/views.py`:

```python
class IsStaffOrReadOnly(BasePermission):
    """Public catalog reads; only store staff can create, update or delete."""

    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return True
        return bool(request.user and request.user.is_authenticated and request.user.is_staff)
```

Se aplica a `CategoryViewSet` y `ProductViewSet`. Los pedidos llevan `IsAuthenticated` en `OrderQuerysetMixin`.

**Comprobado desde fuera**, con la API corriendo (`evidencias/api-seguridad.txt`):

| Operación sobre `/api/catalog/products/` | Sin token | Token de cliente | Token de staff |
|-------------------------------------------|-----------|------------------|----------------|
| `GET` (listar) | 200 | 200 | 200 |
| `PATCH /{id}/` (cambiar stock) | 401 | 403 | 200 |
| `POST` (crear) | 401 | 403 | 201 |
| `DELETE /{id}/` | 401 | 403 | 204 |
| `GET /api/orders/` | 401 | 200 (solo los suyos) | 200 (solo los suyos) |

El 401 significa «no sé quién eres» y el 403, «sé quién eres, pero no te toca».

![Catálogo público sin sesión](evidencias/capturas/06-catalogo-publico-sin-sesion.png)

**Casos de prueba** (`server/catalog/tests/test_catalog.py`, clase `CatalogPermissionTests`):

| Prueba | Resultado esperado | Estado |
|--------|--------------------|--------|
| `test_anyone_can_read_the_catalog` | lista, detalle y categorías `200` para anónimo, cliente y staff | OK |
| `test_without_a_token_writes_answer_401` | crear y borrar sin token → `401` | OK |
| `test_a_customer_with_a_token_cannot_write_403` | crear, modificar y borrar con token de cliente → `403`; nada cambia | OK |
| `test_staff_can_create_update_and_delete` | staff → `201`, `200`, `204` | OK |

---

## 3. Cliente React: token en un solo lugar y caducidad (pasos 6 y 7)

### 3.1 Un solo lugar para el token

`client/src/lib/authStorage.js` es el único módulo que lee y escribe la sesión (`access`, `refresh` y `user` bajo la clave `dae15.auth`). Ningún componente escribe tokens ni los imprime en la consola.

`client/src/services/apiClient.js` añade el token en **el interceptor**, no componente por componente:

```javascript
apiClient.interceptors.request.use((config) => {
  const { access } = readAuth();
  if (access) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${access}`;
  }
  return config;
});
```

Las pantallas de preguntas de los labs 11–13 (`client/src/lib/api.js`) usan ahora **el mismo** `apiClient`. Antes leían un token fijo de `VITE_QUIZ_TOKEN`, que quedaba empaquetado en el JavaScript del navegador (hallazgo 13 de la auditoría).

### 3.2 Caducidad: refresco y vuelta al ingreso

```javascript
if (status === 401 && !original._retry && !shouldSkipRefresh(url)) {
  original._retry = true;
  try {
    const access = await refreshAccessToken();   // POST /api/auth/token/refresh/ (shared by parallel 401s)
    original.headers.Authorization = `Bearer ${access}`;
    return apiClient(original);                  // repeat the original request once
  } catch {
    clearAuth();
    window.dispatchEvent(new Event("dae15:unauthorized"));   // AuthContext clears state, App goes to #/login
    return Promise.reject(error);
  }
}
```

**Recorrido real en el navegador** (`evidencias/cliente-sesion.txt`):

```text
login correcto: POST /api/auth/login/ -> 200
localStorage dae15.auth: {"claves":["access","refresh","user"],"usuario":"cliente1","partes_del_jwt":3}

access caducado:
  GET /api/orders/ -> 401 | GET /api/orders/ -> 401 | POST /api/auth/token/refresh/ -> 200 | GET /api/orders/ -> 200 | GET /api/orders/ -> 200
  access renovado: true | la persona sigue en /orders

refresh tampoco válido:
  GET /api/orders/ -> 401 | GET /api/orders/ -> 401 | POST /api/auth/token/refresh/ -> 401
  ruta final: /login | sesión guardada: null
```

Los dos 401 simultáneos (React monta dos veces en desarrollo) comparten **un solo** refresco, gracias a `refreshPromise`.

![Ingreso con contraseña incorrecta](evidencias/capturas/01-login-fallido.png)

![Mis pedidos con token](evidencias/capturas/03-mis-pedidos-con-token.png)

![Tras el refresco automático, la persona sigue en Mis pedidos](evidencias/capturas/04-refresco-automatico.png)

![Sesión vencida: vuelve a la pantalla de ingreso](evidencias/capturas/05-sesion-vencida-vuelve-a-ingreso.png)

**Casos de prueba del cliente** (`client/src/test/tokenRefresh.test.js` y `api.test.js`):

| Prueba | Resultado esperado | Estado |
|--------|--------------------|--------|
| ante un 401, refresca una vez, guarda el nuevo `access` y reintenta | `200`; cabeceras `Bearer old-access` y luego `Bearer new-access` | OK |
| si el refresco no vale, cierra la sesión y pide ingreso | sesión vacía y evento `dae15:unauthorized` | OK |
| una sola dirección base y ningún token dentro del bundle | sin `Authorization` fija en el cliente | OK |
| añade el JWT de la persona como `Bearer` en cada petición | `Authorization: Bearer acc-1` | OK |

---

## 4. El total lo calcula el servidor y el pedido ajeno no se ve (pasos 8 y 9)

### 4.1 Total manipulado (paso 8)

Se envió a propósito un pedido con total y precio falsos (`evidencias/api-seguridad.txt`):

```text
cuerpo enviado: {"total": "0.01", "lines": [{"product_id": 9, "quantity": 2, "price": "0.01"}]}  (precio real en BD: 89.90)
POST /api/orders/ con total y precio manipulados -> HTTP 201
la API guardó: total=179.80, unit_price=89.90
```

**La API no guardó el total enviado.** `OrderCreateSerializer` solo acepta `lines` con `product_id` y `quantity`, e ignora `total` y `price`. El total se recalcula con el precio de la base de datos dentro de una transacción:

```python
total = money(sum((products[pid].price * qty for pid, qty in requested.items()), Decimal("0")))
order = Order.objects.create(user=request.user, total=total)
```

No hizo falta corregir la vista: ya era así desde el Lab 14. Ahora queda protegido por la prueba `test_the_server_ignores_a_manipulated_total_and_price`.

### 4.2 Pedido de otra persona (paso 9)

```text
GET /api/orders/1/ con el token de su dueño (cliente1) -> HTTP 200
GET /api/orders/1/ con el token de cliente2            -> HTTP 404  {"detail": "No Order matches the given query."}
```

`OrderQuerysetMixin.get_queryset()` filtra por `user=self.request.user`, así que el pedido ajeno no existe para quien no es su dueño: **404, no 403**, para no revelar que existe. Lo cubren `test_the_owner_reads_their_order_and_the_other_user_gets_404` y `test_detail_cannot_read_another_users_order`.

---

## 5. Variables de entorno (paso 10)

| Variable | Dónde | Para qué |
|----------|-------|----------|
| `DJANGO_SECRET_KEY` | `server/.env` | Firma de sesiones y de los JWT. Con `DJANGO_DEBUG=0` el servidor no arranca sin ella. |
| `DJANGO_DEBUG` | `server/.env` | `1` en desarrollo y `0` fuera de él. |
| `CORS_ALLOWED_ORIGINS` | `server/.env` | Orígenes del navegador permitidos, separados por comas. Nunca `*`. |
| `DAE_ADMIN_PASSWORD`, `DAE_DEMO_PASSWORD` | `server/.env` | Contraseñas de las cuentas de práctica que crean `seed_catalog` y `seed_shop_users`. |
| `VITE_API_BASE_URL` | `client/.env.local` | **Solo** la dirección del API: se empaqueta en el código del navegador. |

`settings.py` carga `server/.env` al arrancar, con un lector propio de diez líneas y sin dependencias nuevas. Las variables reales del sistema tienen prioridad. **Antes no se leía:** el README indicaba copiar `.env.example` a `.env`, pero nada cargaba ese archivo (hallazgo 14).

```python
def load_env_file(path):
    """Load KEY=VALUE lines from server/.env into os.environ (real environment variables win)."""
    if not path.exists():
        return
    for raw in path.read_text(encoding="utf-8-sig").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))
```

`server/.env` y `client/.env.local` están en `.gitignore`. En el repositorio solo hay `.env.example` sin valores reales.

---

## 6. Auditoría de seguridad de la tienda (paso 11)

| # | Comprobación | Hallazgo | Corrección aplicada | Estado |
|--:|--------------|----------|---------------------|--------|
| 1 | Endpoints sensibles exigen identidad | Pedidos ya exigían token; el catálogo permitía escribir a cualquiera con sesión | `IsStaffOrReadOnly` en categorías y productos | Corregido |
| 2 | Los tokens caducan | El token de DRF (`authtoken`) no caducaba | JWT: acceso de 15 minutos y refresco de 1 día | Corregido |
| 3 | Refresco y cierre de sesión | No existía refresco | Interceptor con un reintento y un refresco compartido; cierre de sesión si falla | Corregido |
| 4 | Total calculado en el servidor | Ya se recalculaba desde la base de datos | Comprobado con total manipulado (S/ 0.01 → S/ 179.80) y cubierto con una prueba | Verificado |
| 5 | Acceso a pedidos ajenos (IDOR) | El queryset ya filtraba por dueño | Comprobado: el pedido ajeno responde 404; cubierto con una prueba | Verificado |
| 6 | Secretos en el código | `CORS_ALLOWED_ORIGINS` estaba fijo; `SECRET_KEY` ya venía del entorno | CORS desde el entorno; `.env.example` sin valores reales | Corregido |
| 7 | Cabecera de autorización | El cliente enviaba `Token ...` | `Bearer ...` desde el interceptor | Corregido |
| 8 | Dónde vive el token en el navegador | `localStorage`, expuesto si hubiera XSS | Centralizado en `authStorage`; acceso corto (15 minutos). Pendiente: cookie `HttpOnly` para el refresh | Mitigado |
| 9 | CORS restrictivo | Sin `*`, pero con orígenes fijos | Lista explícita leída del entorno | Corregido |
| 10 | HTTPS y cabeceras seguras | Entorno local sin TLS | Pendiente para el despliegue: HTTPS, HSTS, `SECURE_*` y cookies `Secure` | Pendiente |
| 11 | Límite de intentos (throttling) | No había límite en el ingreso | Pendiente: `ScopedRateThrottle` en `/api/auth/token/` y `/login/` | Pendiente |
| 12 | Validación de entrada en el servidor | Serializers con tipos, stock y productos existentes | Se mantiene; el cliente no decide precios ni totales | Verificado |
| 13 | **Secreto empaquetado en React** | `client/src/lib/api.js` leía `VITE_QUIZ_TOKEN` y lo enviaba como `Token ...`: cualquiera podía verlo en el JavaScript descargado | Las pantallas del quiz usan el `apiClient` con el JWT de la persona; el build no contiene ningún token | Corregido |
| 14 | **Las variables de `.env` se aplican** | `settings.py` solo leía `os.environ`: el `.env` del README se ignoraba | Lector de `server/.env` en `settings.py`, más `DJANGO_DEBUG`; sin clave secreta no arranca fuera de desarrollo | Corregido |
| 15 | **Roles del quiz tras el cambio de permisos** | Al quitar `AgentPermission` de los permisos por defecto, cualquier usuario con sesión podía borrar preguntas, y el agente de la S08 dejó de autenticarse (37 pruebas en rojo) | `QuizAccessMixin`: `IsAuthenticated` + `AgentPermission`; acepta JWT para personas y el token por cuenta del agente, revocable desde el admin | Corregido |
| 16 | **Pruebas al día con la seguridad nueva** | 51 de 85 pruebas fallaban: seguían usando `Token ...` | Pruebas con JWT reales y pruebas nuevas de permisos, total, IDOR, caducidad y refresco: 94/94 en el servidor y 46/46 en el cliente | Corregido |

**Pendientes y por qué:**

- HTTPS y cabeceras seguras dependen del despliegue, que no existe en este laboratorio.
- El límite de intentos es la siguiente corrección recomendada: evita probar contraseñas a ciegas contra `/api/auth/token/`.
- Guardar el token de refresco en una cookie `HttpOnly` requiere cambiar el flujo de CORS con credenciales, y se deja para la semana 16.
- `LogoutView` no invalida el JWT en el servidor, porque no hay lista negra. Se acepta mientras el acceso dure 15 minutos; para invalidarlo haría falta `rest_framework_simplejwt.token_blacklist`.

---

## 7. Repositorio y entrega (paso 12)

- `Semana 15/` parte de `Semana 14/`, con las apps `accounts`, `catalog`, `orders` y `quiz`, y el cliente React acumulado.
- **No hay claves en el repositorio.** Se comprobó que `server/.env` y `client/.env.local` están ignorados por git, que ningún archivo rastreado los incluye y que ni la clave secreta ni las contraseñas locales aparecen en el historial (`git log -p`). Tampoco se suben `db.sqlite3`, `media/`, `.venv` ni `node_modules`.
- Evidencias en `evidencias/`:
  - `api-seguridad.txt`: pasos 3, 4, 5, 8 y 9 contra la API real;
  - `cliente-sesion.txt`: recorrido del navegador;
  - `pruebas-servidor.txt` y `pruebas-cliente.txt`: salidas completas de las pruebas;
  - `build-cliente.txt`: build de producción del cliente;
  - `capturas/`: seis capturas.
- Para reproducir las evidencias de la API: `server/.venv/Scripts/python.exe scripts/api_evidence.py`, con el servidor encendido. Usa `API_URL` si el puerto no es el 8003.

---

## 8. Observaciones

- Durante las pruebas había un servidor de la Semana 14 escuchando en el mismo puerto 8003, y respondía en lugar del de la Semana 15 (`/api/auth/token/` → 404). Las evidencias se tomaron con la API en el puerto 8013 y el cliente en el 5185. Conviene apagar los servidores de semanas anteriores antes de probar.
- El agente headless de la S08 (`quizctl` y el gateway) conserva su token de DRF por cuenta, porque es una máquina y no una persona en el navegador. Ese token solo sirve para el quiz: la tienda (pedidos y catálogo) responde 401 al esquema `Token`.

---

## Conclusiones

1. La autenticación por JWT funciona de extremo a extremo: el servidor emite el par de tokens, el acceso caduca a los 15 minutos y el cliente lo renueva una sola vez, sin que la persona lo note. Si el refresco también caducó, la sesión se cierra y vuelve a la pantalla de ingreso.
2. Cada recurso lleva el permiso que le corresponde, y se comprobó desde fuera con y sin sesión. El catálogo es público para leer; escribir en él es solo del personal; los pedidos exigen identidad y cada persona ve solo los suyos.
3. La seguridad no depende de la interfaz: el servidor ignora el total manipulado (S/ 0.01) y guarda S/ 179.80, y responde 404 al pedido ajeno aunque el token sea válido.
4. La auditoría encontró problemas que la revisión inicial no había visto: un token empaquetado en React, un `.env` que no se leía, el quiz sin su regla de roles y 51 pruebas en rojo. Todos quedaron corregidos y cubiertos por pruebas, y los pendientes (HTTPS, límite de intentos y cookie `HttpOnly`) quedan documentados con su motivo.
