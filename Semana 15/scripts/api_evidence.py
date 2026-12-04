"""Exercise the running API like a REST client and print the evidence for the lab (steps 3, 4, 5, 8, 9).

Usage (with the server running on 127.0.0.1:8003 and server/.env holding the local passwords):
    server/.venv/Scripts/python.exe scripts/api_evidence.py > evidencias/api-seguridad.txt

Tokens are never printed: only their length and the first characters of the JWT header.
"""
import json
import os
from pathlib import Path

import requests

API = os.environ.get("API_URL", "http://127.0.0.1:8003/api")
ENV_FILE = Path(__file__).resolve().parent.parent / "server" / ".env"


def env(name):
    for line in ENV_FILE.read_text(encoding="utf-8").splitlines():
        if line.startswith(f"{name}="):
            return line.split("=", 1)[1]
    raise SystemExit(f"{name} no está en server/.env")


def show(label, response, body=True):
    print(f"{label} -> HTTP {response.status_code}")
    if body:
        try:
            data = response.json()
        except ValueError:
            return
        print("   " + json.dumps(redact(data), ensure_ascii=False)[:300])


def redact(data):
    if isinstance(data, dict):
        return {k: (f"<jwt {len(v)} caracteres>" if k in ("access", "refresh") else redact(v)) for k, v in data.items()}
    if isinstance(data, list):
        return [redact(x) for x in data]
    return data


def bearer(token):
    return {"Authorization": f"Bearer {token}"}


def login(username, password):
    return requests.post(f"{API}/auth/token/", json={"username": username, "password": password}, timeout=10)


demo = env("DAE_DEMO_PASSWORD")
admin = env("DAE_ADMIN_PASSWORD")

print("== Paso 3: obtención y refresco del token (POST /api/auth/token/ y /refresh/)")
ok = login("cliente1", demo)
show("token con credenciales válidas", ok)
show("token con contraseña incorrecta", login("cliente1", "incorrecta"))
pair = ok.json()
refreshed = requests.post(f"{API}/auth/token/refresh/", json={"refresh": pair["refresh"]}, timeout=10)
show("refresh con refresh válido", refreshed)
show("refresh con refresh inventado", requests.post(f"{API}/auth/token/refresh/", json={"refresh": "x.y.z"}, timeout=10))
print(f"   cabecera del JWT de acceso: {pair['access'][:20]}... (tipo Bearer, vida 15 minutos)")
access1 = pair["access"]
access2 = login("cliente2", demo).json()["access"]
staff = login("admin", admin).json()["access"]

print("\n== Paso 4: listado de pedidos sin token y con token")
show("GET /api/orders/ sin Authorization", requests.get(f"{API}/orders/", timeout=10))
show("GET /api/orders/ con Authorization: Bearer <access>", requests.get(f"{API}/orders/", headers=bearer(access1), timeout=10))
show("GET /api/orders/ con el esquema viejo 'Token <...>'",
     requests.get(f"{API}/orders/", headers={"Authorization": "Token abc"}, timeout=10))

print("\n== Paso 5: permisos por recurso (catálogo)")
products = requests.get(f"{API}/catalog/products/", timeout=10)
product_id = products.json()["results"][0]["id"]
category_id = products.json()["results"][0]["category"]["id"]
body = {"name": "Prueba de permisos", "description": "Creado por la evidencia.", "price": "1.00", "stock": 1,
        "category_id": category_id}
for who, headers in (("sin token", {}), ("token de cliente", bearer(access1)), ("token de staff", bearer(staff))):
    print(f"-- {who}")
    show("   GET    /api/catalog/products/", requests.get(f"{API}/catalog/products/", headers=headers, timeout=10), False)
    show("   PATCH  /api/catalog/products/{id}/ (stock)",
         requests.patch(f"{API}/catalog/products/{product_id}/", json={"stock": 50}, headers=headers, timeout=10), False)
    png = Path(__file__).resolve().parent.parent / "server" / "media" / "products"
    image = next(png.glob("*.png"))
    with image.open("rb") as handle:
        created = requests.post(f"{API}/catalog/products/", data=body, files={"image": handle}, headers=headers, timeout=10)
    show("   POST   /api/catalog/products/", created, False)
    if created.status_code == 201:
        show("   DELETE /api/catalog/products/{nuevo}/",
             requests.delete(f"{API}/catalog/products/{created.json()['id']}/", headers=headers, timeout=10), False)
    else:
        show("   DELETE /api/catalog/products/{id}/",
             requests.delete(f"{API}/catalog/products/{product_id}/", headers=headers, timeout=10), False)

print("\n== Paso 8: total manipulado enviado desde el cliente")
price = requests.get(f"{API}/catalog/products/{product_id}/", timeout=10).json()["price"]
manipulated = {"total": "0.01", "lines": [{"product_id": product_id, "quantity": 2, "price": "0.01"}]}
print(f"   cuerpo enviado: {json.dumps(manipulated)}  (precio real en BD: {price})")
created = requests.post(f"{API}/orders/", json=manipulated, headers=bearer(access1), timeout=10)
show("POST /api/orders/ con total y precio manipulados", created)
order_id = created.json()["id"]
saved = requests.get(f"{API}/orders/{order_id}/", headers=bearer(access1), timeout=10).json()
print(f"   la API guardó: total={saved['total']}, unit_price={saved['items'][0]['unit_price']}")

print("\n== Paso 9: acceso indebido al pedido de otro usuario")
show(f"GET /api/orders/{order_id}/ con el token de su dueño (cliente1)",
     requests.get(f"{API}/orders/{order_id}/", headers=bearer(access1), timeout=10), False)
show(f"GET /api/orders/{order_id}/ con el token de cliente2",
     requests.get(f"{API}/orders/{order_id}/", headers=bearer(access2), timeout=10))
