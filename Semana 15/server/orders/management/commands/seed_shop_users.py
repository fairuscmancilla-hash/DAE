import os

from django.contrib.auth.models import User
from django.core.management.base import BaseCommand, CommandError

DEMO_USERS = [
    {
        "username": "cliente1",
        "email": "cliente1@example.com",
        "first_name": "Cliente",
        "last_name": "Uno",
    },
    {
        "username": "cliente2",
        "email": "cliente2@example.com",
        "first_name": "Cliente",
        "last_name": "Dos",
    },
]


class Command(BaseCommand):
    help = (
        "Create or update the two demo customers. The password is read from "
        "DAE_DEMO_PASSWORD or --password; it is never written to the repository."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "--password",
            default=os.environ.get("DAE_DEMO_PASSWORD"),
            help="Password for both demo users (or set DAE_DEMO_PASSWORD).",
        )

    def handle(self, *args, **options):
        password = options["password"]
        if not password:
            raise CommandError(
                "Define DAE_DEMO_PASSWORD or pass --password. "
                "Do not commit real credentials."
            )

        for data in DEMO_USERS:
            user, created = User.objects.get_or_create(
                username=data["username"],
                defaults={
                    "email": data["email"],
                    "first_name": data["first_name"],
                    "last_name": data["last_name"],
                },
            )
            user.email = data["email"]
            user.first_name = data["first_name"]
            user.last_name = data["last_name"]
            user.set_password(password)
            user.save()
            action = "created" if created else "updated"
            self.stdout.write(f"{data['username']}: {action}")

        self.stdout.write(self.style.SUCCESS("Demo customers are ready."))
