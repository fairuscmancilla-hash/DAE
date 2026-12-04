from django.contrib.auth.models import User
from rest_framework.authtoken.models import Token
from rest_framework.test import APITestCase


class AuthenticationApiTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="cliente1",
            email="cliente1@example.com",
            password="Clave-de-prueba-14",
            first_name="Cliente",
            last_name="Uno",
        )

    def test_login_returns_token_and_identity(self):
        response = self.client.post(
            "/api/auth/login/",
            {"username": "cliente1", "password": "Clave-de-prueba-14"},
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.data["token"])
        self.assertEqual(response.data["user"]["username"], "cliente1")
        self.assertEqual(response.data["user"]["full_name"], "Cliente Uno")
        self.assertNotIn("password", response.data["user"])

    def test_login_rejects_wrong_password_without_creating_token(self):
        response = self.client.post(
            "/api/auth/login/",
            {"username": "cliente1", "password": "incorrecta"},
            format="json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertFalse(Token.objects.filter(user=self.user).exists())

    def test_me_requires_a_token_and_returns_the_owner(self):
        anonymous = self.client.get("/api/auth/me/")
        self.assertEqual(anonymous.status_code, 401)

        token = Token.objects.create(user=self.user)
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {token.key}")
        response = self.client.get("/api/auth/me/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["username"], "cliente1")

    def test_logout_invalidates_the_token(self):
        token = Token.objects.create(user=self.user)
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {token.key}")

        response = self.client.post("/api/auth/logout/")

        self.assertEqual(response.status_code, 204)
        self.assertFalse(Token.objects.filter(key=token.key).exists())
