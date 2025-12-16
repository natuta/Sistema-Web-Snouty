// src/app/pages/snouty/mascotas.ts

import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';

// PrimeNG
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { DialogModule } from 'primeng/dialog';
import { SelectModule } from 'primeng/select';

import {
  Mascota,
  Especie,
  Raza,
  PerfilTutor,
  Ubicacion,
  EdadUnidad,
  SexoMascota,
  EstadoMascota,
  Usuario,
} from './snouty.models';

import { AuthService, AuthUser, UserRole } from '../auth/services/auth.service';

/** Cómo viene cada usuario desde /api/usuarios/ (PerfilUsuarioSerializer) */
type PerfilUsuarioApi = {
  user: {
    id: number;
    username: string;
    email: string;
  };
  nombres: string;
  apellidos: string;
  telefono?: string | null;
  foto_perfil_s3?: string | null;
  estado: boolean;
  created_at: string;
  updated_at: string;
};

interface TutorOption {
  label: string;
  value: number;
}

@Component({
  selector: 'app-snouty-mascotas',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    TableModule,
    ButtonModule,
    InputTextModule,
    DialogModule,
    SelectModule,
  ],
  styles: [
    `
    .snouty-form-2col {
      display: flex;
      flex-direction: row;
      gap: 2rem;
      align-items: flex-start;
      width: 100%;
    }

    .snouty-col {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 0.9rem;
    }

    .snouty-field label {
      display: block;
      margin-bottom: 0.25rem;
    }

    @media (max-width: 768px) {
      .snouty-form-2col {
        flex-direction: column;
      }
    }
    `,
  ],
  template: `
  <div class="card">
    <div class="flex justify-content-between align-items-center mb-3">
      <h5 class="m-0">Gestión de Mascotas</h5>

      <!-- SOLO TUTOR puede crear -->
      <button
        *ngIf="isTutorUser"
        pButton
        type="button"
        label="Nueva mascota"
        icon="pi pi-plus"
        (click)="openNew()"
      ></button>
    </div>

    <p-table
      [value]="mascotas"
      [paginator]="true"
      [rows]="10"
      dataKey="id"
      [tableStyle]="{ 'min-width': '70rem' }"
    >
      <ng-template pTemplate="header">
        <tr>
          <th style="width:5rem">ID</th>
          <th>Nombre</th>
          <th>Especie</th>
          <th>Raza</th>
          <th>Edad</th>
          <th>Estado</th>
          <th>Tutor</th>
          <th style="width:8rem">Acciones</th>
        </tr>
      </ng-template>
      <ng-template pTemplate="body" let-row>
        <tr>
          <td>{{ row.id }}</td>
          <td>{{ row.nombre }}</td>
          <td>{{ nombreEspecie(row.especie_id) }}</td>
          <td>{{ nombreRaza(row.raza_id) }}</td>
          <td>{{ edadLabel(row) }}</td>
          <td>{{ row.estado }}</td>
          <td>{{ nombreTutor(row.perfil_tutor_id) }}</td>
          <td class="flex gap-1">
            <!-- TUTOR solo puede editar SUS mascotas -->
            <button
              *ngIf="isTutorUser && row.perfil_tutor_id === currentUser?.id"
              pButton
              icon="pi pi-pencil"
              rounded
              text
              severity="secondary"
              (click)="edit(row)"
            ></button>

            <!-- Eliminar:
                 - TUTOR: solo sus mascotas
                 - ADMIN: cualquier mascota -->
            <button
              *ngIf="canDelete(row)"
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
    </p-table>
  </div>

  <!-- FORMULARIO (solo TUTOR) -->
  <p-dialog
    [(visible)]="dialogVisible"
    [modal]="true"
    [closable]="false"
    [draggable]="false"
    [breakpoints]="{ '1200px': '55vw', '960px': '70vw', '640px': '95vw' }"
    [style]="{ width: '60vw', maxWidth: '900px' }"
    [baseZIndex]="10000"
    [dismissableMask]="false"
    [header]="editingId ? 'Editar mascota' : 'Nueva mascota'"
  >
    <div style="max-width: 820px; margin: 0 auto;">
      <form [formGroup]="form" class="snouty-form-2col">
        <!-- COLUMNA IZQUIERDA -->
        <div class="snouty-col">
          <!-- Nombre -->
          <div class="snouty-field">
            <label class="font-medium">Nombre *</label>
            <input
              pInputText
              formControlName="nombre"
              placeholder="Firulais"
              class="w-full"
            />
            <small
              class="p-error"
              *ngIf="form.controls['nombre'].invalid && form.controls['nombre'].touched"
            >
              El nombre es obligatorio.
            </small>
          </div>

          <!-- Sexo -->
          <div class="snouty-field">
            <label class="font-medium">Sexo *</label>
            <p-select
              [options]="sexoOptions"
              optionLabel="label"
              optionValue="value"
              formControlName="sexo"
              placeholder="Seleccione"
              class="w-full"
            ></p-select>
          </div>

          <!-- Estado -->
          <div class="snouty-field">
            <label class="font-medium">Estado *</label>
            <p-select
              [options]="estadoOptions"
              optionLabel="label"
              optionValue="value"
              formControlName="estado"
              class="w-full"
            ></p-select>
          </div>

          <!-- Edad -->
          <div class="snouty-field">
            <label class="font-medium">Edad</label>
            <div class="flex gap-2 w-full">
              <input
                pInputText
                type="number"
                min="0"
                formControlName="edad_valor"
                class="w-full"
              />
              <p-select
                [options]="edadUnidadOptions"
                optionLabel="label"
                optionValue="value"
                formControlName="edad_unidad"
                class="w-full"
              ></p-select>
            </div>
          </div>

          <!-- Fecha registro -->
          <div class="snouty-field">
            <label class="font-medium">Fecha de registro *</label>
            <input
              pInputText
              type="date"
              formControlName="fecha_registro"
              class="w-full"
            />
          </div>

          <!-- Especie (SELECT con filtro: solo nombre) -->
          <div class="snouty-field">
            <label class="font-medium">Especie *</label>
            <p-select
              formControlName="especie_id"
              [options]="especies"
              optionLabel="nombre"
              optionValue="id"
              [filter]="true"
              [showClear]="true"
              placeholder="Escriba o seleccione especie"
              class="w-full"
            ></p-select>
          </div>
        </div>

        <!-- COLUMNA DERECHA -->
        <div class="snouty-col">
          <!-- Raza (SELECT con filtro: solo nombre) -->
          <div class="snouty-field">
            <label class="font-medium">Raza</label>
            <p-select
              formControlName="raza_id"
              [options]="razasFiltradasPorEspecie"
              optionLabel="nombre"
              optionValue="id"
              [filter]="true"
              [showClear]="true"
              placeholder="(Opcional) Escriba o seleccione raza"
              class="w-full"
            ></p-select>
          </div>

          <!-- Tutor (correo del tutor logueado, no editable) -->
          <div class="snouty-field">
            <label class="font-medium">Tutor *</label>
            <input
              pInputText
              [value]="currentUser?.email || ''"
              class="w-full"
              readonly
            />
          </div>

          <!-- Ubicación (SELECT con filtro: solo dirección) -->
          <div class="snouty-field">
            <label class="font-medium">Ubicación</label>
            <p-select
              formControlName="ubicacion_id"
              [options]="ubicaciones"
              optionLabel="direccion"
              optionValue="id"
              [filter]="true"
              [showClear]="true"
              placeholder="(Opcional) Escriba o seleccione ubicación"
              class="w-full"
            ></p-select>
          </div>

          <!-- Color -->
          <div class="snouty-field">
            <label class="font-medium">Color</label>
            <input
              pInputText
              formControlName="color"
              class="w-full"
            />
          </div>

          <!-- Tamaño -->
          <div class="snouty-field">
            <label class="font-medium">Tamaño (cm)</label>
            <input
              pInputText
              type="number"
              min="0"
              step="0.1"
              formControlName="tamano_cm"
              class="w-full"
            />
          </div>

          <!-- Descripción -->
          <div class="snouty-field">
            <label class="font-medium">Descripción</label>
            <textarea
              pInputText
              formControlName="descripcion"
              rows="3"
              style="width:100%; resize:vertical;"
            ></textarea>
          </div>
        </div>
      </form>
    </div>

    <div class="flex justify-content-end gap-2 mt-3">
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
        [disabled]="form.invalid"
        type="button"
      ></button>
    </div>
  </p-dialog>

  <!-- CONFIRM DELETE -->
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
      <p class="m-0">
        ¿Seguro que desea eliminar la mascota<br>
        <strong>"{{ mascotaToDelete?.nombre }}"</strong>?
      </p>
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
  `,
})
export class SnoutyMascotasPage implements OnInit {
  mascotas: Mascota[] = [];
  especies: Especie[] = [];
  razas: Raza[] = [];
  razasFiltradasPorEspecie: Raza[] = [];
  tutores: PerfilTutor[] = [];
  ubicaciones: Ubicacion[] = [];

