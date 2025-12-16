// src/app/pages/snouty/solicitudes.ts
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';

import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { DialogModule } from 'primeng/dialog';
import { SelectModule } from 'primeng/select';
import { AutoCompleteModule } from 'primeng/autocomplete';

import { Mascota, SolicitudAdopcion } from './snouty.models';

type Rol = 'ADOPTANTE' | 'TUTOR' | 'ADMIN';

interface SnoutyUserLocal {
  id: number;
  email: string;
  rol?: Rol;
  nombres?: string;
  apellidos?: string;
}

@Component({
  selector: 'app-snouty-solicitudes-adopcion',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    TableModule,
    ButtonModule,
    InputTextModule,
    DialogModule,
    SelectModule,
    AutoCompleteModule,
  ],
  styles: [
    `
      .page-container {
        max-width: 1000px;
        margin: 0 auto;
        padding-bottom: 2rem;
      }
      .dialog-content {
        display: flex;
        justify-content: center;
      }
      .form-wrapper {
        width: 100%;
        max-width: 600px;
      }
      .form-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 1.2rem;
      }
      @media (max-width: 768px) {
        .form-grid {
          grid-template-columns: 1fr;
        }
      }
      label {
        font-weight: 600;
        margin-bottom: 4px;
        display: inline-block;
      }
      .text-center {
        text-align: center;
      }
    `,
  ],
  template: `
    <div class="page-container">
      <div class="flex justify-content-between align-items-center mb-3">
        <h2 class="m-0">
          {{
            rolUsuario === 'ADMIN'
              ? 'Solicitudes (Administrador)'
              : rolUsuario === 'TUTOR'
                ? 'Solicitudes de mis mascotas'
                : 'Mis Solicitudes de Adopción'
          }}
        </h2>

        <!-- SOLO ADOPTANTE puede CREAR -->
        <button
          *ngIf="canCreate"
          pButton
          label="Nueva solicitud"
          icon="pi pi-plus"
          (click)="openNew()"
        ></button>
      </div>

      <!-- ================= LISTADO ================= -->
      <p-table
        [value]="solicitudes"
        [paginator]="true"
        [rows]="10"
        dataKey="id"
        class="shadow-2"
      >
        <ng-template pTemplate="header">
          <tr class="text-center">
            <th>ID</th>
            <th>Mascota</th>
            <th>Correo adoptante</th>
            <th>Correo tutor</th>
            <th>Estado</th>
            <th>Motivación</th>
            <th>Acciones</th>
          </tr>
        </ng-template>

        <ng-template pTemplate="body" let-row>
          <tr class="text-center">
            <td>{{ row.id }}</td>
            <td>{{ nombreMascota(row.mascota_id) }}</td>

            <!-- correo adoptante (debe venir del backend para admin/tutor) -->
            <td>{{ getCorreoAdoptante(row) }}</td>

            <!-- correo tutor/dueño de la mascota (debe venir del backend) -->
            <td>{{ getCorreoTutor(row) }}</td>

            <td>{{ row.estado }}</td>

            <td>
              {{
                row.motivacion
                  ? (row.motivacion | slice : 0 : 40) +
                    (row.motivacion.length > 40 ? '…' : '')
                  : '-'
              }}
            </td>

            <td>
              <!-- EDITAR:
                   - ADOPTANTE: SOLO motivacion (si es suya)
                   - TUTOR: SOLO estado (si le llegó en lista)
                   - ADMIN: NO
              -->
              <button
                *ngIf="canEditRow(row)"
                pButton
                icon="pi pi-pencil"
                rounded
                text
                severity="secondary"
                (click)="edit(row)"
              ></button>

              <!-- ELIMINAR:
                   - ADOPTANTE: solo suya
                   - ADMIN: NO
                   - TUTOR: NO
              -->
              <button
                *ngIf="canDeleteRow(row)"
                pButton
                icon="pi pi-trash"
                rounded
                text
                severity="danger"
                (click)="openDeleteConfirm(row)"
              ></button>
            </td>
          </tr>
        </ng-template>

        <ng-template pTemplate="emptymessage">
          <tr>
            <td colspan="7" class="text-center">
              No se encontraron solicitudes de adopción.
            </td>
          </tr>
        </ng-template>
      </p-table>
    </div>

    <!-- ================= FORMULARIO ================= -->
    <p-dialog
      [(visible)]="dialogVisible"
      [modal]="true"
      [closable]="false"
      [style]="{ width: '45vw' }"
      [breakpoints]="{ '960px': '95vw' }"
      [header]="dialogTitle"
    >
      <div class="dialog-content">
        <div class="form-wrapper">
          <form [formGroup]="form" class="form-grid p-fluid">
            <!-- MASCOTA (AUTOCOMPLETE) -->
            <div>
              <label>Mascota *</label>
              <p-autoComplete
                [(ngModel)]="mascotaBuscada"
                [ngModelOptions]="{ standalone: true }"
                [suggestions]="mascotasSugerencias"
                (completeMethod)="filtrarMascotas($event)"
                optionLabel="nombre"
                [dropdown]="true"
                [minLength]="1"
                placeholder="Buscar mascota"
                class="w-full"
                (onSelect)="onSelectMascota($event)"
                [disabled]="mascotaDisabled"
              ></p-autoComplete>
            </div>

            <!-- CORREO adoptante (solo display, nunca editable) -->
            <div>
              <label>Correo adoptante *</label>
              <input pInputText class="w-full" [value]="correoDisplay" disabled />
              <input type="hidden" formControlName="perfil_adoptante_id" />
            </div>

            <!-- ESTADO -->
            <div>
              <label>Estado *</label>
              <p-select
                [options]="estadoOptions"
                optionLabel="label"
                optionValue="value"
                formControlName="estado"
                class="w-full"
                [disabled]="estadoDisabled"
              ></p-select>
            </div>

            <!-- MOTIVACIÓN -->
            <div>
              <label>Motivación (opcional)</label>
              <textarea
                pInputText
                rows="3"
                formControlName="motivacion"
                class="w-full"
                [readonly]="motivacionDisabled"
                [disabled]="motivacionDisabled"
              ></textarea>
            </div>
          </form>
        </div>
      </div>

      <div class="flex justify-content-end gap-2 mt-3">
        <button
          pButton
          label="Cancelar"
          class="p-button-text"
          (click)="closeDialog()"
        ></button>
        <button
          pButton
          label="Guardar"
          icon="pi pi-check"
          [disabled]="form.invalid || !canSave"
          (click)="save()"
        ></button>
      </div>
    </p-dialog>

    <!-- ================= CONFIRMAR ELIMINACIÓN ================= -->
    <p-dialog
      [(visible)]="confirmVisible"
      [modal]="true"
      [closable]="false"
      header="Confirmar eliminación"
      [style]="{ width: '350px' }"
    >
      <div class="text-center">
        <i class="pi pi-exclamation-triangle" style="font-size: 2rem;"></i>
        <p>
          ¿Está seguro que desea eliminar la solicitud
          <br />
          <strong>#{{ solicitudToDelete?.id }}</strong>?
        </p>
      </div>

      <div class="flex justify-content-end gap-2 mt-3">
        <button
          pButton
          label="Cancelar"
          class="p-button-text"
          (click)="cancelDelete()"
        ></button>
        <button
          pButton
          label="Eliminar"
          severity="danger"
          (click)="confirmDelete()"
        ></button>
      </div>
    </p-dialog>
  `,
})
export class SnoutySolicitudesAdopcionPage implements OnInit {
  solicitudes: SolicitudAdopcion[] = [];
  mascotas: Mascota[] = [];

