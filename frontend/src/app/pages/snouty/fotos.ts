import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { forkJoin, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';

import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { DialogModule } from 'primeng/dialog';
import { SelectModule } from 'primeng/select';

import { FotoMascota, Mascota } from './snouty.models';
import { AuthService, AuthUser } from '../auth/services/auth.service'; // ✅ ajusta el path si cambia

type SelectedFile = {
  file: File;
  preview: string;
};

type PerfilTutorLite = {
  id: number;
  usuario_id?: number;
  usuario?: { id?: number };
};

@Component({
  selector: 'app-snouty-fotos-mascota',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    TableModule,
    ButtonModule,
    InputTextModule,
    DialogModule,
    SelectModule
  ],
  template: `
    <!-- ✅ ADOPTANTE: NO ACCEDE -->
    <div class="card" *ngIf="isAdoptante; else contenido">
      <h5 class="m-0">Acceso denegado</h5>
      <p class="mt-2 mb-0">
        Esta sección es solo para tutores y administradores.
      </p>
    </div>

    <ng-template #contenido>
      <div class="card">
        <div class="flex justify-content-between align-items-center mb-3">
          <h5 class="m-0">Fotos de Mascotas</h5>

          <!-- ✅ SOLO TUTOR puede agregar -->
          <button
            *ngIf="canAdd"
            pButton
            type="button"
            label="Nueva foto"
            icon="pi pi-plus"
            (click)="openNew()"
          ></button>
        </div>

        <p-table
          [value]="fotos"
          [paginator]="true"
          [rows]="10"
          dataKey="id"
          [tableStyle]="{ 'min-width': '60rem' }"
        >
          <ng-template pTemplate="header">
            <tr>
              <th style="width:5rem">ID</th>
              <th>Mascota</th>
              <th>URL</th>
              <th>Fecha</th>
              <th style="width:8rem">Acciones</th>
            </tr>
          </ng-template>

          <ng-template pTemplate="body" let-row>
            <tr>
              <td>{{ row.id }}</td>
              <td>{{ nombreMascota(row.mascota_id) }}</td>
              <td style="word-break: break-all;">
                {{ row.imagen_url || row.s3_url || '-' }}
              </td>
              <td>{{ row.fecha }}</td>

              <td>
                <!-- ❌ EDITAR ELIMINADO PARA TODOS -->

                <!-- ✅ Solo ADMIN y TUTOR pueden eliminar -->
                <button
                  *ngIf="canDelete"
                  pButton
                  icon="pi pi-trash"
                  rounded
                  text
                  severity="danger"
                  type="button"
                  (click)="openDeleteConfirm(row)"
                ></button>
              </td>
            </tr>
          </ng-template>

          <ng-template pTemplate="emptymessage">
            <tr>
              <td colspan="5" class="text-center">No hay fotos registradas.</td>
            </tr>
          </ng-template>
        </p-table>
      </div>

      <!-- ✅ FORMULARIO SOLO PARA TUTOR -->
      <p-dialog
        [(visible)]="dialogVisible"
        [modal]="true"
        [closable]="false"
        [draggable]="false"
        [breakpoints]="{ '1200px': '45vw', '960px': '60vw', '640px': '90vw' }"
        [style]="{ width: '40vw', maxWidth: '480px' }"
        [baseZIndex]="10000"
        [dismissableMask]="false"
        header="Nueva foto (múltiples archivos)"
      >
        <div style="max-width: 420px; width:100%; margin:0 auto;">
          <form
            [formGroup]="form"
            class="p-fluid"
            style="display:flex; flex-direction:column; gap:1rem; width:100%;"
          >
            <!-- Mascota -->
            <div class="field">
              <label class="font-medium">Mascota *</label>
              <p-select
                [options]="mascotas"
                optionLabel="nombre"
                optionValue="id"
                formControlName="mascota_id"
                placeholder="Seleccione mascota"
                class="w-full"
              ></p-select>
              <small class="text-color-secondary">
                (Solo aparecen tus mascotas si eres tutor.)
              </small>
            </div>

            <!-- FOTOS -->
            <div class="field">
              <label class="font-medium">Fotos *</label>

              <div class="flex gap-2 align-items-center mb-2">
                <button
                  pButton
                  type="button"
                  label="Seleccionar fotos"
                  icon="pi pi-upload"
                  (click)="fileInput.click()"
                ></button>

                <button
                  *ngIf="selectedFiles.length > 0"
                  pButton
                  type="button"
                  label="Quitar todas"
                  icon="pi pi-times"
                  class="p-button-text p-button-sm"
                  (click)="clearSelectedFiles()"
                ></button>
              </div>

              <input
                #fileInput
                type="file"
                accept="image/*"
                multiple
                (change)="onFilesSelected($event)"
                style="display:none"
              />

              <!-- Miniaturas -->
              <div *ngIf="selectedFiles.length > 0" class="mt-2">
                <small class="text-color-secondary">
                  {{ selectedFiles.length }} imagen(es) seleccionada(s)
                </small>

                <div style="margin-top:0.5rem; display:flex; flex-wrap:wrap; gap:0.75rem;">
                  <div *ngFor="let sf of selectedFiles; let i = index" style="width:90px; text-align:center;">
                    <div style="border:1px solid #ddd; border-radius:6px; padding:4px; box-shadow:0 1px 3px rgba(0,0,0,0.1);">
                      <img
                        [src]="sf.preview"
                        [alt]="sf.file.name"
                        style="width:100%; height:70px; object-fit:cover; border-radius:4px;"
                      />
                    </div>

                    <div style="font-size:0.7rem; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-top:0.25rem;">
                      {{ sf.file.name }}
                    </div>

                    <button
                      pButton
                      type="button"
                      icon="pi pi-times"
                      class="p-button-text p-button-sm"
                      style="margin-top:0.15rem;"
                      (click)="removeFile(i)"
                    ></button>
                  </div>
                </div>
              </div>

              <small *ngIf="!selectedFiles.length && showFilesError" class="p-error">
                Debe seleccionar al menos una imagen.
              </small>
            </div>

            <!-- FECHA -->
            <div class="field">
              <label class="font-medium">Fecha *</label>
              <input pInputText type="date" formControlName="fecha" class="w-full" />
            </div>
          </form>
        </div>

        <div class="flex justify-content-end gap-2 mt-3" style="margin-top:1.5rem;">
          <button
            pButton
            label="Cancelar"
            icon="pi pi-times"
            (click)="closeDialog()"
            class="p-button-text"
            type="button"
          ></button>

          <button
            pButton
            label="Guardar"
            icon="pi pi-check"
            (click)="save()"
            [disabled]="form.invalid || selectedFiles.length === 0"
            type="button"
          ></button>
        </div>
      </p-dialog>

      <!-- CONFIRMACIÓN ELIMINAR -->
      <p-dialog
        [(visible)]="confirmVisible"
        [modal]="true"
        [closable]="false"
        [draggable]="false"
        [style]="{ width: '360px', maxWidth: '90vw' }"
        [baseZIndex]="11000"
        [dismissableMask]="false"
        header="Confirmar eliminación"
      >
        <div class="flex flex-column gap-3" style="text-align:center;">
          <i class="pi pi-exclamation-triangle" style="font-size:2rem;"></i>

          <ng-container *ngIf="fotoToDelete as f">
            <p class="m-0">
              ¿Seguro que desea eliminar la foto de<br />
              <strong>"{{ nombreMascota(f.mascota_id) }}"</strong>?
            </p>
          </ng-container>

          <small *ngIf="deleteError" class="p-error">
            {{ deleteError }}
          </small>
        </div>

        <div class="flex justify-content-end gap-2 mt-4">
          <button
            pButton
            label="Cancelar"
            icon="pi pi-times"
            class="p-button-text"
            type="button"
            (click)="cancelDelete()"
          ></button>
          <button
            pButton
            label="Eliminar"
            icon="pi pi-trash"
            severity="danger"
            type="button"
            (click)="confirmDelete()"
          ></button>
        </div>
      </p-dialog>
    </ng-template>
  `,
})
export class SnoutyFotosMascotaPage implements OnInit {
  fotos: FotoMascota[] = [];
  mascotas: Mascota[] = [];