  usuarios: Usuario[] = [];
  tutorOptions: TutorOption[] = [];

  form: FormGroup;
  dialogVisible = false;
  editingId: number | null = null;

  confirmVisible = false;
  mascotaToDelete: Mascota | null = null;
  deleteError = '';

  private baseMascotas = 'http://127.0.0.1:8000/api/mascotas/';
  private baseEspecies = 'http://127.0.0.1:8000/api/especies/';
  private baseRazas = 'http://127.0.0.1:8000/api/razas/';
  private baseTutores = 'http://127.0.0.1:8000/api/perfiles-tutor/';
  private baseUbicaciones = 'http://127.0.0.1:8000/api/ubicaciones/';
  private baseUsuarios = 'http://127.0.0.1:8000/api/usuarios/';

  sexoOptions = [
    { label: 'Macho', value: 'M' as SexoMascota },
    { label: 'Hembra', value: 'F' as SexoMascota },
  ];

  estadoOptions = [
    { label: 'Disponible', value: 'DISPONIBLE' as EstadoMascota },
    { label: 'Reservado', value: 'RESERVADO' as EstadoMascota },
    { label: 'Inactivo', value: 'INACTIVO' as EstadoMascota },
  ];

  edadUnidadOptions = [
    { label: 'Meses', value: 'MESES' as EdadUnidad },
    { label: 'Años', value: 'ANIOS' as EdadUnidad },
  ];

