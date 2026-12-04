"""TU manejo de secretos (tarea 5a). Un secreto no se escribe en el código."""
import os

from django.core.exceptions import ImproperlyConfigured

PLACEHOLDER = "CHANGE-ME"


def payment_key():
    """Return the payment provider key from the PAYMENT_API_KEY environment variable, never a default."""
    key = os.environ.get("PAYMENT_API_KEY", "").strip()
    if not key or key == PLACEHOLDER:
        raise ImproperlyConfigured(
            "Falta PAYMENT_API_KEY: defínela en el entorno (o en tu .env local, que no se sube) "
            "con la clave que entrega el proveedor de pagos. No se usa ningún valor por defecto."
        )
    return key