  form: FormGroup;
  dialogVisible = false;

  confirmVisible = false;
  fotoToDelete: FotoMascota | null = null;
  deleteError = '';

  selectedFiles: SelectedFile[] = [];
  showFilesError = false;

  lastMascotaId: number | null = null;

  private baseFotos = 'http://127.0.0.1:8000/api/fotos-mascota/';
  private baseMascotas = 'http://127.0.0.1:8000/api/mascotas/';
  private baseUpload = 'http://127.0.0.1:8000/api/fotos-mascota/upload/';
  private basePerfilesTutor = 'http://127.0.0.1:8000/api/perfiles-tutor/';

  // ===== rol real desde AuthService =====
  user: AuthUser | null = null;

  get isAdmin(): boolean { return this.user?.rol === 'ADMIN'; }
  get isTutor(): boolean { return this.user?.rol === 'TUTOR'; }
  get isAdoptante(): boolean { return this.user?.rol === 'ADOPTANTE'; }

  get canAdd(): boolean { return this.isTutor; }
  get canDelete(): boolean { return this.isAdmin || this.isTutor; }

  // ===== para filtrar mascotas del tutor =====
  private perfilTutorId: number | null = null;

  constructor(private http: HttpClient, private fb: FormBuilder, private auth: AuthService) {
    this.form = this.fb.group({
      mascota_id: [null, Validators.required],
      fecha: [this.todayISO(), Validators.required],
    });
  }