  currentUser: AuthUser | null = null;
  rolUsuario: UserRole = null;

  get isTutorUser(): boolean {
    return this.rolUsuario === 'TUTOR';
  }

  get isAdminUser(): boolean {
    return this.rolUsuario === 'ADMIN';
  }

  constructor(
    private http: HttpClient,
    private fb: FormBuilder,
    private authService: AuthService,
  ) {
    this.form = this.fb.group({
      nombre: ['', [Validators.required, Validators.maxLength(100)]],
      sexo: ['M', Validators.required],
      edad_valor: [null, [Validators.min(0)]],
      edad_unidad: ['MESES'],
      estado: ['DISPONIBLE', Validators.required],
      fecha_registro: [this.getTodayLocalISO(), Validators.required],
      color: [''],
      tamano_cm: [null, [Validators.min(0)]],
      descripcion: [''],

      // IDs reales que van al backend
      especie_id: [null, Validators.required],
      raza_id: [null],
      ubicacion_id: [null],

      perfil_tutor_id: [null, Validators.required],
    });

    // Cuando cambia especie, filtramos razas
    this.form.get('especie_id')?.valueChanges.subscribe((id) => {
      this.filtrarRazasPorEspecie(id);
      // Si la raza seleccionada no pertenece a la especie, limpiamos raza
      const razaId = this.form.get('raza_id')?.value;
      if (razaId) {
        const r = this.razas.find((x) => x.id === razaId);
        if (!r || r.especie_id !== id) {
          this.form.patchValue({ raza_id: null }, { emitEvent: false });
        }
      }
    });
  }

  // ===========================
  //   CICLO DE VIDA
  // ===========================
  ngOnInit(): void {
    this.currentUser = this.authService.getCurrentUser();
    this.rolUsuario = this.currentUser?.rol || null;

    if (this.isTutorUser && this.currentUser) {
      this.form.patchValue({
        perfil_tutor_id: this.currentUser.id,
      });
    }

    this.loadEspecies();
    this.loadRazas();
    this.loadUsuarios();
    this.loadTutores();
    this.loadUbicaciones();
    this.loadMascotas();
  }

  // ===========================
  //   CARGA DE DATOS
  // ===========================
  loadMascotas(): void {
    this.http.get<Mascota[]>(this.baseMascotas).subscribe({
      next: (data) => {
        if (this.isTutorUser && this.currentUser) {
          // TUTOR ve solo sus mascotas
          this.mascotas = data.filter(
            (m) => m.perfil_tutor_id === this.currentUser!.id,
          );
        } else {
          // ADMIN ve todas
          this.mascotas = data;
        }
      },
      error: (err) => console.error('Error cargando mascotas', err),
    });
  }

