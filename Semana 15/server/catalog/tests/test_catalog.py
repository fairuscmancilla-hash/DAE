import io

from django.contrib import admin as django_admin
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase
from rest_framework import status
from rest_framework.test import APIClient
from PIL import Image

from catalog.models import Category, Product
from django.contrib.auth.models import User
from rest_framework_simplejwt.tokens import RefreshToken

_buffer = io.BytesIO()
Image.new("RGB", (2, 2), (255, 255, 255)).save(_buffer, "PNG")
PNG_BYTES = _buffer.getvalue()


class CatalogApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        # Catalog writes are for store staff; the permission matrix is tested in CatalogPermissionTests.
        staff = User.objects.create_user(username="staff", password="x", is_staff=True)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {RefreshToken.for_user(staff).access_token}")
        self.drinks = Category.objects.create(
            name="Drinks", description="Bebidas frías y calientes."
        )
        self.tech = Category.objects.create(
            name="Technology", description="Accesorios de escritorio."
        )
        self.coffee = self.make_product("Coffee", self.drinks, "10.50", 20)
        self.mouse = self.make_product("Mouse", self.tech, "45.00", 5)

    def make_product(self, name, category, price, stock):
        return Product.objects.create(
            name=name,
            category=category,
            description=f"Descripción de {name}.",
            price=price,
            stock=stock,
            image=SimpleUploadedFile(
                f"{name.lower()}.png", PNG_BYTES, content_type="image/png"
            ),
        )

    def test_product_list_returns_nested_category_in_one_request(self):
        response = self.client.get("/api/catalog/products/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        first = response.data["results"][0]
        self.assertIn("category", first)
        self.assertIn(first["category"]["name"], ["Drinks", "Technology"])
        self.assertIn("description", first["category"])
        self.assertIn("product_count", first["category"])
        self.assertNotIsInstance(first["category"], int)

    def test_image_url_is_absolute_for_the_browser(self):
        response = self.client.get("/api/catalog/products/")
        self.assertTrue(response.data["results"][0]["image_url"].startswith("http"))

    def test_filter_by_category(self):
        response = self.client.get(f"/api/catalog/products/?category={self.tech.id}")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        names = [item["name"] for item in response.data["results"]]
        self.assertEqual(names, ["Mouse"])

    def test_create_product_with_write_only_category_id(self):
        payload = {
            "name": "Keyboard",
            "description": "Teclado compacto.",
            "price": "129.00",
            "stock": 7,
            "category_id": self.tech.id,
            "image": SimpleUploadedFile("keyboard.png", PNG_BYTES, content_type="image/png"),
        }
        response = self.client.post("/api/catalog/products/", payload, format="multipart")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["category"]["name"], "Technology")
        self.assertTrue(Product.objects.filter(name="Keyboard", category=self.tech).exists())

    def test_update_product(self):
        payload = {
            "name": "Coffee premium",
            "description": "Tueste oscuro.",
            "price": "12.90",
            "stock": 33,
            "category_id": self.drinks.id,
        }
        response = self.client.put(
            f"/api/catalog/products/{self.coffee.id}/", payload, format="json"
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.coffee.refresh_from_db()
        self.assertEqual(str(self.coffee.price), "12.90")
        self.assertEqual(self.coffee.stock, 33)

    def test_delete_product(self):
        response = self.client.delete(f"/api/catalog/products/{self.mouse.id}/")
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(Product.objects.filter(id=self.mouse.id).exists())

    def test_category_endpoints_work(self):
        response = self.client.get("/api/catalog/categories/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 2)
        created = self.client.post(
            "/api/catalog/categories/",
            {"name": "Home", "description": "Artículos del hogar."},
            format="json",
        )
        self.assertEqual(created.status_code, status.HTTP_201_CREATED)
        self.assertTrue(Category.objects.filter(name="Home").exists())

    def test_catalog_is_public_in_the_classroom_lab(self):
        anonymous = APIClient()
        response = anonymous.get("/api/catalog/products/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)


class CatalogAdminTests(TestCase):
    def test_both_models_are_registered_with_listings_and_filters(self):
        self.assertIn(Category, django_admin.site._registry)
        self.assertIn(Product, django_admin.site._registry)
        product_admin = django_admin.site._registry[Product]
        self.assertIn("category", product_admin.list_filter)
        self.assertIn("name", product_admin.search_fields)
        self.assertIn("price", product_admin.list_display)


class CatalogPermissionTests(TestCase):
    """Read is public; create, update and delete are only for staff (is_staff)."""

    def setUp(self):
        self.client = APIClient()
        self.category = Category.objects.create(name="Audio", description="Sonido.")
        self.product = Product.objects.create(
            name="Parlante", category=self.category, description="Bluetooth.", price="99.00", stock=4
        )
        self.customer = User.objects.create_user(username="cliente", password="x")
        self.staff = User.objects.create_user(username="tienda", password="x", is_staff=True)
        self.body = {"name": "Audifonos", "category_id": self.category.id, "description": "Cerrados.",
                     "price": "50.00", "stock": 3}

    def as_user(self, user):
        if user is None:
            self.client.credentials()
        else:
            self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {RefreshToken.for_user(user).access_token}")

    def test_anyone_can_read_the_catalog(self):
        for user in (None, self.customer, self.staff):
            self.as_user(user)
            self.assertEqual(self.client.get("/api/catalog/products/").status_code, 200)
            self.assertEqual(self.client.get(f"/api/catalog/products/{self.product.id}/").status_code, 200)
            self.assertEqual(self.client.get("/api/catalog/categories/").status_code, 200)

    def test_without_a_token_writes_answer_401(self):
        self.as_user(None)
        self.assertEqual(self.client.post("/api/catalog/products/", self.body, format="json").status_code, 401)
        self.assertEqual(self.client.delete(f"/api/catalog/products/{self.product.id}/").status_code, 401)

    def test_a_customer_with_a_token_cannot_write_403(self):
        self.as_user(self.customer)
        self.assertEqual(self.client.post("/api/catalog/products/", self.body, format="json").status_code, 403)
        self.assertEqual(
            self.client.patch(f"/api/catalog/products/{self.product.id}/", {"stock": 0}, format="json").status_code,
            403,
        )
        self.assertEqual(self.client.delete(f"/api/catalog/products/{self.product.id}/").status_code, 403)
        self.assertEqual(Product.objects.count(), 1)

    def test_staff_can_create_update_and_delete(self):
        self.as_user(self.staff)
        body = {**self.body, "image": SimpleUploadedFile("a.png", PNG_BYTES, content_type="image/png")}
        created = self.client.post("/api/catalog/products/", body, format="multipart")
        self.assertEqual(created.status_code, 201)
        updated = self.client.patch(f"/api/catalog/products/{self.product.id}/", {"stock": 9}, format="json")
        self.assertEqual(updated.status_code, 200)
        self.assertEqual(self.client.delete(f"/api/catalog/products/{self.product.id}/").status_code, 204)
