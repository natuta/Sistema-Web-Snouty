// src/app/pages/snouty/snouty.models.ts

// ======== ENUMS / TIPOS AUXILIARES ========

export type SexoMascota = 'M' | 'F';

export type EstadoMascota = 'DISPONIBLE' | 'RESERVADO' | 'INACTIVO';

export type EdadUnidad = 'MESES' | 'ANIOS';

// Para cartillas médicas (backend: "ASTENICO", "APOPLETICO", "LINFATICO")
export type ActitudClinica = 'ASTENICO' | 'APOPLETICO' | 'LINFATICO';

// Backend: "OBESO", "NORMAL", "DELGADO", "CAQUECTICO"
export type CondicionCorporal =
  | 'OBESO'
  | 'NORMAL'
  | 'DELGADO'
  | 'CAQUECTICO';

// Backend: "NORMAL", "5", "6-7", "8-9", "10+"
export type EstadoDeshidratacion =
  | 'NORMAL'
  | '5'
  | '6-7'
  | '8-9'
  | '10+';

// ======== ESPECIE / RAZA ========

export interface Especie {
  id?: number;
  nombre: string;
}

export interface Raza {
  id?: number;
  especie_id: number;
  nombre: string;
}

// ======== USUARIOS / PERFILES ========

export interface Usuario {
  id: number;
  username: string;
  email: string;
  nombres: string;
  apellidos: string;
  telefono?: string;
  foto_perfil_s3?: string;
  estado: boolean;
}

export interface PerfilTutor {
  user: {
    id: number;
    username: string;
    email: string;
  };
  nit: string | null;
}

export interface PerfilAdoptante {
  // En backend: OneToOne con User
  user: {
    id: number;
    username: string;
    email: string;
  };
  ci: string;
  tiene_patio: boolean;
  foto_factura_s3?: string | null;
}

// ======== UBICACIÓN ========

export interface Ubicacion {
  id?: number;
  direccion?: string | null;
  latitud?: number | null; // DECIMAL(10,7)
  longitud?: number | null; // DECIMAL(10,7)
  created_at?: string; // datetime ISO
}

// ======== MASCOTA ========
// En BD tienes edad_meses; edad_valor + edad_unidad son solo para el formulario.

export interface Mascota {
  id: number;

  nombre: string;
  sexo: SexoMascota;

  // Campo real en BD:
  edad_meses?: number | null;

  // Campos auxiliares para UI:
  edad_valor?: number | null; // p.ej. 3
  edad_unidad?: EdadUnidad; // 'ANIOS' o 'MESES'

  estado: EstadoMascota;
  fecha_registro: string; // 'YYYY-MM-DD'

  color?: string | null;
  tamano_cm?: number | null; // DECIMAL(5,2)
  descripcion?: string | null;

  especie_id: number;
  raza_id?: number | null;
  ubicacion_id?: number | null;
  perfil_tutor_id: number;

  created_at?: string;
  updated_at?: string;
}

// ======== FOTOS DE MASCOTA ========

// snouty.models.ts
// ======== FOTOS DE MASCOTA ========

export interface FotoMascota {
  id?: number;
  mascota_id: number;

  // URL generada por el backend (prioriza S3)
  imagen_url?: string | null;

  // URL directa guardada en el modelo (S3)
  s3_url?: string | null;

  fecha: string;
}



// ======== HISTORIAL MÉDICO ========

export interface HistorialMedico {
  id?: number;
  aws_s3_file?: string | null; // URL/clave del archivo en S3
}

// ======== CARTILLA MÉDICA ========

export interface CartillaMedica {
  id?: number;

  mascota_id: number;
  historial_medico_id?: number | null;

  esterilizado: boolean;
  enfermedades_anteriores?: string | null;

  actitud?: ActitudClinica | null;
  alergias?: string | null;

  condicion_corporal?: CondicionCorporal | null;
  peso_kg?: number | null; // DECIMAL(5,2)

  estado_deshidratacion?: EstadoDeshidratacion | null;

  mucosa_oral_conjuntival?: string | null;
  mucosa_intima?: string | null;
  mucosa_rectal?: string | null;
  mucosa_ojos?: string | null;
  mucosa_nodulos?: string | null;
  mucosa_piel?: string | null;

  locomocion?: string | null;

  temperatura_c?: number | null; // DECIMAL(4,1)
  frec_cardiaca_lpm?: number | null;
  frec_respiratoria_rpm?: number | null;

  fecha: string; // 'YYYY-MM-DD'
}

// ======== VACUNAS ========

export interface Vacuna {
  id?: number;
  cartilla_medica_id: number;

  tipo: string; // p.ej. "Antirrábica"
  producto?: string | null;
  fecha_aplicacion: string; // 'YYYY-MM-DD'
  proxima_dosis?: string | null; // 'YYYY-MM-DD' o null
  veterinaria?: string | null;
}

// ======== SOLICITUDES DE ADOPCIÓN ========

export type EstadoSolicitud =
  | 'PENDIENTE'
  | 'APROBADA'
  | 'RECHAZADA'
  | 'CANCELADA';

export interface SolicitudAdopcion {
  id?: number;
  mascota_id: number;
  perfil_adoptante_id: number;
  estado: EstadoSolicitud;
  motivacion: string | null;
  created_at?: string;
  updated_at?: string;
}

// ======== AUTENTICACIÓN / ROLES ========

export type UserRole = 'TUTOR' | 'ADOPTANTE' | 'ADMIN';

export interface AuthUser {
  id: number;
  email: string;
  username: string;
  role: UserRole;
  nombres: string;
  apellidos: string;
}

export interface LoginRequest {
  username: string; // o email
  password: string;
}

export interface RegisterRequest {
  username?: string;
  email: string;
  password: string;
  nombres: string;
  apellidos: string;
  telefono?: string;
  foto_perfil_s3?: string;
  estado?: boolean;
  rol: UserRole;

  // Campos extra según rol
  nit?: string; // TUTOR
  ci?: string; // ADOPTANTE
  tiene_patio?: boolean; // ADOPTANTE
  foto_factura_s3?: string; // ADOPTANTE
  tipo_admin?: string; // ADMIN
}