  loadEspecies(): void {
    this.http.get<Especie[]>(this.baseEspecies).subscribe({
      next: (data) => {
        this.especies = data;
      },
      error: (err) => console.error('Error cargando especies', err),
    });
  }

  loadRazas(): void {
    this.http.get<Raza[]>(this.baseRazas).subscribe({
      next: (data) => {
        this.razas = data;
        this.razasFiltradasPorEspecie = [...data];
      },
      error: (err) => console.error('Error cargando razas', err),
    });
  }

  filtrarRazasPorEspecie(especieId: number | null): void {
    if (!especieId) {
      this.razasFiltradasPorEspecie = [...this.razas];
    } else {
      this.razasFiltradasPorEspecie = this.razas.filter(
        (r) => r.especie_id === especieId,
      );
    }
  }

  loadUsuarios(): void {
    this.http.get<PerfilUsuarioApi[]>(this.baseUsuarios).subscribe({
      next: (data) => {
        this.usuarios = data.map((item) => ({
          id: item.user.id,
          username: item.user.username,
          email: item.user.email,
          nombres: item.nombres,
          apellidos: item.apellidos,
          telefono: item.telefono ?? undefined,
          foto_perfil_s3: item.foto_perfil_s3 ?? undefined,
          estado: item.estado,
        }));
        this.buildTutorOptions();
      },
      error: (err) => console.error('Error cargando usuarios', err),
    });
  }

  loadTutores(): void {
    this.http.get<PerfilTutor[]>(this.baseTutores).subscribe({
      next: (data) => {
        this.tutores = data;
        this.buildTutorOptions();
      },
      error: (err) => console.error('Error cargando tutores', err),
    });
  }

  loadUbicaciones(): void {
    this.http.get<Ubicacion[]>(this.baseUbicaciones).subscribe({
      next: (data) => {
        this.ubicaciones = data;
      },
      error: (err) => console.error('Error cargando ubicaciones', err),
    });
  }

  buildTutorOptions(): void {
    if (!this.tutores.length) {
      this.tutorOptions = [];
      return;
    }

    this.tutorOptions = this.tutores.map((t) => {
      const user = t.user;
      const usuario = this.usuarios.find((u) => u.id === user.id);

      const nombreCompleto = usuario
        ? `${usuario.nombres} ${usuario.apellidos}`
        : user.username;

      return {
        label: `${nombreCompleto} (${user.email})`,
        value: user.id,
      };
    });
  }

  // ===========================
  //   HELPERS PARA MOSTRAR NOMBRES
  // ===========================
  nombreEspecie(id: number | null | undefined): string {
    if (!id) return '';
    const e = this.especies.find((x) => x.id === id);
    return e ? e.nombre : '';
  }

  nombreRaza(id: number | null | undefined): string {
    if (!id) return '';
    const r = this.razas.find((x) => x.id === id);
    return r ? r.nombre : '';
  }

  nombreTutor(id: number | null | undefined): string {
    if (!id) return '';
    const usuario = this.usuarios.find((u) => u.id === id);
    if (usuario) {
      return `${usuario.nombres} ${usuario.apellidos}`;
    }
    return '';
  }

  edadLabel(m: Mascota): string {
    if (m.edad_meses == null) return '-';
    if (m.edad_meses >= 12) {
      const anios = Math.round(m.edad_meses / 12);
      return `${anios} año(s)`;
    }
    return `${m.edad_meses} mes(es)`;
  }

  private getTodayLocalISO(): string {
    const now = new Date();
    const tzOffsetMs = now.getTimezoneOffset() * 60000;
    const local = new Date(now.getTime() - tzOffsetMs);
    return local.toISOString().slice(0, 10);
  }

  // ===========================
  //   UI & ACCIONES
  // ===========================
  openNew(): void {
    if (!this.isTutorUser || !this.currentUser) return;

    this.editingId = null;

    this.form.reset({
      nombre: '',
      sexo: 'M',
      edad_valor: null,
      edad_unidad: 'MESES',
      estado: 'DISPONIBLE',
      fecha_registro: this.getTodayLocalISO(),
      color: '',
      tamano_cm: null,
      descripcion: '',
      especie_id: null,
      raza_id: null,
      ubicacion_id: null,
      perfil_tutor_id: this.currentUser.id,
    });

    this.form.get('nombre')?.enable();
    this.form.get('fecha_registro')?.enable();

    this.dialogVisible = true;
  }

