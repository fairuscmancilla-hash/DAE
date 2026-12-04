# Evidencia técnica — Semana 15

## Seguridad implementada

- JWT con `djangorestframework-simplejwt`.
- Rutas: `/api/auth/token/`, `/api/auth/token/refresh/`, `/api/auth/login/`, `/api/auth/me/`.
- Permiso por defecto: `IsAuthenticated`.
- Catálogo: lectura pública, mutaciones solo `is_staff` (`IsStaffOrReadOnly`).
- Pedidos: `IsAuthenticated` + queryset filtrado por `request.user`.
- Cliente: `authStorage` centraliza tokens; interceptor Axios agrega Bearer, refresca en 401 y cierra sesión si falla.
- Configuración sensible por entorno: `DJANGO_SECRET_KEY`, `CORS_ALLOWED_ORIGINS`, `VITE_API_BASE_URL`.

## Comprobaciones manuales sugeridas

```powershell
# Token
curl -X POST http://127.0.0.1:8003/api/auth/token/ -H "Content-Type: application/json" -d "{\"username\":\"<user>\",\"password\":\"<pass>\"}"

# Pedidos sin token -> 401
curl http://127.0.0.1:8003/api/orders/

# Pedidos con token -> 200
curl http://127.0.0.1:8003/api/orders/ -H "Authorization: Bearer <access>"
```
