# catalog/api_auth.py
from django.contrib.auth.models import User
from rest_framework import serializers
from rest_framework.exceptions import AuthenticationFailed

from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.views import TokenObtainPairView


class SnoutyTokenObtainPairSerializer(TokenObtainPairSerializer):
    """
    Permite loguearse usando:
      - username + password
      - email + password

    Además:
      - añade rol, nombres y apellidos al token y a la respuesta.
    """

    # Campo extra para que el serializer acepte "email" en el body
    email = serializers.EmailField(required=False)

    @classmethod
    def get_token(cls, user: User):
        token = super().get_token(user)

        # Detectar rol: superuser/staff también serán ADMIN
        if user.is_superuser or user.is_staff or hasattr(user, "perfil_admin"):
            rol = "ADMIN"
        elif hasattr(user, "perfil_tutor"):
            rol = "TUTOR"
        elif hasattr(user, "perfil_adoptante"):
            rol = "ADOPTANTE"
        else:
            rol = "DESCONOCIDO"

        token["rol"] = rol
        token["email"] = user.email

        perfil_base = getattr(user, "perfil_usuario", None)
        if perfil_base:
            token["nombres"] = perfil_base.nombres
            token["apellidos"] = perfil_base.apellidos

        return token

    def validate(self, attrs):
        """
        Acepta:
          - {"username": "...", "password": "..."}
          - {"email": "...", "password": "..."}

        Busca primero por email; si no encuentra, busca por username.
        Luego llama a la validación original de SimpleJWT.
        """
        username = attrs.get("username")
        email = attrs.get("email")
        password = attrs.get("password")

        if not password or not (username or email):
            raise AuthenticationFailed(
                "Email/usuario y contraseña son obligatorios.",
                code="authorization",
            )

        identificador = username or email

        # 1) Buscar por email, si parece email
        user = None
        if "@" in identificador:
            try:
                user = User.objects.get(email__iexact=identificador)
            except User.DoesNotExist:
                user = None

        # 2) Si no se encontró por email, probar por username
        if user is None:
            try:
                user = User.objects.get(username__iexact=identificador)
            except User.DoesNotExist:
                raise AuthenticationFailed(
                    "No active account found with the given credentials",
                    code="authorization",
                )

        if not user.is_active:
            raise AuthenticationFailed(
                "No active account found with the given credentials",
                code="authorization",
            )

        # 3) Llamar a la validación original de SimpleJWT usando el username real
        #    Esto verifica la contraseña internamente.
        data = super().validate(
            {
                "username": user.username,
                "password": password,
            }
        )

        # En este punto, self.user ya es el usuario autenticado
        user = self.user

        # 4) Añadir datos extra a la respuesta
        if user.is_superuser or user.is_staff or hasattr(user, "perfil_admin"):
            rol = "ADMIN"
        elif hasattr(user, "perfil_tutor"):
            rol = "TUTOR"
        elif hasattr(user, "perfil_adoptante"):
            rol = "ADOPTANTE"
        else:
            rol = "DESCONOCIDO"

        perfil_base = getattr(user, "perfil_usuario", None)
        nombres = perfil_base.nombres if perfil_base else ""
        apellidos = perfil_base.apellidos if perfil_base else ""

        data.update(
            {
                "user_id": user.id,
                "email": user.email,
                "rol": rol,
                "nombres": nombres,
                "apellidos": apellidos,
            }
        )

        return data


class SnoutyTokenObtainPairView(TokenObtainPairView):
    serializer_class = SnoutyTokenObtainPairSerializer
