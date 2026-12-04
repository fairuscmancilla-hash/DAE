# Laboratorio 15 — Seguridad en una aplicación de comercio electrónico

**Estudiante:** Yajaira Mancilla  
**Curso:** Desarrollo de Aplicaciones Empresariales  
**Docente:** Michael Montgomery Rosell  
**Sección:** 4-C24-A  
**Semana:** 15  
**Repositorio:** `https://github.com/fairuscmancilla-hash/DAE.git`  
**Carpeta del laboratorio:** `Semana 15/`

---

## Resumen

Este laboratorio parte del proyecto de la Semana 14 y agrega seguridad a la tienda:

- Autenticación por JWT con `djangorestframework-simplejwt` (access + refresh).
- Rutas de obtención y refresco de token: `/api/auth/token/` y `/api/auth/token/refresh/`.
- Permisos por recurso: catálogo público para lectura; mutaciones de catálogo solo para `is_staff`; pedidos solo para usuarios autenticados.
- Cliente React con token guardado en un solo lugar (`authStorage` + interceptor Axios), refresco automático ante `401` y cierre de sesión si el refresco falla.
- Verificación de que el servidor recalcula totales desde la base de datos y filtra pedidos por dueño (el pedido ajeno responde `404`).
- Claves y orígenes movidos a variables de entorno.

## Registro de trabajo

| Parte | Pasos | Responsable |
|---|---:|---|
| JWT en servidor, rutas y configuración | 1-4 | Yajaira Mancilla |
| Permisos por recurso | 5 | Yajaira Mancilla |
| Cliente React: token, interceptor y refresco | 6-7 | Yajaira Mancilla |
| Total del servidor, acceso indebido y variables de entorno | 8-10 | Yajaira Mancilla |
| Auditoría, entregable y repositorio | 11-12 | Yajaira Mancilla |

---

## 1. Autenticación por token en la API (pasos 1-4)

### 1.1 Instalación y configuración

Se instaló `djangorestframework-simplejwt` en `server/requirements.txt` y se configuró en `server/config/settings.py`:

```python
REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": [
        "rest_framework_simplejwt.authentication.JWTAuthentication",
    ],
    "DEFAULT_PERMISSION_CLASSES": [
        "rest_framework.permissions.IsAuthenticated",
    ],
    ...
}

SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(minutes=15),
    "REFRESH_TOKEN_LIFETIME": timedelta(days=1),
    "ROTATE_REFRESH_TOKENS": False,
    "AUTH_HEADER_TYPES": ("Bearer",),
}
```

### 1.2 Rutas de token

En `server/accounts/urls.py` se declararon las rutas:

```python
path("token/", TokenObtainPairView.as_view(), name="token_obtain_pair"),
path("token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
```

También se adaptó `POST /api/auth/login/` para devolver `{access, refresh, user}`.

### 1.3 Prueba sin token y con token

| Petición | Cabecera | Resultado esperado |
|---|---|---:|
| `GET /api/orders/` | sin `Authorization` | `401 Unauthorized` |
| `GET /api/orders/` | `Authorization: Bearer <access>` | `200 OK` (solo pedidos del usuario) |
| `POST /api/auth/token/` | credenciales válidas | `200 OK` con `access` y `refresh` |
| `POST /api/auth/token/refresh/` | `{refresh: ...}` | `200 OK` con nuevo `access` |

**Explicación:** el endpoint de pedidos exige identidad. Sin token el servidor rechaza la petición antes de consultar datos; con token válido identifica al usuario y filtra el queryset por `user=request.user`.

---

## 2. Permisos por recurso (paso 5)

Se ajustó el catálogo en `server/catalog/views.py` con una clase de permiso explícita:

```python
class IsStaffOrReadOnly(BasePermission):
    """Public catalog reads; only store staff can create, update or delete."""

    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return True
        return bool(request.user and request.user.is_authenticated and request.user.is_staff)
```

| Recurso | Sin token | Token cliente | Token staff |
|---|---|---|---|
| `GET /api/catalog/products/` | 200 | 200 | 200 |
| `POST /api/catalog/products/` | 401 | 403 | 201 |
| `PATCH/DELETE /api/catalog/products/:id/` | 401 | 403 | 200/204 |
| `GET/POST /api/orders/` | 401 | 200/201 (propios) | 200/201 (propios) |

**Resultado:** el catálogo se lee sin identificarse; crear/modificar/eliminar productos queda solo para personal de tienda (`is_staff`); pedidos exigen token.

---

## 3. Cliente React: token en un solo lugar y refresco (pasos 6-7)

### 3.1 Almacenamiento del token

`client/src/lib/authStorage.js` guarda `access`, `refresh` y `user` en `localStorage` bajo una sola clave (`dae15.auth`). Ningún componente escribe tokens directamente.

### 3.2 Interceptor Axios

`client/src/services/apiClient.js`:

- Lee el access token en cada petición y agrega `Authorization: Bearer <access>`.
- Ante `401` (excepto login/refresh), intenta una sola vez `POST /api/auth/token/refresh/`.
- Si el refresco funciona, reintenta la petición original con el nuevo access token.
- Si el refresco falla, limpia la sesión y emite `dae15:unauthorized`.

```javascript
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error?.response?.status;
    const original = error?.config || {};
    const url = String(original.url || "");

    if (status === 401 && !original._retry && !shouldSkipRefresh(url)) {
      original._retry = true;
      try {
        const access = await refreshAccessToken();
        original.headers = original.headers || {};
        original.headers.Authorization = `Bearer ${access}`;
        return apiClient(original);
      } catch {
        clearAuth();
        window.dispatchEvent(new Event("dae15:unauthorized"));
        return Promise.reject(error);
      }
    }
    ...
  },
);
```