  mascotaBuscada: Mascota | null = null;
  mascotasSugerencias: Mascota[] = [];

  userId: number | null = null;
  correoUsuario = '';
  rolUsuario: Rol | null = null;

  editingPerfilAdoptanteId: number | null = null;
  correoDisplay = '';

  form: FormGroup;
  dialogVisible = false;
  editingId: number | null = null;

  confirmVisible = false;
  solicitudToDelete: SolicitudAdopcion | null = null;

  private baseSolicitudes = 'http://127.0.0.1:8000/api/solicitudes-adopcion/';
  private baseMascotas = 'http://127.0.0.1:8000/api/mascotas/';

  private estadoOptionsAdoptante = [{ label: 'Pendiente', value: 'PENDIENTE' }];
  private estadoOptionsTutor = [
    { label: 'Pendiente', value: 'PENDIENTE' },
    { label: 'Aprobada', value: 'APROBADA' },
    { label: 'Rechazada', value: 'RECHAZADA' },
  ];

  get estadoOptions() {
    return this.rolUsuario === 'TUTOR'
      ? this.estadoOptionsTutor
      : this.estadoOptionsAdoptante;
  }

  // ======= PERMISOS UI =======
  get canCreate(): boolean {
    return this.rolUsuario === 'ADOPTANTE';
  }

  get canSave(): boolean {
    if (!this.rolUsuario) return false;
    if (this.rolUsuario === 'ADMIN') return false;
    // adoptante puede crear/editar motivacion, tutor puede editar estado
    return this.rolUsuario === 'ADOPTANTE' || this.rolUsuario === 'TUTOR';
  }

