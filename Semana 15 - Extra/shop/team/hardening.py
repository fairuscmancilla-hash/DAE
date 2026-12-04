"""TUS ajustes de producción (tarea 5b): HTTPS, cookies, hosts y clave."""
from django.core.exceptions import ImproperlyConfigured

ONE_YEAR = 365 * 24 * 60 * 60  # 31536000 seconds


def production_settings(env):
    """Production settings built from the environment `env` (a dict). Refuses weak or open values."""
    secret_key = str(env.get("DJANGO_SECRET_KEY", "")).strip()
    if len(secret_key) < 32 or secret_key.startswith("dev-"):
        raise ImproperlyConfigured(
            "DJANGO_SECRET_KEY debe venir del entorno, tener al menos 32 caracteres y no ser la de desarrollo."
        )

    hosts = [h.strip() for h in str(env.get("DJANGO_ALLOWED_HOSTS", "")).split(",") if h.strip()]
    if not hosts or "*" in hosts:
        raise ImproperlyConfigured(
            "DJANGO_ALLOWED_HOSTS debe listar los dominios de la tienda separados por comas, sin '*'."
        )

    return {
        "SECRET_KEY": secret_key,
        "ALLOWED_HOSTS": hosts,
        "DEBUG": False,
        "SECURE_SSL_REDIRECT": True,
        "SESSION_COOKIE_SECURE": True,
        "CSRF_COOKIE_SECURE": True,
        "SECURE_HSTS_SECONDS": ONE_YEAR,
        "SECURE_HSTS_INCLUDE_SUBDOMAINS": True,
        "SECURE_CONTENT_TYPE_NOSNIFF": True,
        "SECURE_PROXY_SSL_HEADER": ("HTTP_X_FORWARDED_PROTO", "https"),
    }
