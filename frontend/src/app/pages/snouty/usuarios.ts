import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { CheckboxModule } from 'primeng/checkbox';
import { DialogModule } from 'primeng/dialog';

import { Usuario } from './snouty.models';

// Forma real de /api/usuarios/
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

@Component({
  selector: 'app-snouty-usuarios',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    TableModule,
    ButtonModule,
    InputTextModule,
    CheckboxModule,
    DialogModule,
  ],
  template: `
    <div class="card">
      <div class="flex justify-content-between align-items-center mb-3">
        <h5 class="m-0">Gestión de Usuarios</h5>
        <button
          pButton
          type="button"
          label="Nuevo usuario"
          icon="pi pi-plus"
          (click)="openNew()"
        ></button>
      </div>

      <p-table
        [value]="usuarios"
        [paginator]="true"
        [rows]="10"
        dataKey="id"
        [tableStyle]="{ 'min-width': '70rem' }"
      >
        <ng-template pTemplate="header">
          <tr>
            <th style="width:5rem">ID</th>
            <th>Username</th>
            <th>Email</th>
            <th>Nombres</th>
            <th>Apellidos</th>
            <th>Teléfono</th>
            <th>Estado</th>
            <th style="width:8rem">Acciones</th>
          </tr>
        </ng-template>

        <ng-template pTemplate="body" let-row>
          <tr>
            <td>{{ row.id }}</td>
            <td>{{ row.username }}</td>
            <td>{{ row.email }}</td>
            <td>{{ row.nombres }}</td>
            <td>{{ row.apellidos }}</td>
            <td>{{ row.telefono || '-' }}</td>
            <td>
              <span
                class="badge"
                [ngClass]="row.estado ? 'bg-green-500' : 'bg-red-500'"
              >
                {{ row.estado ? 'Activo' : 'Inactivo' }}
              </span>
            </td>
            <td>
              <button
                pButton
                icon="pi pi-pencil"
                rounded
                text
                severity="secondary"
                (click)="edit(row)"
              ></button>
              <button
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

    <!-- D I Á L O G O  FORMULARIO (AGREGAR / EDITAR) -->
    <p-dialog
      [(visible)]="dialogVisible"
      [modal]="true"
      [closable]="false"
      [draggable]="false"
      [breakpoints]="{ '1200px': '45vw', '960px': '60vw', '640px': '90vw' }"
      [style]="{ width: '40vw', maxWidth: '500px' }"
      [baseZIndex]="10000"
      [dismissableMask]="false"
      [header]="editingId ? 'Editar usuario' : 'Nuevo usuario'"
    >
      <form
        [formGroup]="form"
        class="p-fluid"
        style="display:flex; flex-direction:column; gap:1rem;"
      >
        <!-- Email -->
        <div class="field" style="display:flex; flex-direction:column; gap:0.25rem;">
          <label class="font-medium">
            Email *
            <span *ngIf="editingId" class="text-sm text-500">
              (no editable desde aquí)
            </span>
          </label>
          <input
            pInputText
            formControlName="email"
            class="w-full"
            placeholder="correo@ejemplo.com"
            [readonly]="!!editingId"
          />
          <small
            class="p-error"
            *ngIf="
              form.controls['email'].invalid &&
              form.controls['email'].touched &&
              !editingId
            "
          >
            Ingrese un email válido.
          </small>
        </div>

        <!-- Password: solo creación -->
        <div
          class="field"
          style="display:flex; flex-direction:column; gap:0.25rem;"
          *ngIf="!editingId"
        >
          <label class="font-medium">Contraseña *</label>
          <input
            pInputText
            type="password"
            formControlName="password"
            class="w-full"
            placeholder="********"
          />
          <small
            class="p-error"
            *ngIf="
              form.controls['password'].invalid &&
              form.controls['password'].touched
            "
          >
            La contraseña debe tener mínimo 8 caracteres.
          </small>
        </div>

        <!-- Rol: solo creación -->
        <div
          class="field"
          style="display:flex; flex-direction:column; gap:0.25rem;"
          *ngIf="!editingId"
        >
          <label class="font-medium">Rol *</label>
          <select
            class="p-inputtext p-component w-full"
            formControlName="rol"
          >
            <option value="TUTOR">Tutor</option>
            <option value="ADOPTANTE">Adoptante</option>
            <option value="ADMIN">Administrador</option>
          </select>
          <small
            class="p-error"
            *ngIf="form.controls['rol'].invalid && form.controls['rol'].touched"
          >
            El rol es obligatorio.
          </small>
        </div>

        <!-- Campos específicos según rol (solo creación) -->
        <ng-container *ngIf="!editingId">
          <!-- TUTOR -->
          <div
            class="field"
            style="display:flex; flex-direction:column; gap:0.25rem;"
            *ngIf="form.value['rol'] === 'TUTOR'"
          >
            <label class="font-medium">NIT (Tutor)</label>
            <input
              pInputText
              formControlName="nit"
              class="w-full"
            />
          </div>

          <!-- ADOPTANTE -->
          <div
            class="field"
            style="display:flex; flex-direction:column; gap:0.25rem;"
            *ngIf="form.value['rol'] === 'ADOPTANTE'"
          >
            <label class="font-medium">CI (Adoptante)</label>
            <input
              pInputText
              formControlName="ci"
              class="w-full"
            />
          </div>

          <div
            class="field"
            style="display:flex; align-items:center; gap:0.5rem;"
            *ngIf="form.value['rol'] === 'ADOPTANTE'"
          >
            <p-checkbox
              formControlName="tiene_patio"
              [binary]="true"
              inputId="tiene_patio"
            ></p-checkbox>
            <label for="tiene_patio" class="font-medium">Tiene patio</label>
          </div>

          <div
            class="field"
            style="display:flex; flex-direction:column; gap:0.25rem;"
            *ngIf="form.value['rol'] === 'ADOPTANTE'"
          >
            <label class="font-medium">Foto factura S3 (URL)</label>
            <input
              pInputText
              formControlName="foto_factura_s3"
              class="w-full"
            />
          </div>

          <!-- ADMIN -->
          <div
            class="field"
            style="display:flex; flex-direction:column; gap:0.25rem;"
            *ngIf="form.value['rol'] === 'ADMIN'"
          >
            <label class="font-medium">Tipo administrador</label>
            <input
              pInputText
              formControlName="tipo_admin"
              class="w-full"
              placeholder="SUPERADMIN, OPERADOR, etc."
            />
          </div>
        </ng-container>

        <!-- Nombres -->
        <div class="field" style="display:flex; flex-direction:column; gap:0.25rem;">
          <label class="font-medium">Nombres *</label>
          <input
            pInputText
            formControlName="nombres"
            class="w-full"
          />
        </div>

        <!-- Apellidos -->
        <div class="field" style="display:flex; flex-direction:column; gap:0.25rem;">
          <label class="font-medium">Apellidos *</label>
          <input
            pInputText
            formControlName="apellidos"
            class="w-full"
          />
        </div>

        <!-- Teléfono -->
        <div class="field" style="display:flex; flex-direction:column; gap:0.25rem;">
          <label class="font-medium">Teléfono</label>
          <input
            pInputText
            formControlName="telefono"
            class="w-full"
          />
        </div>

        <!-- Foto perfil S3 -->
        <div class="field" style="display:flex; flex-direction:column; gap:0.25rem;">
          <label class="font-medium">Foto perfil S3 (URL)</label>
          <input
            pInputText
            formControlName="foto_perfil_s3"
            class="w-full"
          />
        </div>

        <!-- Estado -->
        <div
          class="field"
          style="display:flex; align-items:center; gap:0.5rem;"
        >
          <p-checkbox
            formControlName="estado"
            [binary]="true"
            inputId="estado"
          ></p-checkbox>
          <label for="estado" class="font-medium">Activo</label>
        </div>
      </form>

      <!-- Botones -->
      <div
        class="flex justify-content-end gap-2 mt-3"
        style="margin-top:1.5rem;"
      >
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

    <!-- D I Á L O G O  CONFIRMACIÓN ELIMINAR -->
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

        <ng-container *ngIf="usuarioToDelete as u">
          <p class="m-0">
            ¿Seguro que desea eliminar el usuario<br />
            <strong>"{{ u.email }}"</strong>?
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
  `,
})
export class SnoutyUsuariosPage implements OnInit {
  usuarios: Usuario[] = [];
  form: FormGroup;
  dialogVisible = false;
  editingId: number | null = null;

