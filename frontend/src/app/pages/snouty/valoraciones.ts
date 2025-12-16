import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';

import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { RatingModule } from 'primeng/rating';
import { AutoCompleteModule } from 'primeng/autocomplete';

const API_URL = 'http://localhost:8000/api';

export interface AdoptanteUsuario {
  id: number;
  perfilAdoptanteId: number;
  username: string;
  nombres: string;
  apellidos: string;
  email: string;

  // 👇 Esto es lo que debe mostrarse en el input
  displayName: string;

  promedio_puntuacion?: number;
  total_valoraciones?: number;
}

export interface Valoracion {
  id: number;
  usuario: number;
  puntuacion: number;
  comentario: string | null;
  creado_en: string;
}

@Component({
  selector: 'app-snouty-valoraciones-page',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    TableModule,
    ButtonModule,
    DialogModule,
    RatingModule,
    AutoCompleteModule,
  ],
  template: `
  <div class="valoraciones-container">

    <!-- ==== CARD DE BUSCADOR === -->
    <div class="card valoraciones-card shadow-2">
      <div class="text-center mb-3">
        <h2 class="m-0">Valoraciones de usuarios adoptantes</h2>
      </div>

      <div class="valoraciones-search-row">
        <div class="valoraciones-search-inline">

          <!-- ✅ AUTOCOMPLETE (sin [object Object]) -->
          <p-autoComplete
            class="valoraciones-autocomplete"
            [(ngModel)]="searchValue"
            [suggestions]="adoptanteSuggestions"
            (completeMethod)="buscarAdoptante($event)"
            (onSelect)="onSelectAdoptante($event)"
            (onClear)="onClearSearch()"
            field="displayName"

            [forceSelection]="false"
            [minLength]="1"
            [delay]="200"
            [showClear]="true"
            placeholder="Buscar por nombre, apellido o username"
          >
            <ng-template pTemplate="item" let-item>
              <div class="flex flex-column">
                <span class="font-medium">
                  {{ item.nombres }} {{ item.apellidos }}
                </span>
                <small class="text-color-secondary">
                  @{{ item.username }}
                </small>
              </div>
            </ng-template>
          </p-autoComplete>

          <button
            pButton
            icon="pi pi-search"
            class="p-button-rounded p-button-icon-only valoraciones-search-icon-btn"
            (click)="applyFilterFromSearchValue()"
            aria-label="Buscar"
          ></button>

        </div>
      </div>
    </div>

    <!-- ==== LISTADO === -->
    <div class="card valoraciones-list-card shadow-2">
      <p-table
        [value]="filteredAdoptantes"
        [paginator]="true"
        [rows]="8"
        [responsiveLayout]="'scroll'"
        [styleClass]="'p-datatable-sm'"
      >
        <ng-template pTemplate="header">
          <tr class="text-center">
            <th>Usuario</th>
            <th>Promedio</th>
            <th>Valoraciones</th>
            <th style="width: 9rem;">Acciones</th>
          </tr>
        </ng-template>

        <ng-template pTemplate="body" let-row>
          <tr class="text-center">
            <td>
              <div class="flex flex-column align-items-center">
                <span class="font-medium">{{ row.username }}</span>
                <small class="text-color-secondary">
                  {{ row.nombres }} {{ row.apellidos }}
                </small>
              </div>
            </td>

            <td>
              <div class="flex flex-column align-items-center gap-1">
                <p-rating
                  [ngModel]="row.promedio_puntuacion || 0"
                  [readonly]="true"
                  [stars]="5"
                ></p-rating>
                <small *ngIf="row.total_valoraciones">
                  {{ row.promedio_puntuacion | number:'1.1-2' }}
                </small>
                <small *ngIf="!row.total_valoraciones">
                  Sin valoraciones
                </small>
              </div>
            </td>

            <td>{{ row.total_valoraciones || 0 }}</td>

            <td>
              <button
                pButton
                type="button"
                icon="pi pi-eye"
                label="Ver"
                class="p-button-text p-button-sm w-full"
                (click)="abrirDetalle(row)"
              ></button>
            </td>
          </tr>
        </ng-template>

        <ng-template pTemplate="emptymessage">
          <tr>
            <td colspan="4" class="text-center">
              No se encontraron adoptantes.
            </td>
          </tr>
        </ng-template>
      </p-table>
    </div>

    <!-- ==== DIALOG === -->
    <p-dialog
      [(visible)]="displayDialog"
      [modal]="true"
      [style]="{ width: '40rem' }"
      [dismissableMask]="true"
      *ngIf="selectedAdoptante"
    >
      <ng-template pTemplate="header">
        <div class="flex align-items-center gap-2">
          <i class="pi pi-user"></i>
          <div>
            <div class="font-bold">
              {{ selectedAdoptante.nombres }} {{ selectedAdoptante.apellidos }}
              ({{ selectedAdoptante.username }})
            </div>
            <small>{{ selectedAdoptante.email }}</small>
          </div>
        </div>
      </ng-template>

      <ng-template pTemplate="content">
        <h6 class="text-center mb-3">Registrar nueva valoración</h6>

        <div class="flex justify-content-center mb-2">
          <p-rating [(ngModel)]="nuevaPuntuacion" [stars]="5"></p-rating>
        </div>

        <textarea
          class="p-inputtext p-inputtextarea w-full"
          rows="3"
          [(ngModel)]="nuevoComentario"
          placeholder="Escriba un comentario (opcional)"
        ></textarea>

        <div class="flex justify-content-end mt-2">
          <button
            pButton
            label="Guardar valoración"
            [disabled]="nuevaPuntuacion < 1 || savingValoracion"
            (click)="guardarValoracion()"
          ></button>
        </div>

        <h6 class="mt-4 text-center">Historial de comentarios</h6>

        <p-table [value]="valoracionesAdoptante" [responsiveLayout]="'scroll'">
          <ng-template pTemplate="header">
            <tr class="text-center">
              <th>Fecha</th>
              <th>Puntuación</th>
              <th>Comentario</th>
            </tr>
          </ng-template>

          <ng-template pTemplate="body" let-val>
            <tr class="text-center">
              <td>{{ val.creado_en | date:'short' }}</td>
              <td>
                <p-rating [ngModel]="val.puntuacion" [readonly]="true"></p-rating>
              </td>
              <td class="text-left">{{ val.comentario || '-' }}</td>
            </tr>
          </ng-template>
        </p-table>
      </ng-template>
    </p-dialog>

  </div>
  `,
  styles: [`
    .valoraciones-container {
      max-width: 1200px;
      margin: 1rem auto;
      display: flex;
      flex-direction: column;
      gap: 1.5rem;
    }

    .valoraciones-card,
    .valoraciones-list-card {
      border: none !important;
      border-radius: 18px !important;
      padding: 1.5rem;
      box-shadow: 0 5px 20px rgba(0,0,0,0.08);
      background: #ffffff;
    }

    .valoraciones-search-row {
      display: flex;
      justify-content: center;
      width: 100%;
    }

    /* ✅ más ancho real */
    .valoraciones-search-inline {
      display: flex;
      align-items: center;
      width: 100%;
      max-width: 1050px; /* 👈 MÁS ANCHO */
    }

    /* ✅ fuerza ancho en el componente autocomplete */
    :host ::ng-deep .valoraciones-autocomplete {
      width: 100% !important;
      flex: 1 !important;
    }

    :host ::ng-deep .valoraciones-autocomplete .p-autocomplete,
    :host ::ng-deep .valoraciones-autocomplete .p-autocomplete-input {
      width: 100% !important;
    }

    :host ::ng-deep .valoraciones-autocomplete .p-autocomplete-input {
      height: 48px !important;
      font-size: 1.05rem !important;
      border-radius: 14px 0 0 14px !important;
    }

    /* ✅ placeholder visible */
    :host ::ng-deep .valoraciones-autocomplete .p-autocomplete-input::placeholder {
      opacity: 0.8;
    }

    .valoraciones-search-icon-btn {
      width: 54px;
      height: 48px;
      margin-left: -4px;
      border-radius: 0 14px 14px 0 !important;
    }
  `]
})
export class SnoutyValoracionesPage implements OnInit {

