# Evidencias — Laboratorio 14

Capturas y salidas generadas contra la API real (`127.0.0.1:8003`) y el cliente real (`127.0.0.1:5175`).

## Capturas

| Archivo | Qué demuestra |
|---------|----------------|
| `capturas/01-catalogo.png` | Catálogo con 9 productos, cabecera, contador del carrito e ingreso disponible. |
| `capturas/02-carrito.png` | Carrito con líneas, cantidades, subtotal y total referencial. |
| `capturas/03-detalle-producto.png` | Vista de detalle con opción de agregar al carrito. |
| `capturas/04-login.png` | Formulario de ingreso controlado. |
| `capturas/05-login-error.png` | Error visible tras credenciales inválidas (`400`). |
| `capturas/06-carrito-con-sesion.png` | Carrito compartido con la identidad visible en la cabecera. |
| `capturas/07-mis-pedidos.png` | Pedido confirmado y listado para el usuario autenticado. |
| `capturas/08-admin-pedidos.png` | Pedido creado visible en el administrador de Django. |
| `capturas/09-vista-movil.png` | Comportamiento responsive en viewport móvil. |
| `capturas/10-ultima-unidad-409.png` | Segundo pedido rechazado por falta de stock, con el error en la interfaz. |
| `capturas/11-admin-pedidos-final.png` | Dos pedidos en la base después del escenario de última unidad. |
| `capturas/12-admin-usuarios.png` | Usuarios de prueba `cliente1` y `cliente2` en el administrador. |
| `capturas/13-estructura-proyecto.png` | Estructura de carpetas y archivos principales. |

## Salidas de pruebas y API

| Archivo | Contenido |
|---------|-----------|
| `playwright-e2e.txt` | Recorrido E2E: catálogo, persistencia, carrito, login fallido/correcto, pedido `201` y admin. |
| `ultima-unidad.txt` | Stock 1, primer pedido `201`, segundo `409`, stock final 0 y mensaje de la interfaz. |
| `api-auth.txt` | Login válido `200`, login inválido `400`, pedidos sin token `401` y con token `200`. |
| `pruebas-servidor.txt` | Salida completa de Django: **85 pruebas, OK**. |
| `pruebas-cliente.txt` | Salida de Vitest: **12 archivos, 43 pruebas, OK**. |
| `build-cliente.txt` | Build de producción de Vite. |

## Reproducir

### Pruebas del servidor

```powershell
cd "Semana 14/server"
& .venv/Scripts/python.exe manage.py test
```

### Pruebas del cliente

```powershell
cd "Semana 14/client"
npm test
npm run build
```

### API de autenticación

Con el servidor encendido y `cliente1` creado:

```powershell
$body = @{ username = "cliente1"; password = "<contraseña local>" } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri "http://127.0.0.1:8003/api/auth/login/" -ContentType "application/json" -Body $body
```

El token real no se conserva en las evidencias: en `api-auth.txt` aparece redactado.

## Nota

Las capturas se generaron con Chrome headless y Playwright para que el resultado no dependa de una ventana visible. La base SQLite, los artefactos de build y las dependencias locales no se versionan.
