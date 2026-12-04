from decimal import Decimal, ROUND_HALF_UP

from django.db import transaction
from rest_framework import serializers
from rest_framework.exceptions import APIException

from catalog.models import Product

from .models import Order, OrderItem

CENT = Decimal("0.01")


def money(value):
    return Decimal(value).quantize(CENT, rounding=ROUND_HALF_UP)


class InsufficientStock(APIException):
    status_code = 409
    default_detail = "No hay stock suficiente para completar el pedido."
    default_code = "insufficient_stock"


class OrderLineSerializer(serializers.Serializer):
    product_id = serializers.IntegerField(min_value=1)
    quantity = serializers.IntegerField(min_value=1)


class OrderCreateSerializer(serializers.Serializer):
    """Only product ids and quantities are accepted: the client never sets prices."""

    lines = OrderLineSerializer(many=True, allow_empty=False)

    def validate_lines(self, lines):
        seen = set()
        for line in lines:
            product_id = line["product_id"]
            if product_id in seen:
                raise serializers.ValidationError(
                    "Cada producto debe aparecer una sola vez; ajusta la cantidad."
                )
            seen.add(product_id)
        return lines

    def create(self, validated_data):
        request = self.context["request"]
        requested = {
            line["product_id"]: line["quantity"] for line in validated_data["lines"]
        }

        with transaction.atomic():
            products = {
                product.id: product
                for product in Product.objects.select_for_update().filter(
                    id__in=requested
                )
            }
            missing = sorted(set(requested) - set(products))
            if missing:
                raise serializers.ValidationError(
                    {"lines": f"Producto(s) inexistente(s): {', '.join(map(str, missing))}."}
                )

            for product_id, quantity in requested.items():
                product = products[product_id]
                if quantity > product.stock:
                    raise InsufficientStock(
                        {
                            "detail": (
                                f"Stock insuficiente para «{product.name}»: "
                                f"quedan {product.stock} unidad(es)."
                            ),
                            "product_id": product_id,
                            "available": product.stock,
                        }
                    )

            total = money(
                sum(
                    (products[product_id].price * quantity for product_id, quantity in requested.items()),
                    Decimal("0"),
                )
            )
            order = Order.objects.create(user=request.user, total=total)

            items = []
            for product_id, quantity in requested.items():
                product = products[product_id]
                items.append(
                    OrderItem(
                        order=order,
                        product=product,
                        quantity=quantity,
                        unit_price=product.price,
                    )
                )
                product.stock -= quantity
                product.save(update_fields=["stock", "updated_at"])
            OrderItem.objects.bulk_create(items)

        return order


class OrderItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)
    product_image_url = serializers.SerializerMethodField()
    subtotal = serializers.SerializerMethodField()

    class Meta:
        model = OrderItem
        fields = [
            "id",
            "product",
            "product_name",
            "product_image_url",
            "quantity",
            "unit_price",
            "subtotal",
        ]

    def get_product_image_url(self, obj) -> str | None:
        if not obj.product.image:
            return None
        request = self.context.get("request")
        if request is not None:
            return request.build_absolute_uri(obj.product.image.url)
        return obj.product.image.url

    def get_subtotal(self, obj) -> str:
        return str(money(obj.unit_price * obj.quantity))


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    item_count = serializers.SerializerMethodField()
    status_label = serializers.CharField(source="get_status_display", read_only=True)

    class Meta:
        model = Order
        fields = [
            "id",
            "created_at",
            "status",
            "status_label",
            "total",
            "item_count",
            "items",
        ]

    def get_item_count(self, obj) -> int:
        return sum(item.quantity for item in obj.items.all())