  edit(row: Mascota): void {
    if (!this.isTutorUser || !this.currentUser) return;
    if (row.perfil_tutor_id !== this.currentUser.id) return;

    this.editingId = row.id ?? null;

    let edad_valor: number | null = null;
    let edad_unidad: EdadUnidad = 'MESES';
    if (row.edad_meses != null) {
      if (row.edad_meses >= 12) {
        edad_unidad = 'ANIOS';
        edad_valor = Math.round(row.edad_meses / 12);
      } else {
        edad_unidad = 'MESES';
        edad_valor = row.edad_meses;
      }
    }

    this.form.patchValue({
      nombre: row.nombre,
      sexo: row.sexo,
      edad_valor,
      edad_unidad,
      estado: row.estado,
      fecha_registro: row.fecha_registro,
      color: row.color || '',
      tamano_cm: row.tamano_cm ?? null,
      descripcion: row.descripcion || '',
      especie_id: row.especie_id ?? null,
      raza_id: row.raza_id ?? null,
      ubicacion_id: row.ubicacion_id ?? null,
      perfil_tutor_id: row.perfil_tutor_id,
    });

    this.filtrarRazasPorEspecie(this.form.get('especie_id')?.value);

    // Bloquear nombre y fecha en edición
    this.form.get('nombre')?.disable();
    this.form.get('fecha_registro')?.disable();

    this.dialogVisible = true;
  }

  closeDialog(): void {
    this.dialogVisible = false;
  }

  canDelete(row: Mascota): boolean {
    if (this.isAdminUser) return true;
    if (this.isTutorUser && this.currentUser) {
      return row.perfil_tutor_id === this.currentUser.id;
    }
    return false;
  }

  save(): void {
    if (this.form.invalid || !this.currentUser || !this.isTutorUser) return;

    const raw = this.form.getRawValue();

    const edad_valor = raw['edad_valor'];
    const edad_unidad = raw['edad_unidad'] as EdadUnidad | null;

    const payload: any = {
      sexo: raw['sexo'],
      estado: raw['estado'],
      color: raw['color'] || null,
      tamano_cm:
        raw['tamano_cm'] != null ? Number(raw['tamano_cm']) : null,
      descripcion: raw['descripcion'] || null,
      especie_id: raw['especie_id'],
      raza_id: raw['raza_id'],
      ubicacion_id: raw['ubicacion_id'],
      perfil_tutor_id: this.currentUser.id,
    };

    // En creación sí mandamos nombre y fecha; en edición no (para no cambiarlos)
    if (!this.editingId) {
      payload.nombre = raw['nombre'];
      payload.fecha_registro = raw['fecha_registro'];
    }

    if (edad_valor != null && edad_unidad) {
      payload.edad_valor = Number(edad_valor);
      payload.edad_unidad = edad_unidad;
    } else {
      payload.edad_valor = null;
      payload.edad_unidad = null;
    }

    console.log('🐾 Payload mascotas:', payload);

    if (this.editingId) {
      this.http
        .put<Mascota>(`${this.baseMascotas}${this.editingId}/`, payload)
        .subscribe({
          next: () => {
            this.dialogVisible = false;
            this.loadMascotas();
          },
          error: (err) =>
            console.error('Error actualizando mascota', err.error || err),
        });
    } else {
      this.http.post<Mascota>(this.baseMascotas, payload).subscribe({
        next: () => {
          this.dialogVisible = false;
          this.loadMascotas();
        },
        error: (err) =>
          console.error('Error creando mascota', err.error || err),
      });
    }
  }

  openDeleteConfirm(row: Mascota): void {
    if (!this.canDelete(row) || !row.id) return;
    this.mascotaToDelete = row;
    this.deleteError = '';
    this.confirmVisible = true;
  }

  cancelDelete(): void {
    this.confirmVisible = false;
    this.mascotaToDelete = null;
    this.deleteError = '';
  }

  confirmDelete(): void {
    if (!this.mascotaToDelete?.id) return;

    this.http
      .delete(`${this.baseMascotas}${this.mascotaToDelete.id}/`)
      .subscribe({
        next: () => {
          this.confirmVisible = false;
          this.mascotaToDelete = null;
          this.deleteError = '';
          this.loadMascotas();
        },
        error: (err) => {
          console.error('Error eliminando mascota', err);
          this.deleteError =
            'Ocurrió un error al eliminar la mascota.';
        },
      });
  }
}
