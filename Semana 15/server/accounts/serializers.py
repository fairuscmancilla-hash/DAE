from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from rest_framework import serializers


class UserSerializer(serializers.ModelSerializer):
    """The identity the React client keeps while the session is open."""

    full_name = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "email",
            "first_name",
            "last_name",
            "full_name",
            "is_staff",
        ]

    def get_full_name(self, obj) -> str:
        return obj.get_full_name() or obj.username


class LoginResponseSerializer(serializers.Serializer):
    access = serializers.CharField()
    refresh = serializers.CharField()
    user = UserSerializer()


class LoginSerializer(serializers.Serializer):
    """Credentials are validated on the server; the token is issued only once."""

    username = serializers.CharField(max_length=150)
    password = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate(self, attrs):
        request = self.context.get("request")
        user = authenticate(
            request=request,
            username=attrs.get("username"),
            password=attrs.get("password"),
        )
        if user is None:
            raise serializers.ValidationError(
                {"detail": "Usuario o contraseña incorrectos."}
            )
        if not user.is_active:
            raise serializers.ValidationError({"detail": "La cuenta está inactiva."})
        attrs["user"] = user
        return attrs
