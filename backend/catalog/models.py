# catalog/models.py
from django.db import models
from django.contrib.auth.models import User
from django.core.validators import MinValueValidator, MaxValueValidator
from django.forms import ValidationError
from django.utils import timezone


import os
import uuid
import boto3
from django.conf import settings

# ============================================================
# PERFIL BASE DEL USUARIO
# ============================================================
class PerfilUsuario(models.Model):
    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name='perfil_usuario'
    )
    nombres = models.CharField(max_length=120)
    apellidos = models.CharField(max_length=120)
    telefono = models.CharField(max_length=20, blank=True, null=True)

    # URL pública en S3 (la que usas en el frontend)
    foto_perfil_s3 = models.CharField(max_length=2048, blank=True, null=True)

    # NUEVO: campo solo para recibir el archivo desde el admin
    foto_perfil_file = models.ImageField(
        upload_to="perfiles_usuarios/",
        null=True,
        blank=True,
        help_text="Suba aquí la foto de perfil; se enviará a S3 y se guardará solo la URL."
    )

    estado = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'perfiles_usuario'

    def __str__(self):
        return f"{self.nombres} {self.apellidos} ({self.user.email})"

    def save(self, *args, **kwargs):
        """
        Si se sube una foto en foto_perfil_file y aún no hay foto_perfil_s3,
        se sube la imagen a S3 y se guarda la URL pública en foto_perfil_s3.
        Luego se limpia foto_perfil_file para no guardar el archivo localmente.
        """
        if self.foto_perfil_file and not self.foto_perfil_s3:
            # Cliente S3
            s3 = boto3.client(
                "s3",
                aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
                aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
                region_name=settings.AWS_S3_REGION_NAME,
            )

            original_name = os.path.basename(self.foto_perfil_file.name)
            ext = os.path.splitext(original_name)[1]  # .jpg, .png, etc.
            key = f"media/perfiles_usuarios/{uuid.uuid4()}{ext}"

            file_obj = self.foto_perfil_file.file
            content_type = getattr(
                file_obj,
                "content_type",
                "image/jpeg"
            )

            # Si el bucket acepta ACL públicas, está bien "public-read"
            s3.upload_fileobj(
                file_obj,
                settings.AWS_STORAGE_BUCKET_NAME,
                key,
                ExtraArgs={
                    "ACL": "public-read",
                    "ContentType": content_type,
                },
            )

            # Dominio S3 exacto desde settings (ej: s3-usuarios.s3.us-west-1.amazonaws.com)
            domain = settings.AWS_S3_CUSTOM_DOMAIN
            self.foto_perfil_s3 = f"https://{domain}/{key}"

            # No guardar archivo en disco local
            self.foto_perfil_file = None

        super().save(*args, **kwargs)

# ============================================================
# PERFILES DE ROLES
# ============================================================
class PerfilTutor(models.Model):
    user = models.OneToOneField(
        User,
        on_delete=models.RESTRICT,
        related_name='perfil_tutor',
        primary_key=True
    )
    nit = models.CharField(max_length=30, blank=True, null=True)

    class Meta:
        db_table = 'perfiles_tutor'

    def __str__(self):
        return f"Tutor: {self.user.username} - NIT: {self.nit}"


