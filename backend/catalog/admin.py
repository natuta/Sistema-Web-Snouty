from django.contrib import admin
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
    SeguimientoSolicitud,   # 👈 AÑADIDO
)

# Registramos los modelos sin ModelAdmin personalizados
admin.site.register(PerfilUsuario)
admin.site.register(PerfilTutor)
admin.site.register(PerfilAdoptante)
admin.site.register(Administrador)
admin.site.register(Especie)
admin.site.register(Raza)
admin.site.register(Ubicacion)
admin.site.register(Mascota)
admin.site.register(FotoMascota)
admin.site.register(HistorialMedico)
admin.site.register(CartillaMedica)
admin.site.register(Vacuna)
admin.site.register(SolicitudAdopcion)
admin.site.register(Notificacion)
admin.site.register(Valoracion)
admin.site.register(SeguimientoSolicitud)  # 👈 REGISTRADO
