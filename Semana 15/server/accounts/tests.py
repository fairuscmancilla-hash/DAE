from django.contrib.auth.models import User
from datetime import timedelta

from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import AccessToken, RefreshToken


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
        self.assertTrue(response.data["access"])
        self.assertTrue(response.data["refresh"])
        self.assertEqual(response.data["user"]["username"], "cliente1")
        self.assertEqual(response.data["user"]["full_name"], "Cliente Uno")
        self.assertNotIn("password", response.data["user"])

    def test_login_rejects_wrong_password_without_issuing_tokens(self):
        response = self.client.post(
            "/api/auth/login/",
            {"username": "cliente1", "password": "incorrecta"},
            format="json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertNotIn("access", response.data)
        self.assertNotIn("refresh", response.data)

    def test_token_pair_and_refresh_routes(self):
        pair = self.client.post(
            "/api/auth/token/",
            {"username": "cliente1", "password": "Clave-de-prueba-14"},
            format="json",
        )
        self.assertEqual(pair.status_code, 200)
        self.assertIn("access", pair.data)
        self.assertIn("refresh", pair.data)

        refreshed = self.client.post("/api/auth/token/refresh/", {"refresh": pair.data["refresh"]}, format="json")
        self.assertEqual(refreshed.status_code, 200)
        self.assertIn("access", refreshed.data)

        bad = self.client.post("/api/auth/token/refresh/", {"refresh": "no-es-un-token"}, format="json")
        self.assertEqual(bad.status_code, 401)

    def test_an_expired_access_token_is_rejected(self):
        expired = AccessToken.for_user(self.user)
        expired.set_exp(lifetime=-timedelta(seconds=1))
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {expired}")

        response = self.client.get("/api/auth/me/")

        self.assertEqual(response.status_code, 401)

    def test_the_old_drf_token_scheme_is_not_accepted_for_the_store(self):
        self.client.credentials(HTTP_AUTHORIZATION="Token abc123")
        self.assertEqual(self.client.get("/api/orders/").status_code, 401)

    def test_me_requires_a_token_and_returns_the_owner(self):
        anonymous = self.client.get("/api/auth/me/")
        self.assertEqual(anonymous.status_code, 401)

        access = RefreshToken.for_user(self.user).access_token
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")
        response = self.client.get("/api/auth/me/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["username"], "cliente1")

    def test_logout_answers_204_for_an_authenticated_user(self):
        access = RefreshToken.for_user(self.user).access_token
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")

        response = self.client.post("/api/auth/logout/")

        # JWTs are stateless: the client drops both tokens; the access one expires in 15 minutes.
        self.assertEqual(response.status_code, 204)
