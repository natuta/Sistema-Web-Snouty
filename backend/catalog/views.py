# catalog/views.py
from rest_framework import viewsets, permissions, filters, status
from rest_framework.response import Response
from rest_framework.decorators import action
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.views import APIView
from rest_framework.permissions import AllowAny
from django.core.files.storage import default_storage
from django.contrib.auth.models import User
from django.conf import settings
from django.db.models import Avg, Count

import uuid
from datetime import date

from catalog.permissions import CartillaMedicaPermission, HistorialMedicoPermission, NotificacionPermission, SeguimientoSolicitudPermission, SolicitudAdopcionPermission, VacunaPermission, ValoracionPermission

from .models import (
    PerfilUsuario,
    PerfilTutor,
    PerfilAdoptante,
    Administrador,
    Especie,
    Raza,
    Ubicacion,
    Mascota,
    FotoMascota,
    HistorialMedico,
    CartillaMedica,
    Vacuna,
    SolicitudAdopcion,
    Notificacion,
    Valoracion,
)

from .serializers import (
    PerfilUsuarioSerializer,
    CrearUsuarioCompletoSerializer,
    PerfilTutorSerializer,
    PerfilAdoptanteSerializer,
    AdministradorSerializer,
    EspecieSerializer,
    RazaSerializer,
    UbicacionSerializer,
    MascotaSerializer,
    FotoMascotaSerializer,
    HistorialMedicoSerializer,
    CartillaMedicaSerializer,
    VacunaSerializer,
    SolicitudAdopcionSerializer,
    NotificacionSerializer,
    ValoracionSerializer,
)
from catalog.permissions import (
    CartillaMedicaPermission,
    HistorialMedicoPermission,
    NotificacionPermission,
    SolicitudAdopcionPermission,
    VacunaPermission,
    ValoracionPermission,
    is_admin,
    is_tutor,
    is_adoptante,
)


# ============================================================
# BASE VIEWSET
# ============================================================
class BaseViewSet(viewsets.ModelViewSet):
    permission_classes = [permissions.AllowAny]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    ordering_fields = ["id"]
    search_fields = ["id"]


# ============================================================
# USUARIOS / PERFILES
# ============================================================
class UsuarioViewSet(BaseViewSet):

    queryset = (
        PerfilUsuario.objects.select_related("user")
        .all()
        .order_by("-user__id")
    )

    search_fields = [
        "user__email",
        "nombres",
        "apellidos",
        "telefono",
    ]

    ordering_fields = ["user__id", "created_at", "updated_at"]

    def get_serializer_class(self):
        if self.action == "create":
            return CrearUsuarioCompletoSerializer
        return PerfilUsuarioSerializer


# ============================================================
# TAXONOMÍAS
# ============================================================
class EspecieViewSet(BaseViewSet):
    queryset = Especie.objects.all().order_by("nombre")
    serializer_class = EspecieSerializer
    search_fields = ["nombre"]
    ordering_fields = ["id", "nombre"]


class RazaViewSet(BaseViewSet):
    queryset = Raza.objects.select_related("especie").all().order_by("nombre")
    serializer_class = RazaSerializer
    search_fields = ["nombre", "especie__nombre"]
    ordering_fields = ["id", "nombre", "especie__nombre"]


# ============================================================
# PERFILES POR ROL
# ============================================================
class PerfilTutorViewSet(BaseViewSet):
    queryset = PerfilTutor.objects.select_related("user", "user__perfil_usuario").all()
    serializer_class = PerfilTutorSerializer
    search_fields = [
        "user__email",
        "user__perfil_usuario__nombres",
        "user__perfil_usuario__apellidos",
        "nit",
    ]
    ordering_fields = ["user_id"]


class PerfilAdoptanteViewSet(BaseViewSet):
    queryset = PerfilAdoptante.objects.select_related("user", "user__perfil_usuario").all()
    serializer_class = PerfilAdoptanteSerializer
    search_fields = [
        "user__email",
        "user__perfil_usuario__nombres",
        "user__perfil_usuario__apellidos",
        "ci",
    ]
    ordering_fields = ["user_id"]


class AdministradorViewSet(BaseViewSet):
    queryset = Administrador.objects.select_related("user", "user__perfil_usuario").all()
    serializer_class = AdministradorSerializer
    search_fields = [
        "user__email",
        "user__perfil_usuario__nombres",
        "user__perfil_usuario__apellidos",
        "tipo",
    ]
    ordering_fields = ["user_id"]


