from rest_framework import serializers
from django.utils import timezone
from django.contrib.auth.models import User
from django.db import IntegrityError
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


# ============================================================
# USUARIO Y PERFILES
# ============================================================

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "username", "email"]


class PerfilUsuarioSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)

    class Meta:
        model = PerfilUsuario
        fields = [
            "user",
            "nombres",
            "apellidos",
            "telefono",
            "foto_perfil_s3",
            "estado",
            "created_at",
            "updated_at",
        ]


class CrearUsuarioCompletoSerializer(serializers.Serializer):
    """
    Crea un usuario completo con:
    - User
    - PerfilUsuario
    - PerfilTutor / PerfilAdoptante / Administrador
    """

    # DATOS DEL USER
    username = serializers.CharField(required=False)
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)

    # PERFIL BASE
    nombres = serializers.CharField()
    apellidos = serializers.CharField()
    telefono = serializers.CharField(required=False, allow_blank=True)
    foto_perfil_s3 = serializers.CharField(required=False, allow_blank=True)
    estado = serializers.BooleanField(required=False, default=True)

    # ROLES
    rol = serializers.ChoiceField(choices=["TUTOR", "ADOPTANTE", "ADMIN"])

    # CAMPOS ESPECIALES
    nit = serializers.CharField(required=False, allow_blank=True)
    ci = serializers.CharField(required=False, allow_blank=True)
    tiene_patio = serializers.BooleanField(required=False)
    foto_factura_s3 = serializers.CharField(required=False, allow_blank=True)
    tipo_admin = serializers.CharField(required=False, allow_blank=True)

    def validate(self, attrs):
        email = attrs.get("email")
        username = attrs.get("username") or email

        # evitar duplicados
        if User.objects.filter(username=username).exists():
            raise serializers.ValidationError({"email": "Este usuario ya existe."})

        if User.objects.filter(email=email).exists():
            raise serializers.ValidationError({"email": "Ya hay un usuario con este correo."})

        return attrs

    def create(self, validated_data):
        rol = validated_data.pop("rol")
        username = validated_data.pop("username", None) or validated_data["email"]

        try:
            user = User.objects.create_user(
                username=username,
                email=validated_data["email"],
                password=validated_data["password"],
            )
        except IntegrityError:
            raise serializers.ValidationError({"email": "Este correo ya está registrado."})

        validated_data.pop("password", None)

        perfil = PerfilUsuario.objects.create(
            user=user,
            nombres=validated_data.get("nombres"),
            apellidos=validated_data.get("apellidos"),
            telefono=validated_data.get("telefono"),
            foto_perfil_s3=validated_data.get("foto_perfil_s3"),
            estado=validated_data.get("estado", True)
        )

        # CREAR PERFIL SEGÚN ROL
        if rol == "TUTOR":
            PerfilTutor.objects.create(user=user, nit=validated_data.get("nit"))

        elif rol == "ADOPTANTE":
            PerfilAdoptante.objects.create(
                user=user,
                ci=validated_data.get("ci"),
                tiene_patio=validated_data.get("tiene_patio", False),
                foto_factura_s3=validated_data.get("foto_factura_s3")
            )

        elif rol == "ADMIN":
            Administrador.objects.create(
                user=user,
                tipo=validated_data.get("tipo_admin", "OPERADOR")
            )

        self._rol = rol
        return perfil

    def to_representation(self, instance):
        user = instance.user
        rol = getattr(self, "_rol", None)

        # detectar rol si no viene del create()
        if rol is None:
            if hasattr(user, "perfil_tutor"):
                rol = "TUTOR"
            elif hasattr(user, "perfil_adoptante"):
                rol = "ADOPTANTE"
            elif hasattr(user, "perfil_admin"):
                rol = "ADMIN"
            else:
                rol = "DESCONOCIDO"

        return {
            "id": user.id,
            "email": user.email,
            "nombres": instance.nombres,
            "apellidos": instance.apellidos,
            "telefono": instance.telefono,
            "estado": instance.estado,
            "rol": rol,
            "perfil": f"{instance.nombres} {instance.apellidos}",
        }


# ============================================================
# PERFILES DE ROL
# ============================================================

class PerfilTutorSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    user_id = serializers.PrimaryKeyRelatedField(
        source="user", queryset=User.objects.all(), write_only=True
    )

    class Meta:
        model = PerfilTutor
        fields = ["user", "user_id", "nit"]


class PerfilAdoptanteSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    user_id = serializers.PrimaryKeyRelatedField(
        source="user", queryset=User.objects.all(), write_only=True
    )

    class Meta:
        model = PerfilAdoptante
        fields = ["user", "user_id", "ci", "tiene_patio", "foto_factura_s3"]


class AdministradorSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)

    class Meta:
        model = Administrador
        fields = ["user", "tipo"]


# ========== ESPECIES / RAZAS ==========

class EspecieSerializer(serializers.ModelSerializer):
    class Meta:
        model = Especie
        fields = ["id", "nombre"]


class RazaSerializer(serializers.ModelSerializer):
    especie_id = serializers.PrimaryKeyRelatedField(
        source="especie",
        queryset=Especie.objects.all()
    )

    class Meta:
        model = Raza
        fields = ["id", "especie_id", "nombre"]

    def validate_nombre(self, value):
        if not value or not value.strip():
            raise serializers.ValidationError("El nombre de la raza es obligatorio.")
        return value.strip()

    def validate(self, attrs):
        especie = attrs.get("especie")
        nombre = attrs.get("nombre") or getattr(self.instance, "nombre", None)

        if especie and nombre:
            qs = Raza.objects.filter(
                especie=especie,
                nombre__iexact=nombre.strip()
            )
            if self.instance:
                qs = qs.exclude(id=self.instance.id)
            if qs.exists():
                raise serializers.ValidationError(
                    {"nombre": "Ya existe una raza con ese nombre para la especie seleccionada."}
                )
        return attrs

from rest_framework import serializers
from django.utils import timezone

from .models import (
    Mascota,
    FotoMascota,
    Especie,
    Raza,
    Ubicacion,
    PerfilTutor,
)


# ========== FOTOS MASCOTA ==========
class FotoMascotaSerializer(serializers.ModelSerializer):
    # Usamos mascota_id en lugar de mascota completa
    mascota_id = serializers.PrimaryKeyRelatedField(
        queryset=Mascota.objects.all(),
        source="mascota"
    )

    # Campo calculado para devolver siempre una URL válida
    imagen_url = serializers.SerializerMethodField()

    class Meta:
        model = FotoMascota
        fields = [
            "id",
            "mascota_id",
            "imagen",        # archivo subido (solo escritura)
            "s3_url",        # URL S3 guardada en el modelo
            "imagen_url",    # URL final para mostrar en el frontend
            "fecha",
        ]
        extra_kwargs = {
            # El archivo solo se usa al crear/actualizar, no se devuelve en GET
            "imagen": {"write_only": True, "required": False, "allow_null": True},
            # La URL S3 se genera en el modelo, solo lectura
            "s3_url": {"read_only": True},
        }

    def get_imagen_url(self, obj):
        """
        Siempre prioriza la URL S3.
        Si no hay s3_url, intenta usar la URL del campo imagen (si existe).
        Si no hay nada, devuelve None.
        """
        if obj.s3_url:
            return obj.s3_url
        if obj.imagen:
            try:
                return obj.imagen.url
            except Exception:
                pass
        return None


