# Tabla de la API — Laboratorio 14

Base: `http://127.0.0.1:8003`  
Autenticación: token de DRF en `Authorization: Token <token>` para las rutas protegidas.

## Autenticación

| Método | Ruta | Descripción | Respuesta principal |
|--------|------|-------------|---------------------|
| POST | `/api/auth/login/` | Valida usuario y contraseña, emite o reutiliza el token | `200 {token, user}`; `400` si falla |
| POST | `/api/auth/logout/` | Elimina el token actual | `204` |
| GET | `/api/auth/me/` | Devuelve la identidad del token | `200` con el usuario |

## Pedidos

| Método | Ruta | Descripción | Respuesta principal |
|--------|------|-------------|---------------------|
| GET | `/api/orders/` | Lista solo los pedidos del usuario autenticado | `{count, results[]}` |
| POST | `/api/orders/` | Crea el pedido, calcula total y descuenta stock | `201` con el pedido; `400` por datos inválidos; `409` por stock |
| GET | `/api/orders/<id>/` | Detalle de un pedido del usuario | `200`; `404` si es de otro usuario |

Cuerpo de creación:

```json
{
  "lines": [
    { "product_id": 2, "quantity": 2 },
    { "product_id": 4, "quantity": 1 }
  ]
}
```

## Catálogo

| Método | Ruta | Descripción | Respuesta principal |
|--------|------|-------------|---------------------|
| GET | `/api/catalog/products/` | Lista paginada con categoría anidada | `{count, next, previous, results[]}` |
| GET | `/api/catalog/products/?category=<id>` | Filtra por categoría | Lista filtrada |
| GET | `/api/catalog/products/?search=<texto>` | Busca por nombre, descripción o categoría | Lista filtrada |
| GET | `/api/catalog/products/<id>/` | Detalle de producto | Producto con categoría |
| POST | `/api/catalog/products/` | Alta con `category_id` e imagen | `201` |
| PUT / PATCH | `/api/catalog/products/<id>/` | Edición | `200` |
| DELETE | `/api/catalog/products/<id>/` | Borrado | `204` |
| GET | `/api/catalog/categories/` | Lista con `product_count` | `{count, results[]}` |
| GET | `/api/catalog/categories/<id>/` | Detalle de categoría | Categoría con `product_count` |
| POST | `/api/catalog/categories/` | Alta de categoría | `201` |
| PUT / PATCH | `/api/catalog/categories/<id>/` | Edición | `200` |
| DELETE | `/api/catalog/categories/<id>/` | Borrado | `204` |

## Documentación generada

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/schema/` | Esquema OpenAPI legible por máquina |
| GET | `/api/docs/` | Swagger UI |

## Ejemplo de producto

`GET /api/catalog/products/?page_size=20`

```json
{
  "count": 9,
  "results": [
    {
      "id": 2,
      "name": "Green tea 100 g",
      "price": "9.50",
      "stock": 40,
      "image_url": "http://127.0.0.1:8003/media/products/green-tea.png",
      "category": {
        "id": 1,
        "name": "Drinks",
        "description": "Café, té y bebidas para la semana.",
        "product_count": 3
      }
    }
  ]
}
```