class PerfilAdoptante(models.Model):
    user = models.OneToOneField(
        User,
        on_delete=models.RESTRICT,
        related_name='perfil_adoptante',
        primary_key=True
    )
    ci = models.CharField(max_length=25)
    tiene_patio = models.BooleanField(default=False)

    # Aquí se guarda la URL pública en S3 (igual que antes)
    foto_factura_s3 = models.CharField(max_length=2048, blank=True, null=True)

    # NUEVO: campo solo para recibir el archivo (imagen/pdf) de la factura
    factura_file = models.FileField(
        upload_to="facturas_adoptantes/",
        null=True,
        blank=True,
        help_text="Suba el archivo de la factura; se enviará a S3 y aquí se guardará solo la URL."
    )

    class Meta:
        db_table = 'perfiles_adoptante'

    def __str__(self):
        return f"Adoptante: {self.user.username} - CI: {self.ci}"

    def save(self, *args, **kwargs):
        """
        Si se sube un archivo en factura_file y aún no hay foto_factura_s3,
        se sube el archivo a S3 y se guarda la URL pública en foto_factura_s3.
        Luego se limpia factura_file para no guardar el archivo localmente.
        """
        if self.factura_file and not self.foto_factura_s3:
            # Cliente S3
            s3 = boto3.client(
                "s3",
                aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
                aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
                region_name=settings.AWS_S3_REGION_NAME,
            )

            original_name = os.path.basename(self.factura_file.name)
            ext = os.path.splitext(original_name)[1]  # .jpg, .png, .pdf, etc.
            key = f"media/facturas_adoptantes/{uuid.uuid4()}{ext}"

            file_obj = self.factura_file.file
            content_type = getattr(
                file_obj,
                "content_type",
                "application/octet-stream"
            )

            # Si tu bucket tiene ACL activas y públicas, esto está bien.
            # Si alguna vez vuelve a dar error de ACL, quita la línea "ACL": "public-read".
            s3.upload_fileobj(
                file_obj,
                settings.AWS_STORAGE_BUCKET_NAME,
                key,
                ExtraArgs={
                    "ACL": "public-read",
                    "ContentType": content_type,
                },
            )

            # Dominio exacto que definiste en settings
            domain = settings.AWS_S3_CUSTOM_DOMAIN  # p.ej. s3-usuarios.s3.us-west-1.amazonaws.com
            self.foto_factura_s3 = f"https://{domain}/{key}"

            # No guardar archivo localmente en el FileField
            self.factura_file = None

        super().save(*args, **kwargs)


class Administrador(models.Model):
    user = models.OneToOneField(
        User,
        on_delete=models.RESTRICT,
        related_name='perfil_admin',
        primary_key=True
    )
    tipo = models.CharField(max_length=50)

    class Meta:
        db_table = 'administradores'

    def __str__(self):
        return f"Admin: {self.user.username} - Tipo: {self.tipo}"



# ============================================================
# ESPECIE Y RAZA (TABLAS PREEXISTENTES – managed = False)
# ============================================================
class Especie(models.Model):
    id = models.BigAutoField(primary_key=True)
    nombre = models.CharField(max_length=80, unique=True)

    class Meta:
        db_table = "especies"
      


class Raza(models.Model):
    id = models.BigAutoField(primary_key=True)
    especie = models.ForeignKey(Especie, on_delete=models.RESTRICT, db_column="especie_id")
    nombre = models.CharField(max_length=80)

    class Meta:
        db_table = "razas"
        unique_together = (("especie", "nombre"),)
     