  // diálogo de confirmación
  confirmVisible = false;
  usuarioToDelete: Usuario | null = null;
  deleteError = '';

  private baseUrl = 'http://127.0.0.1:8000/api/usuarios/';

  constructor(private http: HttpClient, private fb: FormBuilder) {
    this.form = this.fb.group({
      email: ['', [Validators.required, Validators.email, Validators.maxLength(255)]],
      password: ['', [Validators.required, Validators.minLength(8)]], // solo creación
      nombres: ['', [Validators.required, Validators.maxLength(120)]],
      apellidos: ['', [Validators.required, Validators.maxLength(120)]],
      telefono: [''],
      foto_perfil_s3: [''],
      estado: [true],
      rol: ['ADOPTANTE', Validators.required], // TUTOR / ADOPTANTE / ADMIN
      nit: [''],
      ci: [''],
      tiene_patio: [false],
      foto_factura_s3: [''],
      tipo_admin: [''],
    });
  }

  ngOnInit(): void {
    this.loadUsuarios();
  }

  loadUsuarios() {
    this.http.get<PerfilUsuarioApi[]>(this.baseUrl).subscribe({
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
      },
      error: (err) => console.error('Error cargando usuarios', err),
    });
  }

  openNew() {
    this.editingId = null;
    this.form.reset({
      email: '',
      password: '',
      nombres: '',
      apellidos: '',
      telefono: '',
      foto_perfil_s3: '',
      estado: true,
      rol: 'ADOPTANTE',
      nit: '',
      ci: '',
      tiene_patio: false,
      foto_factura_s3: '',
      tipo_admin: '',
    });

    // email y password obligatorios en creación
    this.form
      .get('email')
      ?.setValidators([Validators.required, Validators.email, Validators.maxLength(255)]);
    this.form.get('email')?.updateValueAndValidity();

    this.form
      .get('password')
      ?.setValidators([Validators.required, Validators.minLength(8)]);
    this.form.get('password')?.updateValueAndValidity();

    this.dialogVisible = true;
  }

  edit(row: Usuario) {
    this.editingId = row.id;

    // En edición: email solo lectura, password no se usa
    this.form.patchValue({
      email: row.email,
      password: '',
      nombres: row.nombres,
      apellidos: row.apellidos,
      telefono: row.telefono || '',
      foto_perfil_s3: row.foto_perfil_s3 || '',
      estado: !!row.estado,
      rol: 'ADOPTANTE', // neutro, no se envía en update
      nit: '',
      ci: '',
      tiene_patio: false,
      foto_factura_s3: '',
      tipo_admin: '',
    });

    this.form.get('email')?.clearValidators();
    this.form.get('email')?.updateValueAndValidity();

    this.form.get('password')?.clearValidators();
    this.form.get('password')?.updateValueAndValidity();

    this.dialogVisible = true;
  }

  closeDialog() {
    this.dialogVisible = false;
  }

  save() {
    if (this.form.invalid) return;

    if (this.editingId !== null) {
      // ============================
      // UPDATE → PerfilUsuarioSerializer
      // PUT /api/usuarios/{id}/
      // ============================
      const payloadPerfil: any = {
        nombres: this.form.value['nombres'],
        apellidos: this.form.value['apellidos'],
        telefono: this.form.value['telefono'] || '',
        foto_perfil_s3: this.form.value['foto_perfil_s3'] || '',
        estado: this.form.value['estado'],
      };

      this.http.put(`${this.baseUrl}${this.editingId}/`, payloadPerfil).subscribe({
        next: () => {
          this.dialogVisible = false;
          this.loadUsuarios();
        },
        error: (err) => console.error('Error actualizando usuario', err),
      });
    } else {
      // ============================
      // CREATE → CrearUsuarioCompletoSerializer
      // POST /api/usuarios/
      // ============================
      const rol = this.form.value['rol'];

      const payload: any = {
        email: this.form.value['email'],
        password: this.form.value['password'],
        nombres: this.form.value['nombres'],
        apellidos: this.form.value['apellidos'],
        telefono: this.form.value['telefono'] || '',
        foto_perfil_s3: this.form.value['foto_perfil_s3'] || '',
        estado: this.form.value['estado'],
        rol,
        // opcional: username explícito
        // username: this.form.value['email'],
      };

      if (rol === 'TUTOR') {
        payload.nit = this.form.value['nit'] || '';
      } else if (rol === 'ADOPTANTE') {
        payload.ci = this.form.value['ci'] || '';
        payload.tiene_patio = !!this.form.value['tiene_patio'];
        payload.foto_factura_s3 = this.form.value['foto_factura_s3'] || '';
      } else if (rol === 'ADMIN') {
        payload.tipo_admin = this.form.value['tipo_admin'] || 'OPERADOR';
      }

      this.http.post(this.baseUrl, payload).subscribe({
        next: () => {
          this.dialogVisible = false;
          this.loadUsuarios();
        },
        error: (err) => console.error('Error creando usuario', err),
      });
    }
  }

  // abrir diálogo de confirmación
  openDeleteConfirm(row: Usuario) {
    if (row.id == null) return;
    this.usuarioToDelete = row;
    this.deleteError = '';
    this.confirmVisible = true;
  }

  cancelDelete() {
    this.confirmVisible = false;
    this.usuarioToDelete = null;
    this.deleteError = '';
  }

  confirmDelete() {
    if (!this.usuarioToDelete) return;

    this.http.delete(`${this.baseUrl}${this.usuarioToDelete.id}/`).subscribe({
      next: () => {
        this.confirmVisible = false;
        this.usuarioToDelete = null;
        this.deleteError = '';
        this.loadUsuarios();
      },
      error: (err) => {
        console.error('Error eliminando usuario', err);
        this.deleteError = 'Ocurrió un error al eliminar el usuario.';
      },
    });
  }
}
