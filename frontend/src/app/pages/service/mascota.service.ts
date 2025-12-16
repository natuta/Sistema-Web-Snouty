// src/app/pages/service/mascota.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, Observable } from 'rxjs';

export interface Mascota {
  id?: number;
  nombre: string;
  sexo: 'M' | 'F';
  edad_meses?: number | null;
  edad_valor?: number | null;
  edad_unidad?: 'ANIOS' | 'MESES';
  estado: string;
  fecha_registro: string;
  color?: string | null;
  tamano_cm?: number | null;
  descripcion?: string | null;
  especie_id: number;
  raza_id?: number | null;
  ubicacion_id?: number | null;
  perfil_tutor_id: number;
  created_at?: string;
  updated_at?: string;

  especie_nombre?: string;
  raza_nombre?: string | null;
  tutor_email?: string | null;
}

// 👇 forma REAL que manda el backend para fotos
export interface FotoMascotaApi {
  id?: number;
  mascota_id: number;
  s3_url?: string | null;
  imagen_url?: string | null;
  fecha: string;
}

// 👇 forma REAL que manda el backend para mascotas (con fotos anidadas)
export interface MascotaApi extends Mascota {
  fotos?: FotoMascotaApi[];
}

export type TamanoCategoria = 'PEQUENO' | 'MEDIANO' | 'GRANDE' | 'SIN_DATO';

export interface MascotaCard extends Mascota {
  fotoUrl: string;              // URL que usa el dashboard
  tamanoCategoria: TamanoCategoria;
}

@Injectable({
  providedIn: 'root'
})
export class MascotaService {
  private baseMascotas = 'http://127.0.0.1:8000/api/mascotas/';

  constructor(private http: HttpClient) {}

  /**
   * Obtiene mascotas DISPONIBLES para adopción
   * y construye tarjetas (MascotaCard) con fotoUrl ya resuelta.
   */
  getMascotasDisponibles(): Observable<MascotaCard[]> {
    // Puede venir como lista simple o paginada { results: [...] }
    return this.http
      .get<MascotaApi[] | { results: MascotaApi[] }>(this.baseMascotas, {
        params: { estado: 'DISPONIBLE' }
      })
      .pipe(
        map((resp) => {
          let mascotas: MascotaApi[] = [];

          if (Array.isArray(resp)) {
            mascotas = resp;
          } else if (Array.isArray(resp?.results)) {
            mascotas = resp.results;
          }

          const cards: MascotaCard[] = mascotas.map((m) => {
            let fotoUrl = '';

            // Tomamos la primera foto (o podrías elegir la más reciente)
            if (m.fotos && m.fotos.length > 0) {
              const primera = m.fotos[0];
              fotoUrl =
                (primera.imagen_url || primera.s3_url || '').trim();
            }

            // Si no hay foto, devolvemos string vacío.
            // El componente ya usa defaultImage cuando fotoUrl es falsy.
            return {
              ...m,
              fotoUrl,
              tamanoCategoria: this.calcularTamanoCategoria(m.tamano_cm ?? null),
            } as MascotaCard;
          });

          console.log('Mascotas para dashboard =>', cards);
          return cards;
        })
      );
  }

  private calcularTamanoCategoria(tam: number | null): TamanoCategoria {
    if (tam == null) return 'SIN_DATO';
    if (tam < 30) return 'PEQUENO';
    if (tam < 60) return 'MEDIANO';
    return 'GRANDE';
  }
}