# ============================================================
# UBICACIÓN
# ============================================================
class Ubicacion(models.Model):
    id = models.BigAutoField(primary_key=True)
    direccion = models.CharField(max_length=255, null=True, blank=True)
    latitud = models.DecimalField(max_digits=10, decimal_places=7, null=True, blank=True)
    longitud = models.DecimalField(max_digits=10, decimal_places=7, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "ubicaciones"
    


# ============================================================
# MASCOTA
# ============================================================
# ============================================================
# MASCOTA
# ============================================================
class Mascota(models.Model):
    SEXO_CHOICES = (("M", "Macho"), ("F", "Hembra"))
    ESTADO_CHOICES = (
        ("DISPONIBLE", "Disponible"),
        ("RESERVADO", "Reservado"),
        ("INACTIVO", "Inactivo"),
    )

    id = models.BigAutoField(primary_key=True)
    nombre = models.CharField(max_length=100)
    sexo = models.CharField(max_length=1, choices=SEXO_CHOICES)
    edad_meses = models.PositiveSmallIntegerField(
        null=True, blank=True, validators=[MinValueValidator(0)]
    )
    estado = models.CharField(max_length=15, choices=ESTADO_CHOICES, default="DISPONIBLE")
    fecha_registro = models.DateField()
    color = models.CharField(max_length=50, null=True, blank=True)
    tamano_cm = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[MinValueValidator(0)]
    )
    descripcion = models.TextField(null=True, blank=True)

    especie = models.ForeignKey(
        Especie, on_delete=models.RESTRICT, db_column="especie_id", related_name="mascotas"
    )
    raza = models.ForeignKey(
        Raza, on_delete=models.SET_NULL, db_column="raza_id", null=True, blank=True, related_name="mascotas"
    )
    ubicacion = models.ForeignKey(
        Ubicacion, on_delete=models.SET_NULL, db_column="ubicacion_id", null=True, blank=True, related_name="mascotas"
    )
    perfil_tutor = models.ForeignKey(
        PerfilTutor,
        on_delete=models.RESTRICT,
        db_column="perfil_tutor_id",
        related_name="mascotas"
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "mascotas"
      

    def __str__(self):
        return f"{self.nombre} ({self.estado})"

    def clean(self):
        if self.fecha_registro and self.fecha_registro > timezone.now().date():
            raise ValidationError("La fecha de registro no puede ser futura.")

        if self.raza and self.especie and self.raza.especie_id != self.especie_id:
            raise ValidationError("La raza no corresponde a la especie.")



class FotoMascota(models.Model):
    id = models.BigAutoField(primary_key=True)

    mascota = models.ForeignKey(
        Mascota,
        on_delete=models.CASCADE,
        db_column="mascota_id",
        related_name="fotos"
    )

    # Campo solo para recibir el archivo (no lo vamos a guardar en disco)
    imagen = models.ImageField(upload_to="tmp_fotos_mascotas/", null=True, blank=True)

    # Aquí guardaremos la URL pública de S3
    s3_url = models.CharField(max_length=2048, null=True, blank=True)

    fecha = models.DateField()

    class Meta:
        db_table = "fotos_mascota"

    def __str__(self):
        return f"Foto #{self.id} de {self.mascota.nombre}"

    @property
    def imagen_url(self):
        """
        Devuelve la URL de la imagen.
        Si hay s3_url, devuelve esa.
        Si no, intenta usar la URL del campo imagen (por compatibilidad).
        """
        if self.s3_url:
            return self.s3_url
        if self.imagen and hasattr(self.imagen, "url"):
            return self.imagen.url
        return None

    def save(self, *args, **kwargs):
        """
        Sube la imagen a S3, guarda SOLO la URL pública en s3_url
        con el formato:
        https://<bucket>.s3.<region>.amazonaws.com/<key>
        """
        if self.imagen and not self.s3_url:
            import boto3, os, uuid
            from django.conf import settings

            s3 = boto3.client(
                "s3",
                aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
                aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
                region_name=settings.AWS_S3_REGION_NAME,
            )

            original_name = os.path.basename(self.imagen.name)
            ext = os.path.splitext(original_name)[1]
            key = f"media/fotos_mascotas/{uuid.uuid4()}{ext}"

            file_obj = self.imagen.file
            content_type = getattr(file_obj, "content_type", "image/jpeg")

            # Si tu bucket acepta ACL, esto va OK. Si volviera a dar error,
            # simplemente quita el parámetro "ACL".
            s3.upload_fileobj(
                file_obj,
                settings.AWS_STORAGE_BUCKET_NAME,
                key,
                ExtraArgs={
                    "ACL": "public-read",
                    "ContentType": content_type,
                },
            )

            # 👉 AQUÍ ARMAMOS EXACTAMENTE LA URL QUE QUIERES
            domain = settings.AWS_S3_CUSTOM_DOMAIN  # s3-usuarios.s3.us-west-1.amazonaws.com
            self.s3_url = f"https://{domain}/{key}"

            # No guardamos archivo local
            self.imagen = None

        super().save(*args, **kwargs)



# ============================================================
# HISTORIAL MÉDICO
# ============================================================
class HistorialMedico(models.Model):
    id = models.BigAutoField(primary_key=True)
    aws_s3_file = models.CharField(max_length=2048, null=True, blank=True)

    class Meta:
        db_table = "historiales_medicos"
      


# ============================================================
# CARTILLA MÉDICA
# ============================================================
class CartillaMedica(models.Model):
    ACTITUD_CHOICES = [
        ("ASTENICO", "Asténico"),
        ("APOPLETICO", "Apoplético"),
        ("LINFATICO", "Linfático"),
    ]
    CONDICION_CHOICES = [
        ("OBESO", "Obeso"),
        ("NORMAL", "Normal"),
        ("DELGADO", "Delgado"),
        ("CAQUECTICO", "Caquéctico"),
    ]
    DESHIDRATACION_CHOICES = [
        ("NORMAL", "Normal"),
        ("5", "Al 5%"),
        ("6-7", "Al 6-7%"),
        ("8-9", "Al 8-9%"),
        ("10+", "Más de 10%"),
    ]

    id = models.BigAutoField(primary_key=True)
    mascota = models.ForeignKey(
        Mascota, on_delete=models.CASCADE, db_column="mascota_id", related_name="cartillas"
    )
    historial_medico = models.ForeignKey(
        HistorialMedico,
        on_delete=models.SET_NULL,
        db_column="historial_medico_id",
        null=True,
        blank=True,
        related_name="cartillas"
    )
    esterilizado = models.BooleanField(default=False)
    enfermedades_anteriores = models.TextField(null=True, blank=True)

    actitud = models.CharField(max_length=50, null=True, blank=True, choices=ACTITUD_CHOICES)
    alergias = models.TextField(null=True, blank=True)
    condicion_corporal = models.CharField(max_length=50, null=True, blank=True, choices=CONDICION_CHOICES)
    peso_kg = models.DecimalField(
        max_digits=5, decimal_places=2, null=True, blank=True, validators=[MinValueValidator(0)]
    )
    estado_deshidratacion = models.CharField(
        max_length=50, null=True, blank=True, choices=DESHIDRATACION_CHOICES
    )
    mucosa_oral_conjuntival = models.CharField(max_length=50, null=True, blank=True)
    mucosa_intima = models.CharField(max_length=50, null=True, blank=True)
    mucosa_rectal = models.CharField(max_length=50, null=True, blank=True)
    mucosa_ojos = models.CharField(max_length=50, null=True, blank=True)
    mucosa_nodulos = models.CharField(max_length=50, null=True, blank=True)
    mucosa_piel = models.CharField(max_length=50, null=True, blank=True)
    locomocion = models.CharField(max_length=50, null=True, blank=True)
    temperatura_c = models.DecimalField(max_digits=4, decimal_places=1, null=True, blank=True)
    frec_cardiaca_lpm = models.PositiveSmallIntegerField(null=True, blank=True)
    frec_respiratoria_rpm = models.PositiveSmallIntegerField(null=True, blank=True)
    fecha = models.DateField()

    class Meta:
        db_table = "cartillas_medicas"
     


# ============================================================
# VACUNA
# ============================================================
class Vacuna(models.Model):
    id = models.BigAutoField(primary_key=True)
    cartilla_medica = models.ForeignKey(
        CartillaMedica, on_delete=models.CASCADE, db_column="cartilla_medica_id", related_name="vacunas"
    )
    tipo = models.CharField(max_length=80)
    producto = models.CharField(max_length=120, null=True, blank=True)
    fecha_aplicacion = models.DateField()
    proxima_dosis = models.DateField(null=True, blank=True)
    veterinaria = models.CharField(max_length=120, null=True, blank=True)

    class Meta:
        db_table = "vacunas"
  

# ============================================================
# SOLICITUD DE ADOPCIÓN
# ============================================================
class SolicitudAdopcion(models.Model):
    ESTADO_CHOICES = [
        ('PENDIENTE', 'Pendiente'),
        ('APROBADA', 'Aprobada'),
        ('RECHAZADA', 'Rechazada'),
        ('CANCELADA', 'Cancelada'),
    ]

    id = models.BigAutoField(primary_key=True)
    mascota = models.ForeignKey(
        Mascota, on_delete=models.RESTRICT, db_column="mascota_id", related_name="solicitudes"
    )
    perfil_adoptante = models.ForeignKey(
        PerfilAdoptante, on_delete=models.RESTRICT, db_column="perfil_adoptante_id", related_name="solicitudes"
    )
    estado = models.CharField(max_length=20, choices=ESTADO_CHOICES, default="PENDIENTE")
    motivacion = models.TextField(null=True, blank=True)
    created_at = models.DateTimeField()
    updated_at = models.DateTimeField()

    class Meta:
        db_table = "solicitudes_adopcion"
 


# ============================================================
# NOTIFICACIONES
# ============================================================
class Notificacion(models.Model):
    id = models.BigAutoField(primary_key=True)
    solicitud = models.ForeignKey(
        SolicitudAdopcion,
        on_delete=models.CASCADE,
        db_column="solicitud_id",
        related_name="notificaciones"
    )
    perfil_tutor = models.ForeignKey(
        PerfilTutor,
        on_delete=models.RESTRICT,
        db_column="perfil_tutor_id",
        related_name="notificaciones"
    )
    tipo = models.CharField(max_length=50)
    titulo = models.CharField(max_length=140)
    cuerpo = models.TextField(null=True, blank=True)
    creada_en = models.DateTimeField()
    leida = models.BooleanField(default=False)

    class Meta:
        db_table = "notificaciones"
   


# ============================================================
# VALORACIÓN
# ============================================================

class Valoracion(models.Model):
    id = models.BigAutoField(primary_key=True)
    # Usuario que está siendo valorado (normalmente ADOPTANTE)
    usuario = models.ForeignKey(
        User,
        on_delete=models.RESTRICT,
        db_column="usuario_id",
        related_name="valoraciones_recibidas"
    )
    puntuacion = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(5)]
    )
    comentario = models.TextField(null=True, blank=True)
    # Fecha automática al crear
    creado_en = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "valoraciones"

    def __str__(self):
        return f"Valoración #{self.id} ({self.puntuacion})"