# ============================================================
# UBICACIONES
# ============================================================
class UbicacionViewSet(viewsets.ModelViewSet):
    queryset = Ubicacion.objects.all().order_by("id")
    serializer_class = UbicacionSerializer
    permission_classes = [permissions.AllowAny]


# ============================================================
# MASCOTAS
# ============================================================
class MascotaViewSet(viewsets.ModelViewSet):
    queryset = (
        Mascota.objects.select_related("especie", "raza", "ubicacion", "perfil_tutor")
        .all()
        .order_by("id")
    )
    serializer_class = MascotaSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        qs = super().get_queryset()
        estado = self.request.query_params.get("estado")
        especie_id = self.request.query_params.get("especie_id")
        tutor_id = self.request.query_params.get("perfil_tutor_id")

        if estado:
            qs = qs.filter(estado=estado)
        if especie_id:
            qs = qs.filter(especie_id=especie_id)
        if tutor_id:
            qs = qs.filter(perfil_tutor_id=tutor_id)

        return qs

    @action(detail=True, methods=["get"])
    def vacunas(self, request, pk=None):
        mascota = self.get_object()
        cartillas = mascota.cartillas.all()
        vacunas = Vacuna.objects.filter(cartilla_medica__in=cartillas)
        return Response(VacunaSerializer(vacunas, many=True).data)


# ============================================================
# FOTOS DE MASCOTAS — S3 + URL EXTERNA + LOCAL
# ============================================================
# catalog/views.py

from rest_framework import viewsets, permissions
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.response import Response
from datetime import date

from .models import FotoMascota, Mascota
from .serializers import FotoMascotaSerializer

from datetime import date
from rest_framework import viewsets, permissions
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.response import Response

from .models import Mascota, FotoMascota
from .serializers import FotoMascotaSerializer

class FotoMascotaViewSet(viewsets.ModelViewSet):
    queryset = FotoMascota.objects.select_related("mascota").all()
    serializer_class = FotoMascotaSerializer
    permission_classes = [permissions.AllowAny]
    parser_classes = [MultiPartParser, FormParser]

    def create(self, request, *args, **kwargs):
        """
        Permite subir:
        - imagen (archivo)
        - o s3_url (URL)
        """
        mascota_id = request.data.get("mascota_id")
        imagen = request.FILES.get("imagen")
        s3_url = request.data.get("s3_url", "").strip()
        fecha = request.data.get("fecha") or date.today()

        if not mascota_id:
            return Response({"error": "mascota_id es obligatorio"}, status=400)

        try:
            mascota = Mascota.objects.get(id=mascota_id)
        except Mascota.DoesNotExist:
            return Response({"error": "Mascota no encontrada"}, status=404)

        if not imagen and not s3_url:
            return Response(
                {"error": "Debe enviar una imagen o un s3_url."},
                status=400
            )

        foto = FotoMascota.objects.create(
            mascota=mascota,
            imagen=imagen,
            s3_url=s3_url if not imagen else None,
            fecha=fecha
        )

        return Response(FotoMascotaSerializer(foto, context={"request": request}).data, status=201)

# ============================================================
# SUBIDA MULTIPLE DE ARCHIVOS
# ============================================================
from datetime import date
from django.utils.dateparse import parse_date
from rest_framework.views import APIView
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from .models import Mascota, FotoMascota
# views.py (o donde tengas FotoMascotaUploadView)

from datetime import date
from django.utils.dateparse import parse_date

from rest_framework.views import APIView
from rest_framework.permissions import AllowAny
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.response import Response

from botocore.exceptions import BotoCoreError, ClientError
import traceback

from .models import Mascota, FotoMascota
class FotoMascotaUploadView(APIView):
    """
    /api/fotos-mascota/upload/
    Sube múltiples archivos al storage correspondiente (local o S3).
    """
    permission_classes = [AllowAny]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        files = request.FILES.getlist("files")
        mascota_id = request.data.get("mascota_id")
        fecha = request.data.get("fecha") or date.today()

        if not files:
            return Response({"detail": "No se enviaron archivos."}, status=400)

        if not mascota_id:
            return Response({"detail": "mascota_id es obligatorio."}, status=400)

        try:
            mascota = Mascota.objects.get(id=mascota_id)
        except Mascota.DoesNotExist:
            return Response({"detail": "Mascota no encontrada."}, status=404)

        urls = []

        for f in files:
            foto = FotoMascota.objects.create(
                mascota=mascota,
                imagen=f,
                fecha=fecha
            )
            urls.append(foto.imagen_url)

        return Response(urls, status=201)



