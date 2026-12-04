# Evidencias — Semana 15

Este directorio debe contener las capturas solicitadas por la guía:

- Obtención de token (`POST /api/auth/token/` o `/api/auth/login/`).
- `GET /api/orders/` sin token (401) y con `Authorization: Bearer <access>` (200).
- Catálogo público sin token y rechazo 401/403 al mutar producto sin staff.
- Prueba de total manipulado: petición enviada, respuesta/registro guardado por la API.
- Prueba de acceso indebido: token de usuario A consultando pedido de usuario B -> 404.
- Capturas del cliente: login, refresco/caducidad y navegación a ingreso.

> Las capturas se agregan al ejecutar la aplicación en el entorno local.