  private todayISO(): string {
    return new Date().toISOString().slice(0, 10);
  }

  ngOnInit(): void {
    this.user = this.auth.getCurrentUser();

    // si no hay usuario, no deberías estar aquí
    if (!this.user) return;

    // adoptante bloqueado total
    if (this.isAdoptante) return;

    // admin carga normal
    if (this.isAdmin) {
      this.loadMascotasAdmin();
      return;
    }

    // tutor: primero resolver perfilTutorId y luego cargar mascotas+fotos filtradas
    if (this.isTutor) {
      this.resolvePerfilTutorId(this.user.id).subscribe({
        next: (id) => {
          this.perfilTutorId = id;
          this.loadMascotasTutor();
        },
        error: () => {
          // si no podemos resolver, dejamos vacío para evitar mostrar cosas que no corresponden
          this.perfilTutorId = null;
          this.mascotas = [];
          this.fotos = [];
        }
      });
    }
  }

  // ====== Resolver perfil tutor por usuario_id ======
  private resolvePerfilTutorId(usuarioId: number) {
    return this.http.get<any>(this.basePerfilesTutor).pipe(
      map((resp) => {
        const list: PerfilTutorLite[] = Array.isArray(resp) ? resp : (resp?.results ?? []);
        const found = list.find(p =>
          Number(p.usuario_id || p.usuario?.id || 0) === Number(usuarioId)
        );
        return found?.id ?? null;
      }),
      catchError(() => of(null))
    );
  }

  // ====== CARGAS ======

  // ADMIN: trae todas las mascotas (para el nombreMascota) y todas las fotos
  private loadMascotasAdmin(): void {
    forkJoin({
      mascotas: this.http.get<any>(this.baseMascotas).pipe(catchError(() => of([]))),
      fotos: this.http.get<any>(this.baseFotos).pipe(catchError(() => of([]))),
    }).subscribe(({ mascotas, fotos }) => {
      const m: Mascota[] = Array.isArray(mascotas) ? mascotas : (mascotas?.results ?? []);
      const f: FotoMascota[] = Array.isArray(fotos) ? fotos : (fotos?.results ?? []);
      this.mascotas = m;
      this.fotos = f;
    });
  }

  // TUTOR: trae mascotas y filtra por perfil_tutor_id, luego filtra fotos por esas mascotas
  private loadMascotasTutor(): void {
    if (!this.perfilTutorId) {
      this.mascotas = [];
      this.fotos = [];
      return;
    }

    this.http.get<any>(this.baseMascotas).subscribe({
      next: (data) => {
        const all: Mascota[] = Array.isArray(data) ? data : (data?.results ?? []);
        this.mascotas = all.filter(m => (m as any).perfil_tutor_id === this.perfilTutorId);
        this.loadFotosTutor();
      },
      error: () => {
        this.mascotas = [];
        this.fotos = [];
      }
    });
  }