  get dialogTitle(): string {
    if (this.rolUsuario === 'TUTOR') return 'Actualizar estado';
    if (this.editingId) return 'Editar motivación';
    return 'Nueva solicitud';
  }

  // ======= habilitaciones por rol =======
  get mascotaDisabled(): boolean {
    // ADOPTANTE: al crear puede elegir; al editar NO.
    // TUTOR: nunca cambia mascota.
    // ADMIN: no abre dialog.
    if (this.rolUsuario === 'ADOPTANTE') return !!this.editingId;
    return true;
  }

  get estadoDisabled(): boolean {
    // ADOPTANTE: nunca edita estado.
    // TUTOR: solo edita estado.
    if (this.rolUsuario === 'TUTOR') return false;
    return true;
  }

  get motivacionDisabled(): boolean {
    // ADOPTANTE: sí edita motivacion.
    // TUTOR: no.
    if (this.rolUsuario === 'ADOPTANTE') return false;
    return true;
  }

  constructor(private http: HttpClient, private fb: FormBuilder) {
    this.form = this.fb.group({
      mascota_id: [null, Validators.required],
      perfil_adoptante_id: [null, Validators.required],
      estado: ['PENDIENTE', Validators.required],
      motivacion: ['', Validators.maxLength(500)],
    });
  }

  ngOnInit(): void {
    this.cargarUsuarioDesdeLocalStorage();
    this.loadMascotas();
    this.loadSolicitudes();
  }

  private cargarUsuarioDesdeLocalStorage(): void {
    const raw = localStorage.getItem('snouty_user');
    if (!raw) return;

    try {
      const user = JSON.parse(raw) as SnoutyUserLocal;
      this.userId = user.id;
      this.correoUsuario = user.email;
      this.rolUsuario = (user.rol ?? null) as Rol | null;

      this.form.patchValue({
        perfil_adoptante_id: this.userId,
      });

      this.correoDisplay = this.correoUsuario;
    } catch (e) {
      console.error('Error parseando snouty_user', e);
    }
  }

  private loadMascotas(): void {
    this.http.get<Mascota[]>(this.baseMascotas).subscribe({
      next: (data) => (this.mascotas = data),
      error: (err) => console.error('Error cargando mascotas', err),
    });
  }

  private loadSolicitudes(): void {
    this.http.get<SolicitudAdopcion[]>(this.baseSolicitudes).subscribe({
      next: (data) => {
        // Backend DEBE filtrar por rol.
        this.solicitudes = data;
      },
      error: (err) => console.error('Error cargando solicitudes', err),
    });
  }

  // ================= EMAILS EN TABLA =================
  getCorreoAdoptante(row: SolicitudAdopcion): string {
    // ADOPTANTE ve su propio correo
    if (this.rolUsuario === 'ADOPTANTE') return this.correoUsuario || '-';

    const anyRow: any = row as any;
    return (
      anyRow?.adoptante_email ||
      anyRow?.perfil_adoptante_email ||
      anyRow?.adoptante?.email ||
      '-'
    );
  }

  getCorreoTutor(row: SolicitudAdopcion): string {
    const anyRow: any = row as any;
    // Lo ideal: serializer manda tutor_email
    return (
      anyRow?.tutor_email ||
      anyRow?.perfil_tutor_email ||
      anyRow?.tutor?.email ||
      '-'
    );
  }

  // ================= AUTOCOMPLETE MASCOTAS =================
  filtrarMascotas(event: any): void {
    const query = (event.query || '').toLowerCase().trim();
    this.mascotasSugerencias = this.mascotas.filter((m) =>
      (m.nombre || '').toLowerCase().includes(query),
    );
  }

  onSelectMascota(event: any): void {
    const mascota = event.value as Mascota;
    this.form.patchValue({
      mascota_id: mascota?.id ?? null,
    });
  }

  nombreMascota(id: number | null | undefined): string {
    if (id == null) return '-';
    const m = this.mascotas.find((x) => x.id === id);
    return m ? m.nombre : `Mascota #${id}`;
  }

  // ================= PERMISOS POR FILA =================
  private isOwnRow(row: SolicitudAdopcion): boolean {
    if (this.userId == null) return false;
    return row.perfil_adoptante_id === this.userId;
  }

  canEditRow(row: SolicitudAdopcion): boolean {
    if (!this.rolUsuario) return false;

    // ADMIN: nada
    if (this.rolUsuario === 'ADMIN') return false;

    // ADOPTANTE: solo su solicitud (editar motivacion)
    if (this.rolUsuario === 'ADOPTANTE') return this.isOwnRow(row);

    // TUTOR: backend ya le trae solo solicitudes de sus mascotas => puede editar estado
    if (this.rolUsuario === 'TUTOR') return true;

    return false;
  }

