# Evidencias — Semana 15

Generadas contra la API real (`127.0.0.1:8013`) y el cliente real (`127.0.0.1:5185`). Los tokens nunca se imprimen y las contraseñas se leen del `.env` local, que no se sube.

| Archivo | Qué demuestra |
|---------|---------------|
| `api-seguridad.txt` | Pasos 3, 4, 5, 8 y 9: par de tokens y refresco, pedidos sin token (401) y con Bearer (200), matriz de permisos del catálogo (sin token / cliente / staff), total manipulado recalculado y pedido ajeno 404. |
| `cliente-sesion.txt` | Paso 7 en el navegador: login, refresco automático ante access caducado y vuelta a `#/login` si el refresh también vence. |
| `pruebas-servidor.txt` | `manage.py test -v 2`: 94 pruebas, OK. |
| `pruebas-cliente.txt` | Vitest: 13 archivos, 46 pruebas, OK. |
| `build-cliente.txt` | Build de producción del cliente. |
| `capturas/01-login-fallido.png` | Error visible con contraseña incorrecta. |
| `capturas/02-login-correcto.png` | Sesión iniciada. |
| `capturas/03-mis-pedidos-con-token.png` | Pedido con el total del servidor (S/ 179.80) aunque se envió S/ 0.01. |
| `capturas/04-refresco-automatico.png` | Tras el refresco la persona sigue en Mis pedidos. |
| `capturas/05-sesion-vencida-vuelve-a-ingreso.png` | Refresh inválido: sesión cerrada y pantalla de ingreso. |
| `capturas/06-catalogo-publico-sin-sesion.png` | Catálogo legible sin identificarse. |

## Reproducir

```powershell
cd "Semana 15/server"
.venv\Scripts\python.exe manage.py runserver 127.0.0.1:8003
# en otra terminal, desde Semana 15/
server\.venv\Scripts\python.exe scripts\api_evidence.py
```