  adoptantes: AdoptanteUsuario[] = [];
  filteredAdoptantes: AdoptanteUsuario[] = [];

  // OJO: el autocomplete guarda objeto cuando seleccionas (normal en PrimeNG)
  searchValue: any = null;
  adoptanteSuggestions: AdoptanteUsuario[] = [];

  displayDialog = false;
  selectedAdoptante: AdoptanteUsuario | null = null;

  valoracionesAdoptante: Valoracion[] = [];

  nuevaPuntuacion = 0;
  nuevoComentario = '';
  savingValoracion = false;

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.cargarAdoptantes();
  }

  private cargarAdoptantes(): void {
    this.http.get<any>(`${API_URL}/perfiles-adoptante/`).subscribe({
      next: (resp) => {
        const results = resp?.results ?? resp;

        this.adoptantes = (results as any[]).map((item) => {
          const user = item.user || {};
          const perfil = user.perfil_usuario || {};

          const nombres = (perfil.nombres || '').trim();
          const apellidos = (perfil.apellidos || '').trim();
          const username = (user.username || '').trim();

          const displayName = `${nombres} ${apellidos}`.trim() + (username ? ` (@${username})` : '');

          // ✅ Truco definitivo contra [object Object]
          // aunque field falle, el objeto ya "sabe" convertirse a texto
          const obj: any = {
            id: user.id,
            perfilAdoptanteId: item.id,
            username,
            nombres,
            apellidos,
            email: user.email || '',
            displayName,
            promedio_puntuacion: 0,
            total_valoraciones: 0,
          };
          obj.toString = () => displayName; // 👈 clave
          return obj as AdoptanteUsuario;
        });

        this.cargarRanking();
      },
      error: (err) => console.error(err),
    });
  }

  private cargarRanking(): void {
    this.http.get<any[]>(`${API_URL}/valoraciones/ranking/`).subscribe({
      next: (ranking) => {
        const map = new Map<number, { promedio: number; total: number }>();

        ranking.forEach((r) =>
          map.set(r.usuario, {
            promedio: r.promedio_puntuacion,
            total: r.total_valoraciones,
          })
        );

        this.adoptantes = this.adoptantes.map((a) => {
          const obj: any = {
            ...a,
            promedio_puntuacion: map.get(a.id)?.promedio ?? 0,
            total_valoraciones: map.get(a.id)?.total ?? 0,
          };
          obj.toString = () => a.displayName; // mantiene el fix
          return obj;
        });

        this.adoptantes.sort(
          (a, b) => (b.promedio_puntuacion || 0) - (a.promedio_puntuacion || 0)
        );

        this.filteredAdoptantes = [...this.adoptantes];
      },
      error: (err) => console.error(err),
    });
  }

  // ✅ Se dispara mientras escribes (búsqueda automática)
  buscarAdoptante(event: { query: string }): void {
    const q = (event.query || '').trim().toLowerCase();

    if (!q) {
      this.adoptanteSuggestions = [];
      this.filteredAdoptantes = [...this.adoptantes];
      return;
    }

    this.adoptanteSuggestions = this.adoptantes
      .filter((a) => this.matchAdoptante(a, q))
      .slice(0, 10);

    this.filteredAdoptantes = this.adoptantes.filter((a) => this.matchAdoptante(a, q));
  }

  onSelectAdoptante(ev: any): void {
    const a: AdoptanteUsuario = ev?.value;
    if (!a) return;
    this.filteredAdoptantes = [a];
  }

  onClearSearch(): void {
    this.searchValue = null;
    this.adoptanteSuggestions = [];
    this.filteredAdoptantes = [...this.adoptantes];
  }

  applyFilterFromSearchValue(): void {
    if (!this.searchValue) {
      this.filteredAdoptantes = [...this.adoptantes];
      return;
    }

    // si seleccionó objeto
    if (typeof this.searchValue === 'object') {
      this.filteredAdoptantes = [this.searchValue];
      return;
    }

    // si escribió texto
    const q = String(this.searchValue).trim().toLowerCase();
    this.filteredAdoptantes = this.adoptantes.filter((a) => this.matchAdoptante(a, q));
  }

  private matchAdoptante(a: AdoptanteUsuario, q: string): boolean {
    return (
      (a.nombres || '').toLowerCase().includes(q) ||
      (a.apellidos || '').toLowerCase().includes(q) ||
      (a.username || '').toLowerCase().includes(q) ||
      (a.email || '').toLowerCase().includes(q)
    );
  }

  abrirDetalle(a: AdoptanteUsuario): void {
    this.selectedAdoptante = a;
    this.displayDialog = true;
    this.nuevaPuntuacion = 0;
    this.nuevoComentario = '';
    this.cargarValoracionesAdoptante(a.id);
  }

  private cargarValoracionesAdoptante(id: number): void {
    this.http.get<any>(`${API_URL}/valoraciones/?usuario=${id}`).subscribe({
      next: (resp) => {
        this.valoracionesAdoptante = resp?.results ?? resp;
      },
      error: (err) => console.error(err),
    });
  }

  guardarValoracion(): void {
    if (!this.selectedAdoptante) return;

    const payload = {
      usuario: this.selectedAdoptante.id,
      puntuacion: this.nuevaPuntuacion,
      comentario: this.nuevoComentario || null,
    };

    this.savingValoracion = true;

    this.http.post(`${API_URL}/valoraciones/`, payload).subscribe({
      next: () => {
        this.savingValoracion = false;
        this.cargarValoracionesAdoptante(this.selectedAdoptante!.id);
        this.cargarRanking();
        this.nuevaPuntuacion = 0;
        this.nuevoComentario = '';
      },
      error: () => (this.savingValoracion = false),
    });
  }
}
