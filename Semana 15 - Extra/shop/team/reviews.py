"""TUS reseñas (tarea 4). El comentario lo escribe cualquiera: es dato no confiable."""
from django.template import Context, Engine

# A standalone engine with autoescape on (the default): every {{ value }} is HTML-escaped.
REVIEWS_TEMPLATE = Engine(autoescape=True).from_string(
    "<ul>{% for r in reviews %}<li><b>{{ r.user.username }}</b> {{ r.comment }}</li>{% endfor %}</ul>"
)


def render_reviews(reviews):
    """HTML list of reviews. The comment is stored as written and escaped here, when it is shown."""
    return REVIEWS_TEMPLATE.render(Context({"reviews": list(reviews)}))