# ========== MASCOTAS ==========
class MascotaSerializer(serializers.ModelSerializer):
    especie_id = serializers.PrimaryKeyRelatedField(
        queryset=Especie.objects.all(),
        source="especie"
    )
    raza_id = serializers.PrimaryKeyRelatedField(
        queryset=Raza.objects.all(),
        source="raza",
        allow_null=True,
        required=False
    )
    ubicacion_id = serializers.PrimaryKeyRelatedField(
        queryset=Ubicacion.objects.all(),
        source="ubicacion",
        allow_null=True,
        required=False
    )
    perfil_tutor_id = serializers.PrimaryKeyRelatedField(
        queryset=PerfilTutor.objects.all(),
        source="perfil_tutor"
    )

    edad_valor = serializers.IntegerField(
        required=False,
        allow_null=True,
        min_value=0
    )
    edad_unidad = serializers.ChoiceField(
        required=False,
        choices=[("MESES", "Meses"), ("ANIOS", "Años")]
    )

    # 👇 se usa el serializer corregido de FotoMascota
    fotos = FotoMascotaSerializer(many=True, read_only=True)

    tutor_nombres = serializers.CharField(
        source="perfil_tutor.user.perfil_usuario.nombres",
        read_only=True
    )
    tutor_apellidos = serializers.CharField(
        source="perfil_tutor.user.perfil_usuario.apellidos",
        read_only=True
    )
    tutor_telefono = serializers.CharField(
        source="perfil_tutor.user.perfil_usuario.telefono",
        read_only=True
    )
    tutor_email = serializers.EmailField(
        source="perfil_tutor.user.email",
        read_only=True
    )

    especie_nombre = serializers.CharField(
        source="especie.nombre", read_only=True
    )
    raza_nombre = serializers.CharField(
        source="raza.nombre", read_only=True
    )

    class Meta:
        model = Mascota
        fields = [
            "id",
            "nombre",
            "sexo",
            "edad_meses",
            "edad_valor",
            "edad_unidad",
            "estado",
            "fecha_registro",
            "color",
            "tamano_cm",
            "descripcion",
            "especie_id",
            "raza_id",
            "ubicacion_id",
            "perfil_tutor_id",
            "created_at",
            "updated_at",
            "fotos",
            "tutor_nombres",
            "tutor_apellidos",
            "tutor_telefono",
            "tutor_email",
            "especie_nombre",
            "raza_nombre",
        ]
        read_only_fields = [
            "created_at",
            "updated_at",
            "fotos",
            "tutor_nombres",
            "tutor_apellidos",
            "tutor_telefono",
            "tutor_email",
            "especie_nombre",
            "raza_nombre",
        ]

    def validate_fecha_registro(self, value):
        if value and value > timezone.now().date():
            raise serializers.ValidationError("La fecha de registro no puede ser futura.")
        return value

    def validate(self, attrs):
        edad_valor = attrs.pop("edad_valor", None)
        edad_unidad = attrs.pop("edad_unidad", None)

        if edad_valor is not None:
            if edad_unidad is None:
                edad_unidad = "MESES"

            if edad_unidad not in ("MESES", "ANIOS"):
                raise serializers.ValidationError(
                    {"edad_unidad": "Unidad de edad inválida. Use 'MESES' o 'ANIOS'."}
                )

            if edad_unidad == "ANIOS":
                attrs["edad_meses"] = edad_valor * 12
            else:
                attrs["edad_meses"] = edad_valor

        especie = attrs.get("especie") or getattr(self.instance, "especie", None)
        raza = attrs.get("raza") or getattr(self.instance, "raza", None)

        if raza and especie and raza.especie_id != especie.id:
            raise serializers.ValidationError(
                {"raza_id": "La raza seleccionada no corresponde a la especie elegida."}
            )

        return attrs

    def to_representation(self, instance):
        data = super().to_representation(instance)
        edad_meses = instance.edad_meses

        if edad_meses is None:
            data["edad_valor"] = None
            data["edad_unidad"] = "MESES"
        else:
            if edad_meses % 12 == 0:
                data["edad_valor"] = edad_meses // 12
                data["edad_unidad"] = "ANIOS"
            else:
                data["edad_valor"] = edad_meses
                data["edad_unidad"] = "MESES"

        return data

# ========== UBICACIONES ==========

class UbicacionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Ubicacion
        fields = ["id", "direccion", "latitud", "longitud", "created_at"]
        extra_kwargs = {
            "created_at": {"read_only": True},
        }

    def validate_latitud(self, value):
        if value is not None and (value < -90 or value > 90):
            raise serializers.ValidationError("La latitud debe estar entre -90 y 90.")
        return value

    def validate_longitud(self, value):
        if value is not None and (value < -180 or value > 180):
            raise serializers.ValidationError("La longitud debe estar entre -180 y 180.")
        return value

# catalog/serializers.py


# ========== HISTORIALES ==========

class HistorialMedicoSerializer(serializers.ModelSerializer):
    class Meta:
        model = HistorialMedico
        fields = ["id", "aws_s3_file"]

from rest_framework import serializers
from .models import Mascota, FotoMascota

class FotoMascotaSerializer(serializers.ModelSerializer):
    mascota_id = serializers.PrimaryKeyRelatedField(
        queryset=Mascota.objects.all(),
        source="mascota"
    )

    imagen_url = serializers.SerializerMethodField()

    class Meta:
        model = FotoMascota
        fields = [
            "id",
            "mascota_id",
            "imagen",        # write_only
            "s3_url",        # read_only
            "imagen_url",    # computed
            "fecha",
        ]
        extra_kwargs = {
            "imagen": {"write_only": True, "required": False, "allow_null": True},
            "s3_url": {"read_only": True},
        }

    def get_imagen_url(self, obj):
        if getattr(obj, "s3_url", None):
            return obj.s3_url
        if getattr(obj, "imagen", None):
            try:
                return obj.imagen.url
            except Exception:
                return None
        return None

# ========== CARTILLAS MÉDICAS ==========

class CartillaMedicaSerializer(serializers.ModelSerializer):
    mascota_id = serializers.PrimaryKeyRelatedField(
        queryset=Mascota.objects.all(),
        source="mascota"
    )
    historial_medico_id = serializers.PrimaryKeyRelatedField(
        queryset=HistorialMedico.objects.all(),
        source="historial_medico",
        allow_null=True,
        required=False
    )

    class Meta:
        model = CartillaMedica
        fields = [
            "id",
            "mascota_id",
            "historial_medico_id",
            "esterilizado",
            "enfermedades_anteriores",
            "actitud",
            "alergias",
            "condicion_corporal",
            "peso_kg",
            "estado_deshidratacion",
            "mucosa_oral_conjuntival",
            "mucosa_intima",
            "mucosa_rectal",
            "mucosa_ojos",
            "mucosa_nodulos",
            "mucosa_piel",
            "locomocion",
            "temperatura_c",
            "frec_cardiaca_lpm",
            "frec_respiratoria_rpm",
            "fecha",
        ]

    def validate_fecha(self, value):
        if value and value > timezone.now().date():
            raise serializers.ValidationError("La fecha de la cartilla no puede ser futura.")
        return value


