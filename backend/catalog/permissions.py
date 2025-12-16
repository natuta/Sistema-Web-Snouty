# catalog/permissions.py
from rest_framework import permissions

from .models import (
    Mascota,
    SeguimientoSolicitud,
    Ubicacion,
    CartillaMedica,
    Vacuna,
    SolicitudAdopcion,
    HistorialMedico,
    FotoMascota,
    Notificacion,
    Valoracion,
)


# ========= Helpers de rol =========
def is_admin(user):
    """
    Consideramos ADMIN a:
    - superusuario (is_superuser)
    - staff (is_staff)
    - usuario con perfil_admin
    """
    return bool(
        user
        and user.is_authenticated
        and (
            user.is_superuser
            or user.is_staff
            or hasattr(user, "perfil_admin")
        )
    )


def is_tutor(user):
    return bool(user and user.is_authenticated and hasattr(user, "perfil_tutor"))


def is_adoptante(user):
    return bool(user and user.is_authenticated and hasattr(user, "perfil_adoptante"))


# ========= Permiso solo ADMIN =========

class IsAdminSnouty(permissions.BasePermission):
    def has_permission(self, request, view):
        return is_admin(request.user)

    def has_object_permission(self, request, view, obj):
        return is_admin(request.user)


# ========= Mascotas =========

class MascotaPermission(permissions.BasePermission):
    """
    - ADMIN: todo.
    - TUTOR: CRUD solo de SUS mascotas.
    - ADOPTANTE: solo lectura de mascotas DISPONIBLES.
    """

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False

        if is_admin(user):
            return True

        if is_tutor(user):
            # puede crear/editar/eliminar, pero solo de sus mascotas (se valida por objeto)
            return True

        if is_adoptante(user):
            # solo lectura
            return request.method in permissions.SAFE_METHODS

        return False

    def has_object_permission(self, request, view, obj: Mascota):
        user = request.user

        if is_admin(user):
            return True

        if is_tutor(user):
            return obj.perfil_tutor_id == user.perfil_tutor.pk

        if is_adoptante(user):
            return (
                request.method in permissions.SAFE_METHODS
                and obj.estado == "DISPONIBLE"
            )

        return False


# ========= Perfiles =========

class PerfilTutorPermission(permissions.BasePermission):
    """
    - ADMIN: CRUD completo.
    - TUTOR: ver/editar solo su perfil. No crear ni eliminar.
    """

    def has_permission(self, request, view):
        user = request.user
        if not user.is_authenticated:
            return False

        if is_admin(user):
            return True

        if is_tutor(user):
            if view.action in ("create", "destroy"):
                return False
            return True

        return False

    def has_object_permission(self, request, view, obj):
        user = request.user

        if is_admin(user):
            return True

        if is_tutor(user):
            return obj.user_id == user.id

        return False


class PerfilAdoptantePermission(permissions.BasePermission):
    """
    - ADMIN: CRUD completo.
    - ADOPTANTE: ver/editar solo su perfil. No crear ni eliminar.
    """

    def has_permission(self, request, view):
        user = request.user
        if not user.is_authenticated:
            return False

        if is_admin(user):
            return True

        if is_adoptante(user):
            if view.action in ("create", "destroy"):
                return False
            return True

        return False

    def has_object_permission(self, request, view, obj):
        user = request.user

        if is_admin(user):
            return True

        if is_adoptante(user):
            return obj.user_id == user.id

        return False


# ========= Ubicaciones =========

class UbicacionPermission(permissions.BasePermission):
    """
    - ADMIN: CRUD todas.
    - TUTOR: CRUD solo ubicaciones de sus mascotas.
    - ADOPTANTE: sin acceso.
    """

    def has_permission(self, request, view):
        user = request.user
        if not user.is_authenticated:
            return False

        if is_admin(user):
            return True

        if is_tutor(user):
            return True

        return False

    def has_object_permission(self, request, view, obj: Ubicacion):
        user = request.user

        if is_admin(user):
            return True

        if is_tutor(user):
            return obj.mascotas.filter(perfil_tutor=user.perfil_tutor).exists()

        return False


# ========= Cartillas / Historial / Vacunas =========

class CartillaMedicaPermission(permissions.BasePermission):
    """
    - ADMIN: CRUD completo.
    - TUTOR: solo cartillas de sus mascotas.
    """

    def has_permission(self, request, view):
        user = request.user
        if not user.is_authenticated:
            return False
        return is_admin(user) or is_tutor(user)

    def has_object_permission(self, request, view, obj: CartillaMedica):
        user = request.user
        if is_admin(user):
            return True
        if is_tutor(user):
            return obj.mascota.perfil_tutor_id == user.perfil_tutor.pk
        return False


