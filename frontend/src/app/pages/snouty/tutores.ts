import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { DialogModule } from 'primeng/dialog';
import { SelectModule } from 'primeng/select';

import { PerfilTutor, Usuario } from './snouty.models';

interface UsuarioOption {
  label: string;
  value: number;
}

// Así viene /api/usuarios/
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
  selector: 'app-snouty-tutores',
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
  template: `
    <div class="card">
      <div class="flex justify-content-between align-items-center mb-3">
        <h5 class="m-0">Perfiles Tutor</h5>
        <button
          pButton
          type="button"
          label="Nuevo tutor"
          icon="pi pi-plus"
          (click)="openNew()"
        ></button>
      </div>

      <p-table
        [value]="tutores"
        [paginator]="true"
        [rows]="10"
        dataKey="user.id"
        [tableStyle]="{ 'min-width': '60rem' }"
      >
        <ng-template pTemplate="header">
          <tr>
            <th style="width:5rem">ID Usuario</th>
            <th>Usuario</th>
            <th>Email</th>
            <th>NIT</th>
            <th style="width:8rem">Acciones</th>
          </tr>
        </ng-template>

        <ng-template pTemplate="body" let-row>
          <tr>
            <td>{{ row.user.id }}</td>
            <td>{{ row.user.username }}</td>
            <td>{{ row.user.email }}</td>
            <td>{{ row.nit || '-' }}</td>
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

    <!-- FORMULARIO -->
    <p-dialog
      [(visible)]="dialogVisible"
      [modal]="true"
      [closable]="false"
      [draggable]="false"
      [breakpoints]="{ '1200px': '45vw', '960px': '60vw', '640px': '90vw' }"
      [style]="{ width: '40vw', maxWidth: '420px' }"
      [baseZIndex]="10000"
      [dismissableMask]="false"
      [header]="editingUserId ? 'Editar tutor' : 'Nuevo tutor'"
    >
      <form
        [formGroup]="form"
        class="p-fluid"
        style="display: flex; flex-direction: column; gap: 1rem;"
      >
        <!-- Usuario -->
        <div class="field" style="display:flex; flex-direction:column; gap:0.25rem;">
          <label class="font-medium">Usuario *</label>
          <p-select
            [options]="usuarioOptions"
            optionLabel="label"
            optionValue="value"
            formControlName="user_id"
            placeholder="Seleccione usuario"
            class="w-full"
          ></p-select>
          <small
            class="p-error"
            *ngIf="form.controls['user_id'].invalid && form.controls['user_id'].touched"
          >
            El usuario es obligatorio.
          </small>
        </div>

        <!-- NIT -->
        <div class="field" style="display:flex; flex-direction:column; gap:0.25rem;">
          <label class="font-medium">NIT</label>
          <input pInputText formControlName="nit" class="w-full" />
        </div>
      </form>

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
          [disabled]="form.invalid"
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

        <ng-container *ngIf="tutorToDelete as t">
          <p class="m-0">
            ¿Seguro que desea eliminar el perfil tutor del usuario<br />
            <strong>
              #{{ t.user.id }}
              ({{ t.user.email }})
            </strong>?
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
export class SnoutyTutoresPage implements OnInit {
  usuarios: Usuario[] = [];
  usuarioOptions: UsuarioOption[] = [];

  tutores: PerfilTutor[] = [];
  form: FormGroup;
  dialogVisible = false;
  editingUserId: number | null = null;

  confirmVisible = false;
  tutorToDelete: PerfilTutor | null = null;
  deleteError = '';

  private baseUsuarios = 'http://127.0.0.1:8000/api/usuarios/';
  private baseTutores = 'http://127.0.0.1:8000/api/perfiles-tutor/';

  constructor(private http: HttpClient, private fb: FormBuilder) {
    this.form = this.fb.group({
      user_id: [null, Validators.required],
      nit: [''],
    });
  }

  ngOnInit(): void {
    this.loadUsuarios();
    this.loadTutores();
  }

  // ================== CARGA DE USUARIOS ==================

  loadUsuarios() {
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

        this.usuarioOptions = this.usuarios.map((u) => ({
          label: `${u.username} (${u.email})`,
          value: u.id,
        }));
      },
      error: (err) => console.error('Error cargando usuarios', err),
    });
  }

  // ================== CARGA DE TUTORES ==================

  loadTutores() {
    this.http.get<PerfilTutor[]>(this.baseTutores).subscribe({
      next: (data) => {
        this.tutores = data;
      },
      error: (err) => console.error('Error cargando tutores', err),
    });
  }

  // ================== FORMULARIO ==================

  openNew() {
    this.editingUserId = null;
    this.form.reset({
      user_id: null,
      nit: '',
    });
    this.dialogVisible = true;
  }

  edit(row: PerfilTutor) {
    this.editingUserId = row.user.id;
    this.form.patchValue({
      user_id: row.user.id,
      nit: row.nit || '',
    });
    this.dialogVisible = true;
  }

  closeDialog() {
    this.dialogVisible = false;
  }

  save() {
    if (this.form.invalid) {
      console.log('Formulario inválido', this.form.value);
      return;
    }

    const payload = {
      user_id: this.form.value['user_id'],
      nit: this.form.value['nit'] || null,
    };

    console.log('Payload a enviar:', payload);

    if (this.editingUserId !== null) {
      // UPDATE
      this.http.put(`${this.baseTutores}${this.editingUserId}/`, payload).subscribe({
        next: () => {
          this.dialogVisible = false;
          this.loadTutores();
        },
        error: (err) => {
          console.error('Error actualizando tutor', err);
          alert('Error actualizando tutor: ' + JSON.stringify(err.error));
        },
      });
    } else {
      // CREATE
      this.http.post(this.baseTutores, payload).subscribe({
        next: () => {
          this.dialogVisible = false;
          this.loadTutores();
        },
        error: (err) => {
          console.error('Error creando tutor', err);
          alert('Error creando tutor: ' + JSON.stringify(err.error));
        },
      });
    }
  }

  // ================== ELIMINAR ==================

  openDeleteConfirm(row: PerfilTutor) {
    if (!row.user.id && row.user.id !== 0) return;
    this.tutorToDelete = row;
    this.deleteError = '';
    this.confirmVisible = true;
  }

  cancelDelete() {
    this.confirmVisible = false;
    this.tutorToDelete = null;
    this.deleteError = '';
  }

  confirmDelete() {
    if (!this.tutorToDelete) return;

    const id = this.tutorToDelete.user.id;

    this.http.delete(`${this.baseTutores}${id}/`).subscribe({
      next: () => {
        this.confirmVisible = false;
        this.tutorToDelete = null;
        this.deleteError = '';
        this.loadTutores();
      },
      error: (err) => {
        console.error('Error eliminando tutor', err);
        this.deleteError = 'Ocurrió un error al eliminar el perfil tutor.';
      },
    });
  }
}
