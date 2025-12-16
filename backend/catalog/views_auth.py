# catalog/views_auth.py
from django.contrib.auth import authenticate, login
from django.contrib.auth.models import User

from rest_framework.decorators import api_view, permission_classes, authentication_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework import status
from .models import FotoMascota
from .serializers import FotoMascotaSerializer

@api_view(["POST"])
@permission_classes([AllowAny])
@authentication_classes([])  # 🔹 Desactiva SessionAuth/CSRF sólo para este endpoint
def login_view(request):
    # Angular te manda: { email: "...", password: "..." }
    email_or_username = request.data.get("email") or request.data.get("username")
    password = request.data.get("password")

    if not email_or_username or not password:
        return Response(
            {"detail": "email/username y password son obligatorios."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    # Si viene un correo, buscamos el username real
    if "@" in email_or_username:
        try:
            user_obj = User.objects.get(email=email_or_username)
            username = user_obj.username
        except User.DoesNotExist:
            return Response(
                {"detail": "Credenciales inválidas."},
                status=status.HTTP_401_UNAUTHORIZED,
            )
    else:
        # Si escribió directamente el username
        username = email_or_username

    user = authenticate(request, username=username, password=password)

    if user is None:
        return Response(
            {"detail": "Credenciales inválidas."},
            status=status.HTTP_401_UNAUTHORIZED,
        )

    # Crea la sesión
    login(request, user)

    # Detectar rol según tus perfiles relacionados
    rol = None
    if hasattr(user, "perfil_admin"):
        rol = "ADMIN"
    elif hasattr(user, "perfil_tutor"):
        rol = "TUTOR"
    elif hasattr(user, "perfil_adoptante"):
        rol = "ADOPTANTE"

    return Response(
        {
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "rol": rol,
        },
        status=status.HTTP_200_OK,
    )
