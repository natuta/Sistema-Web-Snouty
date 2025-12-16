from django.contrib import admin
from django.urls import path, include
from django.views.generic import RedirectView
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView

from catalog.api_auth import SnoutyTokenObtainPairView

from catalog.views import (
    UsuarioViewSet,
    EspecieViewSet,
    RazaViewSet,
    UbicacionViewSet,
    PerfilTutorViewSet,
    PerfilAdoptanteViewSet,
    AdministradorViewSet,
    MascotaViewSet,
    FotoMascotaViewSet,
    FotoMascotaUploadView,
    HistorialMedicoViewSet,
    CartillaMedicaViewSet,
    VacunaViewSet,
    SolicitudAdopcionViewSet,
    NotificacionViewSet,
    ValoracionViewSet,

    # 👉 AÑADIMOS ESTOS DOS:
    SeguimientoSolicitudViewSet,
    SeguimientoSolicitudUploadView,
)

# ============================================================
# ROUTER PRINCIPAL
# ============================================================

router = DefaultRouter()

router.register(r'usuarios', UsuarioViewSet, basename='usuario')
router.register(r'especies', EspecieViewSet, basename='especie')
router.register(r'razas', RazaViewSet, basename='raza')
router.register(r'ubicaciones', UbicacionViewSet, basename='ubicacion')
router.register(r'perfiles-tutor', PerfilTutorViewSet, basename='perfil_tutor')
router.register(r'perfiles-adoptante', PerfilAdoptanteViewSet, basename='perfil_adoptante')
router.register(r'administradores', AdministradorViewSet, basename='administrador')

router.register(r'mascotas', MascotaViewSet, basename='mascota')
router.register(r'fotos-mascota', FotoMascotaViewSet, basename='foto_mascota')
router.register(r'historiales-medicos', HistorialMedicoViewSet, basename='historial_medico')
router.register(r'cartillas-medicas', CartillaMedicaViewSet, basename='cartilla_medica')
router.register(r'vacunas', VacunaViewSet, basename='vacuna')

router.register(r'solicitudes-adopcion', SolicitudAdopcionViewSet, basename='solicitud_adopcion')
router.register(r'notificaciones', NotificacionViewSet, basename='notificacion')
router.register(r'valoraciones', ValoracionViewSet, basename='valoracion')

# 👉 **NUEVO: REGISTRAMOS SEGUIMIENTOS**
router.register(
    r'seguimientos-solicitud',
    SeguimientoSolicitudViewSet,
    basename='seguimiento_solicitud'
)

# ============================================================
# URLS PRINCIPALES
# ============================================================

urlpatterns = [
    path("admin/", admin.site.urls),

    # LOGIN CON JWT
    path("api/token/", SnoutyTokenObtainPairView.as_view(), name="token_obtain_pair"),
    path("api/token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),

    # SUBIDA MULTIPLE DE FOTOS DE MASCOTAS
    path(
        "api/fotos-mascota/upload/",
        FotoMascotaUploadView.as_view(),
        name="fotos-mascota-upload",
    ),

    # 👉 NUEVO: SUBIDA MULTIPLE DE SEGUIMIENTOS (IMÁGENES/ARCHIVOS)
    path(
        "api/seguimientos-solicitud/upload/",
        SeguimientoSolicitudUploadView.as_view(),
        name="seguimientos-solicitud-upload",
    ),

    # TODAS LAS APIs REST PRINCIPALES
    path("api/", include(router.urls)),

    # REDIRECCIÓN AL API ROOT
    path('', RedirectView.as_view(pattern_name='api-root', permanent=False)),
]
