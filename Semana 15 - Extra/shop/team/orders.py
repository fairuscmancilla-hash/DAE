"""TUS pedidos (tareas 2 y 3). El servidor decide el precio; cada pedido es solo de su dueño."""
from django.db import transaction
from django.http import Http404
from rest_framework import permissions, status
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from shop.models import Order, OrderItem, Product
from shop.serializers import order_dict

MAX_QUANTITY = 20


def parse_items(raw):
    """Keep only product id and quantity from the client; anything else (price, total) is ignored."""
    if not isinstance(raw, list) or not raw:
        raise ValidationError({"items": "debe ser una lista con al menos un producto"})
    wanted = {}
    for item in raw:
        if not isinstance(item, dict):
            raise ValidationError({"items": "cada producto es un objeto {product, quantity}"})
        product_id, quantity = item.get("product"), item.get("quantity")
        # bool is an int subclass in Python: True must not count as quantity 1.
        if type(product_id) is not int or type(quantity) is not int:
            raise ValidationError({"items": "product y quantity deben ser enteros"})
        if not 1 <= quantity <= MAX_QUANTITY:
            raise ValidationError({"items": f"la cantidad va de 1 a {MAX_QUANTITY}"})
        wanted[product_id] = wanted.get(product_id, 0) + quantity
    return wanted


class OrderListCreateView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        orders = Order.objects.filter(owner=request.user).prefetch_related("items").order_by("id")
        return Response([order_dict(o) for o in orders])

    def post(self, request):
        """Create the order with prices from the database. All or nothing: any bad item rolls back."""
        data = request.data if isinstance(request.data, dict) else {}
        wanted = parse_items(data.get("items"))
        with transaction.atomic():
            products = Product.objects.select_for_update().in_bulk(list(wanted))
            order = Order.objects.create(owner=request.user, total=0)
            total = 0
            for product_id, quantity in wanted.items():
                product = products.get(product_id)
                if product is None or not product.is_active:
                    raise ValidationError({"items": f"el producto {product_id} no está a la venta"})
                if product.stock < quantity:
                    raise ValidationError({"items": f"no hay stock suficiente de {product.name}"})
                OrderItem.objects.create(order=order, product=product, quantity=quantity, unit_price=product.price)
                total += product.price * quantity
                product.stock -= quantity
                product.save(update_fields=["stock"])
            order.total = total
            order.save(update_fields=["total"])
        return Response(order_dict(order), status=status.HTTP_201_CREATED)


class OrderDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):
        """The order of another person answers exactly like one that does not exist (404)."""
        order = Order.objects.filter(pk=pk, owner=request.user).prefetch_related("items").first()
        if order is None:
            raise Http404("No existe ese pedido.")
        return Response(order_dict(order))