from django.db import models


class SeguimientoSolicitud(models.Model):
    id = models.BigAutoField(primary_key=True)

    # 🔗 Relación: una solicitud puede tener 0..N seguimientos
    solicitud = models.ForeignKey(
        "SolicitudAdopcion",         # usar string para evitar problemas de orden
        on_delete=models.CASCADE,
        db_column="solicitud_id",
        related_name="seguimientos"
    )

    # ====== IMAGEN (como en FotoMascota) ======
    # Campo solo para recibir la imagen (no se quedará en disco al final)
    imagen = models.ImageField(
        upload_to="tmp_seguimientos/",
        null=True,
        blank=True
    )

    # URL pública de la imagen en S3
    s3_url = models.CharField(
        max_length=2048,
        null=True,
        blank=True
    )

    # Fecha del seguimiento
    fecha = models.DateField()

    # Observaciones
    obs = models.TextField(null=True, blank=True)

    class Meta:
        db_table = "seguimientos_solicitud"

    def __str__(self):
        return f"Seguimiento #{self.id} - Solicitud {self.solicitud_id}"

    # ========= PROPIEDAD DE AYUDA =========
    @property
    def imagen_url(self):
        """
        Devuelve la URL de la imagen:
        - Primero la URL S3 si existe
        - Si no, intenta usar la URL del campo imagen (compatibilidad)
        """
        if self.s3_url:
            return self.s3_url
        if self.imagen and hasattr(self.imagen, "url"):
            return self.imagen.url
        return None

    # ========= LÓGICA PARA SUBIR A S3 =========
    def save(self, *args, **kwargs):
        """
        Sube la imagen (si existe) a S3 y guarda SOLO la URL pública en s3_url.
        No deja almacenado el archivo físico local.
        """
        from django.conf import settings
        import boto3, os, uuid

        # Validación defensiva
        if not getattr(settings, "AWS_STORAGE_BUCKET_NAME", None):
            raise ValueError("AWS_STORAGE_BUCKET_NAME no está configurado. Revisa settings.py / .env")

        # Si hay imagen y aún no se ha generado s3_url -> subir a S3
        if self.imagen and not self.s3_url:
            s3 = boto3.client(
                "s3",
                aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
                aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
                region_name=settings.AWS_S3_REGION_NAME,
            )

            bucket = settings.AWS_STORAGE_BUCKET_NAME
            domain = settings.AWS_S3_CUSTOM_DOMAIN  # p.ej. snouty-bucket.s3.us-west-1.amazonaws.com

            original_name = os.path.basename(self.imagen.name)
            ext = os.path.splitext(original_name)[1]
            key = f"media/seguimientos/imagenes/{uuid.uuid4()}{ext}"

            file_obj = self.imagen.file
            content_type = getattr(file_obj, "content_type", "image/jpeg")

            s3.upload_fileobj(
                file_obj,
                bucket,
                key,
                ExtraArgs={
                    "ACL": "public-read",
                    "ContentType": content_type,
                },
            )

            # Guardamos la URL pública
            self.s3_url = f"https://{domain}/{key}"

            # No guardamos la imagen local
            self.imagen = None

        super().save(*args, **kwargs)