# ========== VACUNAS ==========

class VacunaSerializer(serializers.ModelSerializer):
    cartilla_medica_id = serializers.PrimaryKeyRelatedField(
        queryset=CartillaMedica.objects.all(),
        source="cartilla_medica"
    )

    class Meta:
        model = Vacuna
        fields = [
            "id",
            "cartilla_medica_id",
            "tipo",
            "producto",
            "fecha_aplicacion",
            "proxima_dosis",
            "veterinaria",
        ]

    def validate_fecha_aplicacion(self, value):
        if value and value > timezone.now().date():
            raise serializers.ValidationError("La fecha de aplicación no puede ser futura.")
        return value

    def validate(self, attrs):
        fa = attrs.get("fecha_aplicacion")
        pd = attrs.get("proxima_dosis")
        if fa and pd and pd < fa:
            raise serializers.ValidationError(
                {"proxima_dosis": "La próxima dosis no puede ser anterior a la fecha de aplicación."}
            )
        return attrs


# ========== SOLICITUDES DE ADOPCIÓN ==========

class SolicitudAdopcionSerializer(serializers.ModelSerializer):
    mascota_id = serializers.PrimaryKeyRelatedField(
        source='mascota',
        queryset=Mascota.objects.all()
    )
    perfil_adoptante_id = serializers.PrimaryKeyRelatedField(
        source='perfil_adoptante',
        queryset=PerfilAdoptante.objects.all()
    )

    class Meta:
        model = SolicitudAdopcion
        fields = [
            'id',
            'mascota_id',
            'perfil_adoptante_id',
            'estado',
            'motivacion',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ('created_at', 'updated_at')

    def validate_estado(self, value):
        if value not in dict(SolicitudAdopcion.ESTADO_CHOICES):
            raise serializers.ValidationError("Estado no válido.")
        return value


# ========== NOTIFICACIONES ==========

class NotificacionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notificacion
        fields = [
            'id',
            'solicitud',
            'perfil_tutor',
            'tipo',
            'titulo',
            'cuerpo',
            'creada_en',
            'leida',
        ]


# ========== VALORACIONES ==========



class ValoracionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Valoracion
        fields = [
            'id',
            'usuario',       # id del usuario adoptante que está siendo valorado
            'puntuacion',
            'comentario',
            'creado_en',
        ]
        read_only_fields = ['creado_en']

    def validate_puntuacion(self, value):
        if value < 1 or value > 5:
            raise serializers.ValidationError("La puntuación debe estar entre 1 y 5.")
        return value

from rest_framework import serializers
from .models import SeguimientoSolicitud, SolicitudAdopcion

from rest_framework import serializers
from .models import SeguimientoSolicitud, SolicitudAdopcion


class SeguimientoSolicitudSerializer(serializers.ModelSerializer):
    # Usamos solicitud_id en lugar de la solicitud completa
    solicitud_id = serializers.PrimaryKeyRelatedField(
        queryset=SolicitudAdopcion.objects.all(),
        source="solicitud"
    )

    # Campo calculado para devolver siempre una URL válida
    imagen_url = serializers.SerializerMethodField()

    class Meta:
        model = SeguimientoSolicitud
        fields = [
            "id",
            "solicitud_id",
            "imagen",      # archivo subido (solo escritura)
            "s3_url",      # URL S3 guardada en el modelo
            "imagen_url",  # URL final para mostrar en el frontend
            "fecha",
            "obs",
        ]
        extra_kwargs = {
            # La imagen solo se usa al crear/actualizar, no se devuelve en GET
            "imagen": {
                "write_only": True,
                "required": False,
                "allow_null": True,
            },
            # La URL S3 se genera en el modelo, solo lectura
            "s3_url": {"read_only": True},
        }

    def get_imagen_url(self, obj):
        """
        Siempre prioriza la URL S3.
        Si no hay s3_url, intenta usar la URL del campo imagen (si existe).
        Si no hay nada, devuelve None.
        """
        # Puedes usar directamente la propiedad del modelo
        if hasattr(obj, "imagen_url"):
            return obj.imagen_url

        # Fallback por si acaso
        if obj.s3_url:
            return obj.s3_url
        if obj.imagen:
            try:
                return obj.imagen.url
            except Exception:
                pass
        return None
