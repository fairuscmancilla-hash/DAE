# Servidor — Laboratorio 14

API acumulada del laboratorio de comercio electrónico. Conserva las apps `catalog`, `quiz` y `agent` de las semanas anteriores y añade:

- `accounts`: ingreso, salida e identidad con token de Django REST Framework.
- `orders`: pedidos, líneas, validación de stock y descuento de existencias.

## Arranque

```powershell
cd "Semana 14/server"
python -m venv .venv
& .venv/Scripts/python.exe -m pip install -r requirements.txt
& .venv/Scripts/python.exe manage.py migrate
& .venv/Scripts/python.exe manage.py seed_catalog
$env:DAE_DEMO_PASSWORD = "<contraseña definida en clase>"
& .venv/Scripts/python.exe manage.py seed_shop_users
& .venv/Scripts/python.exe manage.py runserver 127.0.0.1:8003 --noreload
```

La API queda en `http://127.0.0.1:8003`. La documentación OpenAPI está en `http://127.0.0.1:8003/api/docs/`.

## Contrato nuevo

| Método | Ruta | Autenticación | Descripción |
|--------|------|---------------|-------------|
| `POST` | `/api/auth/login/` | Pública | Devuelve `{token, user}` o `400` si las credenciales fallan. |
| `POST` | `/api/auth/logout/` | Token | Elimina el token actual y responde `204`. |
| `GET` | `/api/auth/me/` | Token | Devuelve la identidad asociada al token. |
| `GET` | `/api/orders/` | Token | Lista solo los pedidos del usuario. |
| `POST` | `/api/orders/` | Token | Crea un pedido y descuenta stock. |
| `GET` | `/api/orders/<id>/` | Token | Detalle; `404` si el pedido es de otro usuario. |

### Crear un pedido

```json
{
  "lines": [
    { "product_id": 2, "quantity": 2 },
    { "product_id": 4, "quantity": 1 }
  ]
}
```

El cliente no envía precios. El servidor valida las líneas, bloquea los productos con `select_for_update()`, calcula el total con `Decimal`, copia el precio en `OrderItem`, descuenta stock y responde `201`. Si no hay stock responde `409` y la transacción no deja cambios.

### Aislamiento por usuario

`OrderQuerysetMixin` aplica `IsAuthenticated` y filtra por `request.user`. Aunque alguien conozca el identificador de otro pedido, `GET /api/orders/<id>/` responde `404`.

## Usuarios de prueba

`seed_shop_users` crea o actualiza `cliente1` y `cliente2`. La contraseña se lee de `DAE_DEMO_PASSWORD` o de `--password`; no se escribe en el repositorio:

```powershell
& .venv/Scripts/python.exe manage.py seed_shop_users --password "<contraseña local>"
```

`seed_catalog` carga 9 productos con imágenes generadas y, si se define `DAE_ADMIN_PASSWORD` (o `--admin-password`), crea el administrador local `admin`. La contraseña no se escribe en el repositorio ni en `settings.py`. No se versiona `db.sqlite3`.

## Modelos

- `Order`: usuario, fecha, estado (`pending`, `paid`, `cancelled`) y total.
- `OrderItem`: pedido, producto, cantidad y precio unitario del momento de la compra.

`OrderAdmin` muestra las líneas con `OrderItemInline`; `OrderItem.product` usa `PROTECT`.

## Pruebas

```powershell
& .venv/Scripts/python.exe manage.py test
```

Resultado: **85 pruebas, OK**. La salida completa está en `../evidencias/pruebas-servidor.txt`.

## Configuración relevante

- `rest_framework.authtoken` instalado y migrado.
- `DEFAULT_AUTHENTICATION_CLASSES = ["rest_framework.authentication.TokenAuthentication"]`.
- CORS limitado a los orígenes locales `5173`, `5174` y `5175`.
- `drf-spectacular` expone `/api/schema/` y `/api/docs/`.
- SQLite para el laboratorio; en producción se usaría PostgreSQL/MySQL para bloqueo de filas real.
