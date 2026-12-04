from decimal import Decimal

from django.contrib.auth.models import User
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework.test import APITestCase

from catalog.models import Category, Product

from .models import Order, OrderItem


class OrderApiTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="cliente1", password="Clave-de-prueba-14"
        )
        self.other = User.objects.create_user(
            username="cliente2", password="Clave-de-prueba-14"
        )
        self.category = Category.objects.create(name="Drinks")
        self.coffee = Product.objects.create(
            category=self.category,
            name="Café molido",
            description="Bolsa de 500 g",
            price=Decimal("12.50"),
            stock=3,
        )
        self.tea = Product.objects.create(
            category=self.category,
            name="Té verde",
            description="Caja de 20 sobres",
            price=Decimal("4.25"),
            stock=1,
        )

    def authenticate(self, user=None):
        access = RefreshToken.for_user(user or self.user).access_token
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")

    def test_orders_require_a_token(self):
        response = self.client.get("/api/orders/")
        self.assertEqual(response.status_code, 401)

        response = self.client.post(
            "/api/orders/",
            {"lines": [{"product_id": self.coffee.id, "quantity": 1}]},
            format="json",
        )
        self.assertEqual(response.status_code, 401)

    def test_create_order_uses_server_price_and_reduces_stock(self):
        self.authenticate()

        response = self.client.post(
            "/api/orders/",
            {
                "lines": [
                    {
                        "product_id": self.coffee.id,
                        "quantity": 2,
                        "price": "0.01",
                    }
                ]
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(Decimal(response.data["total"]), Decimal("25.00"))
        self.assertEqual(response.data["status"], "pending")
        self.assertEqual(response.data["items"][0]["unit_price"], "12.50")
        self.assertEqual(response.data["items"][0]["subtotal"], "25.00")

        order = Order.objects.get(pk=response.data["id"])
        self.assertEqual(order.user, self.user)
        self.assertEqual(order.items.count(), 1)
        self.coffee.refresh_from_db()
        self.assertEqual(self.coffee.stock, 1)

    def test_list_only_returns_the_callers_orders(self):
        mine = Order.objects.create(user=self.user, total=Decimal("12.50"))
        OrderItem.objects.create(
            order=mine, product=self.coffee, quantity=1, unit_price=self.coffee.price
        )
        Order.objects.create(user=self.other, total=Decimal("4.25"))
        self.authenticate()

        response = self.client.get("/api/orders/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 1)
        self.assertEqual(response.data["results"][0]["id"], mine.id)

    def test_the_server_ignores_a_manipulated_total_and_price(self):
        self.authenticate()

        response = self.client.post(
            "/api/orders/",
            {
                "total": "0.01",
                "lines": [{"product_id": self.coffee.id, "quantity": 2, "price": "0.01", "unit_price": "0.01"}],
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)
        order = Order.objects.get(pk=response.data["id"])
        self.assertEqual(order.total, Decimal("25.00"))
        self.assertEqual(order.items.get().unit_price, Decimal("12.50"))

    def test_the_owner_reads_their_order_and_the_other_user_gets_404(self):
        mine = Order.objects.create(user=self.user, total=Decimal("12.50"))
        self.authenticate()
        self.assertEqual(self.client.get(f"/api/orders/{mine.id}/").status_code, 200)

        self.authenticate(self.other)
        self.assertEqual(self.client.get(f"/api/orders/{mine.id}/").status_code, 404)

    def test_detail_cannot_read_another_users_order(self):
        foreign = Order.objects.create(user=self.other, total=Decimal("4.25"))
        self.authenticate()

        response = self.client.get(f"/api/orders/{foreign.id}/")

        self.assertEqual(response.status_code, 404)

    def test_insufficient_stock_returns_409_and_rolls_back(self):
        self.authenticate()

        response = self.client.post(
            "/api/orders/",
            {
                "lines": [
                    {"product_id": self.coffee.id, "quantity": 1},
                    {"product_id": self.tea.id, "quantity": 2},
                ]
            },
            format="json",
        )

        self.assertEqual(response.status_code, 409)
        self.assertIn("Stock insuficiente", str(response.data))
        self.assertEqual(Order.objects.count(), 0)
        self.coffee.refresh_from_db()
        self.tea.refresh_from_db()
        self.assertEqual(self.coffee.stock, 3)
        self.assertEqual(self.tea.stock, 1)

    def test_last_unit_can_be_bought_only_once(self):
        self.authenticate()
        body = {"lines": [{"product_id": self.tea.id, "quantity": 1}]}

        first = self.client.post("/api/orders/", body, format="json")
        second = self.client.post("/api/orders/", body, format="json")

        self.assertEqual(first.status_code, 201)
        self.assertEqual(second.status_code, 409)
        self.assertEqual(Order.objects.count(), 1)
        self.tea.refresh_from_db()
        self.assertEqual(self.tea.stock, 0)

    def test_duplicate_lines_are_rejected(self):
        self.authenticate()

        response = self.client.post(
            "/api/orders/",
            {
                "lines": [
                    {"product_id": self.coffee.id, "quantity": 1},
                    {"product_id": self.coffee.id, "quantity": 1},
                ]
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertEqual(Order.objects.count(), 0)

    def test_unknown_product_and_zero_quantity_are_rejected(self):
        self.authenticate()

        unknown = self.client.post(
            "/api/orders/",
            {"lines": [{"product_id": 999999, "quantity": 1}]},
            format="json",
        )
        zero = self.client.post(
            "/api/orders/",
            {"lines": [{"product_id": self.coffee.id, "quantity": 0}]},
            format="json",
        )

        self.assertEqual(unknown.status_code, 400)
        self.assertEqual(zero.status_code, 400)
        self.assertEqual(Order.objects.count(), 0)