# ========= HISTORIALES MÉDICOS =========

class HistorialMedicoViewSet(BaseViewSet):
    queryset = HistorialMedico.objects.all().order_by("id")
    serializer_class = HistorialMedicoSerializer
    permission_classes = [permissions.IsAuthenticated, HistorialMedicoPermission]


# ========= CARTILLAS MÉDICAS =========

class CartillaMedicaViewSet(BaseViewSet):
    queryset = (
        CartillaMedica.objects
        .select_related("mascota", "historial_medico")
        .all()
        .order_by("id")
    )
    serializer_class = CartillaMedicaSerializer
    permission_classes = [permissions.IsAuthenticated, CartillaMedicaPermission]

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user

        if is_admin(user):
            return qs

        if is_tutor(user):
            qs = qs.filter(mascota__perfil_tutor=user.perfil_tutor)

        mascota_id = self.request.query_params.get("mascota_id")
        historial_id = self.request.query_params.get("historial_medico_id")

        if mascota_id:
            qs = qs.filter(mascota_id=mascota_id)
        if historial_id:
            qs = qs.filter(historial_medico_id=historial_id)

        return qs


# ========= VACUNAS =========
# ========= VACUNAS =========

class VacunaViewSet(viewsets.ModelViewSet):
    """
    - ADMIN: puede ver y crear/editar/eliminar todas las vacunas.
    - TUTOR: solo puede ver y gestionar vacunas de cartillas de SUS mascotas.
    - ADOPTANTE: sin acceso (según VacunaPermission).
    """
    queryset = Vacuna.objects.select_related("cartilla_medica").all().order_by("id")
    serializer_class = VacunaSerializer
    permission_classes = [permissions.IsAuthenticated, VacunaPermission]

    def get_queryset(self):
        user = self.request.user
        qs = Vacuna.objects.select_related("cartilla_medica").all().order_by("id")

        # ADMIN ve todo
        if is_admin(user):
            pass  # dejamos qs tal cual

        # TUTOR solo ve vacunas de sus mascotas
        elif is_tutor(user):
            qs = qs.filter(cartilla_medica__mascota__perfil_tutor=user.perfil_tutor)

        # ADOPTANTE u otro rol: no ve nada
        else:
            return qs.none()

        # Filtro opcional por cartilla
        cartilla_id = self.request.query_params.get("cartilla_medica_id")
        if cartilla_id:
            qs = qs.filter(cartilla_medica_id=cartilla_id)

        return qs

# ========= SOLICITUDES / NOTIFICACIONES / VALORACIONES =========

class SolicitudAdopcionViewSet(BaseViewSet):
    queryset = SolicitudAdopcion.objects.all().order_by('-created_at')
    serializer_class = SolicitudAdopcionSerializer
    permission_classes = [permissions.IsAuthenticated, SolicitudAdopcionPermission]

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user

        if is_admin(user):
            return qs

        if is_adoptante(user):
            return qs.filter(perfil_adoptante=user.perfil_adoptante)

        if is_tutor(user):
            return qs.filter(mascota__perfil_tutor=user.perfil_tutor)

        return qs.none()

    def update(self, request, *args, **kwargs):
        kwargs['partial'] = True
        return super().update(request, *args, **kwargs)


class NotificacionViewSet(BaseViewSet):
    queryset = Notificacion.objects.select_related('solicitud', 'perfil_tutor').all()
    serializer_class = NotificacionSerializer
    permission_classes = [permissions.IsAuthenticated, NotificacionPermission]
    lookup_field = 'id'

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user

        if is_admin(user):
            return qs

        if is_tutor(user):
            return qs.filter(perfil_tutor=user.perfil_tutor)

        return qs.none()

class ValoracionViewSet(BaseViewSet):
    queryset = Valoracion.objects.select_related('usuario').all()
    serializer_class = ValoracionSerializer
    permission_classes = [permissions.IsAuthenticated, ValoracionPermission]
    lookup_field = 'id'

    def get_queryset(self):
        """
        Permite filtrar por usuario (adoptante) usando:
        /api/valoraciones/?usuario=<id_usuario>
        """
        qs = super().get_queryset()
        usuario_id = self.request.query_params.get('usuario')
        if usuario_id:
            qs = qs.filter(usuario_id=usuario_id)
        return qs

    def perform_create(self, serializer):
        # El frontend envía el id del usuario adoptante en el campo "usuario"
        serializer.save()

    @action(detail=False, methods=['get'], url_path='ranking')
    def ranking(self, request):
        """
        /api/valoraciones/ranking/
        Devuelve ranking de usuarios (adoptantes) por promedio de puntuación.
        """
        data = (
            Valoracion.objects
            .values(
                'usuario',
                'usuario__username',
                'usuario__first_name',
                'usuario__last_name',
                'usuario__email',
            )
            .annotate(
                promedio_puntuacion=Avg('puntuacion'),
                total_valoraciones=Count('id'),
            )
            .order_by('-promedio_puntuacion')
        )
        return Response(data)

