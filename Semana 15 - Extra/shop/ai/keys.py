"""Clave del proveedor de pagos, escrita por la IA («para que funcione sin configurar nada»). Revísala.

Fix 6: the key that was written here is treated as leaked (it is in the repository history) and must be
rotated with the provider. The code now reads it from the PAYMENT_API_KEY environment variable only.
"""
import os

from django.core.exceptions import ImproperlyConfigured


def payment_key():
    key = os.environ.get("PAYMENT_API_KEY", "").strip()
    if not key or key == "CHANGE-ME":
        raise ImproperlyConfigured(
            "Falta PAYMENT_API_KEY: defínela en el entorno con la clave NUEVA que entregue el proveedor "
            "(la que estuvo en el código está filtrada y se rota)."
        )
    return key