class HistorialMedicoPermission(permissions.BasePermission):
    """
    - ADMIN y TUTOR: acceso.
    """

    def has_permission(self, request, view):
        user = request.user
        if not user.is_authenticated:
            return False
        return is_admin(user) or is_tutor(user)

    def has_object_permission(self, request, view, obj: HistorialMedico):
        # Aquí podrías refinar más si relacionas historial con mascota/tutor
        return self.has_permission(request, view)


class VacunaPermission(permissions.BasePermission):
    """
    - ADMIN: CRUD completo.
    - TUTOR: solo vacunas de cartillas de sus mascotas.
    """

    def has_permission(self, request, view):
        user = request.user
        if not user.is_authenticated:
            return False
        return is_admin(user) or is_tutor(user)

    def has_object_permission(self, request, view, obj: Vacuna):
        user = request.user
        if is_admin(user):
            return True
        if is_tutor(user):
            return obj.cartilla_medica.mascota.perfil_tutor_id == user.perfil_tutor.pk
        return False


# ========= Solicitudes =========

class SolicitudAdopcionPermission(permissions.BasePermission):
    """
    - ADMIN: CRUD completo.
    - ADOPTANTE: CRUD solo de SUS solicitudes.
    - TUTOR: ver/actualizar solicitudes de SUS mascotas.
    """

    def has_permission(self, request, view):
        user = request.user
        if not user.is_authenticated:
            return False

        if is_admin(user):
            return True

        if is_adoptante(user):
            return True

        if is_tutor(user):
            if view.action in ("create", "destroy"):
                return False
            return True

        return False

    def has_object_permission(self, request, view, obj: SolicitudAdopcion):
        user = request.user

        if is_admin(user):
            return True

        if is_adoptante(user):
            return obj.perfil_adoptante_id == user.perfil_adoptante.pk

        if is_tutor(user):
            return obj.mascota.perfil_tutor_id == user.perfil_tutor.pk

        return False


# ========= Fotos =========

class FotoMascotaPermission(permissions.BasePermission):
    """
    - ADMIN: todo.
    - TUTOR: fotos solo de sus mascotas.
    - ADOPTANTE: solo lectura (para ver fotos en el dashboard).
    """

    def has_permission(self, request, view):
        user = request.user
        if not user.is_authenticated:
            return False

        if is_admin(user) or is_tutor(user):
            return True

        if is_adoptante(user):
            return request.method in permissions.SAFE_METHODS

        return False

    def has_object_permission(self, request, view, obj: FotoMascota):
        user = request.user

        if is_admin(user):
            return True

        if is_tutor(user):
            return obj.mascota.perfil_tutor_id == user.perfil_tutor.pk

        if is_adoptante(user):
            return request.method in permissions.SAFE_METHODS

        return False


# ========= Notificaciones =========

class NotificacionPermission(permissions.BasePermission):
    """
    - ADMIN: todo.
    - TUTOR: solo sus notificaciones.
    - ADOPTANTE: sin acceso (en tu modelo solo apuntas al tutor).
    """

    def has_permission(self, request, view):
        user = request.user
        if not user.is_authenticated:
            return False
        return is_admin(user) or is_tutor(user)

    def has_object_permission(self, request, view, obj: Notificacion):
        user = request.user
        if is_admin(user):
            return True
        if is_tutor(user):
            return obj.perfil_tutor_id == user.perfil_tutor.pk
        return False


# ========= Valoraciones =========

class ValoracionPermission(permissions.BasePermission):
    """
    - ADMIN: puede ver todas.
    - Cualquier usuario autenticado: puede crear/gestionar SOLO sus valoraciones.
    """

    def has_permission(self, request, view):
        user = request.user
        return bool(user and user.is_authenticated)

    def has_object_permission(self, request, view, obj: Valoracion):
        user = request.user
        if is_admin(user):
            return True
        return obj.usuario_id == user.id


class SeguimientoSolicitudPermission(permissions.BasePermission):
    """
    Permisos para SeguimientoSolicitud:

    - ADMIN: acceso completo a todos los seguimientos.
    - ADOPTANTE: solo puede ver/gestionar seguimientos de SUS solicitudes.
    - TUTOR: solo puede ver/gestionar seguimientos de solicitudes de SUS mascotas.
    """

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False

        # Solo estos roles tienen acceso al recurso
        if is_admin(user) or is_tutor(user) or is_adoptante(user):
            return True

        return False

    def has_object_permission(self, request, view, obj: SeguimientoSolicitud):
        user = request.user

        # ADMIN puede todo
        if is_admin(user):
            return True

        # ADOPTANTE: solo seguimientos de sus propias solicitudes
        if is_adoptante(user):
            return obj.solicitud.perfil_adoptante_id == user.perfil_adoptante.pk

        # TUTOR: solo seguimientos de solicitudes de SUS mascotas
        if is_tutor(user):
            return obj.solicitud.mascota.perfil_tutor_id == user.perfil_tutor.pk

        return False
