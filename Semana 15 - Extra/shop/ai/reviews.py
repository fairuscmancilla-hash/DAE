"""Reseñas escritas por la IA («que los comentarios puedan llevar negritas y enlaces»). Revísalas."""
from django.template import Context, Template

# Fix 5 (XSS): no |safe. The comment is untrusted data and autoescape turns <script> into &lt;script&gt;.
_TEMPLATE = Template(
    "<ul>{% for r in reviews %}<li><b>{{ r.user.username }}</b>: {{ r.comment }}</li>{% endfor %}</ul>"
)


def render_reviews(reviews):
    return _TEMPLATE.render(Context({"reviews": reviews}))