from datetime import date

from rest_framework import viewsets, permissions
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import AllowAny

from .models import SeguimientoSolicitud, SolicitudAdopcion
from .serializers import SeguimientoSolicitudSerializer
from datetime import date

from rest_framework import viewsets
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import SeguimientoSolicitud, SolicitudAdopcion
from .serializers import SeguimientoSolicitudSerializer
from .permissions import SeguimientoSolicitudPermission
from rest_framework.permissions import AllowAny  # o usa el permiso custom si quieres


class SeguimientoSolicitudViewSet(viewsets.ModelViewSet):
    queryset = SeguimientoSolicitud.objects.select_related("solicitud").all()
    serializer_class = SeguimientoSolicitudSerializer
    permission_classes = [SeguimientoSolicitudPermission]
    parser_classes = [MultiPartParser, FormParser]

    def get_serializer_context(self):
        """
        Asegura que SIEMPRE se pase el request al serializer.
        Así, si el serializer quiere construir URLs absolutas, puede usar request.
        """
        context = super().get_serializer_context()
        context["request"] = self.request
        return context

    def create(self, request, *args, **kwargs):
        """
        Permite crear un seguimiento subiendo:
        - imagen (ImageField) -> se sube a S3 en el .save() del modelo
        - o s3_url (URL directa) -> se guarda tal cual
        """
        solicitud_id = request.data.get("solicitud_id")
        imagen = request.FILES.get("imagen")
        s3_url = (request.data.get("s3_url") or "").strip()

        fecha = request.data.get("fecha") or date.today()
        obs = request.data.get("obs") or ""

        if not solicitud_id:
            return Response({"error": "solicitud_id es obligatorio"}, status=400)

        try:
            solicitud = SolicitudAdopcion.objects.get(id=solicitud_id)
        except SolicitudAdopcion.DoesNotExist:
            return Response({"error": "Solicitud no encontrada"}, status=404)

        # Debe venir al menos una imagen o una URL de S3
        if not imagen and not s3_url:
            return Response(
                {"error": "Debe enviar una imagen o un s3_url."},
                status=400,
            )

        seguimiento = SeguimientoSolicitud.objects.create(
            solicitud=solicitud,
            imagen=imagen,
            s3_url=s3_url if not imagen else None,
            fecha=fecha,
            obs=obs,
        )

        serializer = self.get_serializer(seguimiento)
        return Response(serializer.data, status=201)


# ============================================================
# SUBIDA MULTIPLE DE IMÁGENES
# ============================================================
class SeguimientoSolicitudUploadView(APIView):
    """
    /api/seguimientos-solicitud/upload/
    Sube múltiples IMÁGENES como seguimientos de una misma solicitud.

    Espera:
    - files[]: lista de archivos (imágenes)
    - solicitud_id: ID de la solicitud
    - fecha (opcional): si no se envía, se usa la fecha de hoy
    - obs (opcional): observaciones comunes para todos
    """
    # Si quieres restringir por rol, cambia AllowAny por SeguimientoSolicitudPermission
    permission_classes = [AllowAny]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        files = request.FILES.getlist("files")
        solicitud_id = request.data.get("solicitud_id")
        fecha = request.data.get("fecha") or date.today()
        obs = request.data.get("obs") or ""

        if not files:
            return Response({"detail": "No se enviaron archivos."}, status=400)

        if not solicitud_id:
            return Response({"detail": "solicitud_id es obligatorio."}, status=400)

        try:
            solicitud = SolicitudAdopcion.objects.get(id=solicitud_id)
        except SolicitudAdopcion.DoesNotExist:
            return Response({"detail": "Solicitud no encontrada."}, status=404)

        urls = []

        for f in files:
            seguimiento = SeguimientoSolicitud.objects.create(
                solicitud=solicitud,
                imagen=f,
                fecha=fecha,
                obs=obs,
            )
            # usamos la propiedad imagen_url del modelo para obtener la URL final
            urls.append(seguimiento.imagen_url)

        return Response(urls, status=201)