### 3.3 Cierre de sesión por caducidad

`AuthContext` escucha `dae15:unauthorized`, limpia el estado y `App.jsx` navega a `#/login`. Así el usuario no queda en una pantalla protegida con sesión inválida.

---

## 4. Total del servidor y acceso indebido (pasos 8-9)

### 4.1 Total calculado por el servidor

Se probó enviar un total manipulado desde el cliente. El endpoint `POST /api/orders/` usa `OrderCreateSerializer`, que solo acepta `lines` (`product_id`, `quantity`); no acepta ni usa `total` ni `price` enviados por el cliente. El total se recalcula con precios de la base de datos:

```python
total = money(
    sum(
        (products[product_id].price * quantity for product_id, quantity in requested.items()),
        Decimal("0"),
    )
)
order = Order.objects.create(user=request.user, total=total)
```

**Resultado:** aunque el cliente envíe un total alterado, la API lo ignora y guarda el total calculado desde el catálogo. No se requirió corrección adicional porque el servidor ya no confiaba en el total del cliente.

### 4.2 Acceso indebido a pedidos ajenos

`OrderQuerysetMixin` filtra por dueño:

```python
def get_queryset(self):
    return Order.objects.filter(user=self.request.user).prefetch_related("items__product")
```

`OrderDetailView` usa ese queryset, por lo que pedir el pedido de otro usuario con un token válido devuelve `404 Not Found` (no `403`, para no revelar existencia). No se requirió corrección adicional.

---

## 5. Variables de entorno (paso 10)

| Variable | Dónde | Archivo de ejemplo |
|---|---|---|
| `DJANGO_SECRET_KEY` | servidor | `server/.env.example` |
| `CORS_ALLOWED_ORIGINS` | servidor | `server/.env.example` |
| `VITE_API_BASE_URL` | cliente | `client/.env.example` |

En React, `VITE_API_BASE_URL` se empaqueta en el código del navegador: solo va la dirección del API, nunca un secreto. `.env` y `.env.local` están ignorados por git.

---

## 6. Auditoría de seguridad (paso 11)

Lista de comprobaciones aplicada sobre la tienda:

| # | Comprobación | Hallazgo | Corrección aplicada | Estado |
|---:|---|---|---|---|
| 1 | Autenticación en endpoints sensibles | Pedidos ya exigían token; catálogo permitía escritura a cualquiera por `AllowAny` en `ModelViewSet` | Se creó `IsStaffOrReadOnly` y se aplicó a categorías y productos | Corregido |
| 2 | Tokens con caducidad | Token DRF authtoken no caducaba | Migración a JWT con access 15 min y refresh 1 día | Corregido |
| 3 | Refresco y cierre de sesión | No existía refresco | Interceptor Axios con retry único y logout por refresco fallido | Corregido |
| 4 | Total calculado en servidor | El servidor ya recalculaba desde BD | Se verificó enviando total manipulado; no usó el valor del cliente | Verificado |
| 5 | IDOR en pedidos | Queryset ya filtraba por `request.user` | Se verificó acceso a pedido ajeno; responde 404 | Verificado |
| 6 | Secretos en código | `CORS_ALLOWED_ORIGINS` hardcodeado; `SECRET_KEY` ya venía de entorno | CORS leído desde `CORS_ALLOWED_ORIGINS`; se añadió `.env.example` | Corregido |
| 7 | Cabecera Authorization en cliente | Se enviaba `Token ...` | Se cambió a `Bearer ...` en interceptor | Corregido |
| 8 | Almacenamiento de token | Token en `localStorage` (riesgo XSS aceptado en laboratorio; no en consola ni repartido por componentes) | Centralizado en `authStorage.js` | Mitigado |
| 9 | CORS restrictivo | Sin wildcard, pero orígenes hardcodeados | Se movió a variable de entorno, sin `*` | Corregido |
| 10 | HTTPS / cookies seguras | Entorno de laboratorio local sin TLS | Pendiente para despliegue real: HTTPS, cookies `Secure/HttpOnly` si se usan, HSTS | Pendiente |
| 11 | Rate limiting / throttling | No configurado en DRF | Pendiente: agregar throttling en login/token y endpoints sensibles | Pendiente |
| 12 | Validación de entrada | DRF serializers validan tipos/campos; producto/stock validados en servidor | Se mantiene validación server-side; no confiar en cliente | Verificado |

---

## 7. Repositorio y entrega (paso 12)

- Se creó la carpeta `Semana 15/` a partir de `Semana 14/`.
- Se agregó `djangorestframework-simplejwt` y se configuraron rutas/ajustes JWT.
- Se actualizó el cliente React para Bearer + refresh.
- Se añadieron `.env.example` en server y client; `.env`/`.env.local` quedan fuera del repositorio.
- No se incluyen `db.sqlite3`, `.venv`, `node_modules`, `__pycache__`, ni archivos `.env` reales.

**Nota:** no se realizó `git push` por indicación del usuario.

---

## Conclusiones

La seguridad de la tienda no depende de ocultar botones en el cliente: depende de que el servidor autentique, autorice y recalcule datos críticos. JWT permite sesiones sin estado con caducidad corta; el refresh mejora experiencia sin eliminar el control de expiración. Los permisos por recurso evitan que un usuario autenticado actúe como administrador, y filtrar pedidos por dueño evita IDOR. Las variables de entorno separan configuración sensible del código fuente.