  private loadFotosTutor(): void {
    this.http.get<any>(this.baseFotos).subscribe({
      next: (resp) => {
        const data: FotoMascota[] = Array.isArray(resp) ? resp : (resp?.results ?? []);
        const ids = new Set(this.mascotas.map(m => m.id));
        this.fotos = data.filter(f => ids.has(f.mascota_id));
      },
      error: () => { this.fotos = []; }
    });
  }

  nombreMascota(id: number): string {
    const m = this.mascotas.find((x) => x.id === id);
    return m ? m.nombre : `Mascota #${id}`;
  }

  // ====== NUEVO (SOLO TUTOR) ======
  openNew(): void {
    if (!this.canAdd) return;

    this.clearSelectedFiles();

    const defaultMascotaId =
      this.lastMascotaId ??
      (this.mascotas.length === 1 ? this.mascotas[0].id ?? null : null);

    this.form.reset({
      mascota_id: defaultMascotaId,
      fecha: this.todayISO(),
    });

    this.dialogVisible = true;
  }

  closeDialog(): void {
    this.dialogVisible = false;
    this.clearSelectedFiles();
  }

  clearSelectedFiles(): void {
    this.selectedFiles.forEach((sf) => {
      if (sf.preview) URL.revokeObjectURL(sf.preview);
    });
    this.selectedFiles = [];
    this.showFilesError = false;
  }

  onFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = input.files;

    if (files && files.length > 0) {
      const mapped: SelectedFile[] = Array.from(files).map((file: File) => ({
        file,
        preview: URL.createObjectURL(file),
      }));

      this.selectedFiles = [...this.selectedFiles, ...mapped];
      this.showFilesError = false;
    }

    input.value = '';
  }

  removeFile(index: number): void {
    const sf = this.selectedFiles[index];
    if (sf) {
      URL.revokeObjectURL(sf.preview);
      this.selectedFiles.splice(index, 1);
    }
  }

  // ✅ SOLO CREA (upload). NO EDITAR.
  save(): void {
    if (!this.canAdd) return;
    if (this.form.invalid) return;

    const mascotaId = this.form.value['mascota_id'] as number | null;
    const fecha = this.form.value['fecha'] as string;

    if (mascotaId) this.lastMascotaId = mascotaId;

    if (!this.selectedFiles.length) {
      this.showFilesError = true;
      return;
    }

    if (!mascotaId) {
      this.showFilesError = true;
      return;
    }

    const formData = new FormData();
    formData.append('mascota_id', String(mascotaId));
    formData.append('fecha', fecha);

    this.selectedFiles.forEach((sf) => {
      formData.append('files', sf.file, sf.file.name);
    });

    this.http.post<string[]>(this.baseUpload, formData).subscribe({
      next: () => {
        this.dialogVisible = false;
        this.clearSelectedFiles();
        // recargar fotos
        if (this.isTutor) this.loadFotosTutor();
      },
      error: (err) => console.error('Error subiendo archivos', err),
    });
  }

  // ====== ELIMINAR (ADMIN y TUTOR) ======
  openDeleteConfirm(row: FotoMascota): void {
    if (!this.canDelete) return;
    if (!row.id) return;
    this.fotoToDelete = row;
    this.deleteError = '';
    this.confirmVisible = true;
  }

  cancelDelete(): void {
    this.confirmVisible = false;
    this.fotoToDelete = null;
    this.deleteError = '';
  }

  confirmDelete(): void {
    if (!this.canDelete) return;
    if (!this.fotoToDelete?.id) return;

    this.http.delete(`${this.baseFotos}${this.fotoToDelete.id}/`).subscribe({
      next: () => {
        this.confirmVisible = false;
        this.fotoToDelete = null;
        this.deleteError = '';
        // recargar
        if (this.isAdmin) this.loadMascotasAdmin();
        else if (this.isTutor) this.loadFotosTutor();
      },
      error: (err) => {
        console.error('Error eliminando foto', err);
        this.deleteError = 'Ocurrió un error al eliminar la foto.';
      },
    });
  }
}