  canDeleteRow(row: SolicitudAdopcion): boolean {
    if (!this.rolUsuario) return false;

    // ADMIN: NO puede eliminar
    if (this.rolUsuario === 'ADMIN') return false;

    // TUTOR: NO puede eliminar
    if (this.rolUsuario === 'TUTOR') return false;

    // ADOPTANTE: solo suya
    return this.isOwnRow(row);
  }

  // ================= FORMULARIO =================
  openNew(): void {
    if (this.rolUsuario !== 'ADOPTANTE' || this.userId == null) return;

    this.editingId = null;
    this.editingPerfilAdoptanteId = this.userId;
    this.mascotaBuscada = null;

    this.form.reset({
      mascota_id: null,
      perfil_adoptante_id: this.userId,
      estado: 'PENDIENTE',
      motivacion: '',
    });

    this.form.get('estado')?.setValue('PENDIENTE');
    this.correoDisplay = this.correoUsuario;

    this.dialogVisible = true;
  }

  edit(row: SolicitudAdopcion): void {
    if (!this.canEditRow(row)) return;

    this.editingId = row.id ?? null;
    this.editingPerfilAdoptanteId = row.perfil_adoptante_id;

    const mascota = this.mascotas.find((x) => x.id === row.mascota_id);
    this.mascotaBuscada = mascota ?? null;

    // correo a mostrar: siempre adoptante (regla tuya)
    this.correoDisplay = this.getCorreoAdoptante(row);

    this.form.reset({
      mascota_id: row.mascota_id,
      perfil_adoptante_id: row.perfil_adoptante_id,
      estado: row.estado,
      motivacion: row.motivacion || '',
    });

    this.dialogVisible = true;
  }

  save(): void {
    if (this.form.invalid || this.userId == null || !this.rolUsuario) {
      this.form.markAllAsTouched();
      return;
    }

    // ADMIN nunca guarda
    if (this.rolUsuario === 'ADMIN') return;

    const isEditing = !!this.editingId;
    const raw = this.form.getRawValue();

    // ================= ADOPTANTE =================
    if (this.rolUsuario === 'ADOPTANTE') {
      // Crear
      if (!isEditing) {
        const payload: SolicitudAdopcion = {
          mascota_id: raw.mascota_id!,
          perfil_adoptante_id: this.userId, // ideal: backend lo ignora y toma request.user
          estado: 'PENDIENTE',
          motivacion: raw.motivacion?.trim() || null,
        };

        this.http.post(this.baseSolicitudes, payload).subscribe({
          next: () => {
            this.dialogVisible = false;
            this.loadSolicitudes();
          },
          error: (err) => console.error('Error creando solicitud', err),
        });
        return;
      }

      // Editar SOLO motivacion
      if (this.editingId != null) {
        const payload = {
          motivacion: raw.motivacion?.trim() || null,
        };

        this.http
          .patch(`${this.baseSolicitudes}${this.editingId}/`, payload)
          .subscribe({
            next: () => {
              this.dialogVisible = false;
              this.loadSolicitudes();
            },
            error: (err) => console.error('Error actualizando motivación', err),
          });
      }
      return;
    }

    // ================= TUTOR =================
    if (this.rolUsuario === 'TUTOR') {
      // Tutor SOLO edita ESTADO
      if (!isEditing || this.editingId == null) return;

      const payload = {
        estado: raw.estado,
      };

      this.http
        .patch(`${this.baseSolicitudes}${this.editingId}/`, payload)
        .subscribe({
          next: () => {
            this.dialogVisible = false;
            this.loadSolicitudes();
          },
          error: (err) => console.error('Error actualizando estado', err),
        });

      return;
    }
  }

  closeDialog(): void {
    this.dialogVisible = false;
  }

  // ================= ELIMINAR =================
  openDeleteConfirm(row: SolicitudAdopcion): void {
    if (!this.canDeleteRow(row)) return;
    this.solicitudToDelete = row;
    this.confirmVisible = true;
  }

  cancelDelete(): void {
    this.confirmVisible = false;
    this.solicitudToDelete = null;
  }

  confirmDelete(): void {
    if (!this.solicitudToDelete?.id) return;
    if (!this.rolUsuario) return;

    // Solo ADOPTANTE y solo suya
    if (this.rolUsuario !== 'ADOPTANTE') return;
    if (!this.isOwnRow(this.solicitudToDelete)) return;

    this.http
      .delete(`${this.baseSolicitudes}${this.solicitudToDelete.id}/`)
      .subscribe({
        next: () => {
          this.confirmVisible = false;
          this.solicitudToDelete = null;
          this.loadSolicitudes();
        },
        error: (err) => console.error('Error eliminando solicitud', err),
      });
  }
}
