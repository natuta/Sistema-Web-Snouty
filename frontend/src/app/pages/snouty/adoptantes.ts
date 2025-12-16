import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { CheckboxModule } from 'primeng/checkbox';
import { DialogModule } from 'primeng/dialog';
import { SelectModule } from 'primeng/select';

import { PerfilAdoptante, Usuario } from './snouty.models';

// ====== Tipos auxiliares solo para este componente ======

// Así viene /api/perfiles-adoptante/
type PerfilAdoptanteApi = {
  user: {
    id: number;
    email: string;
    username: string;
  };
  ci: string;
  tiene_patio: boolean;
  foto_factura_s3?: string | null;
};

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

interface UsuarioOption {
  label: string;
  value: number;
}

@Component({
  selector: 'app-snouty-adoptantes',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    TableModule,
    ButtonModule,
    InputTextModule,
    CheckboxModule,
    DialogModule,
    SelectModule,
  ],
  template: `
    <div class="card">
      <div class="flex justify-content-between align-items-center mb-3">
        <h5 class="m-0">Perfiles Adoptante</h5>
        <button
          pButton
          type="button"
          label="Nuevo adoptante"
          icon="pi pi-plus"
          (click)="openNew()"
        ></button>
      </div>

      <p-table
        [value]="adoptantes"
        [paginator]="true"
        [rows]="10"
        [tableStyle]="{ 'min-width': '70rem' }"
      >
        <ng-template pTemplate="header">
          <tr>
            <th style="width:5rem">Usuario ID</th>
            <th>Email</th>
            <th>Nombres</th>
            <th>Apellidos</th>
            <th>CI</th>
            <th>Tiene patio</th>
            <th style="width:8rem">Acciones</th>
          </tr>
        </ng-template>

        <ng-template pTemplate="body" let-row>
          <tr>
            <td>{{ row.user?.id }}</td>
            <td>{{ row.user?.email }}</td>
            <td>{{ usuarioNombres(row.user?.id) }}</td>
            <td>{{ usuarioApellidos(row.user?.id) }}</td>
            <td>{{ row.ci }}</td>
            <td>
              <i
                class="pi"
                [ngClass]="row.tiene_patio ? 'pi-check text-green-500' : 'pi-times text-red-500'"
              ></i>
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

    <!-- FORMULARIO -->
    <p-dialog
      [(visible)]="dialogVisible"
      [modal]="true"
      [closable]="false"
      [draggable]="false"
      [breakpoints]="{ '1200px': '45vw', '960px': '60vw', '640px': '90vw' }"
      [style]="{ width: '40vw', maxWidth: '440px' }"
      [baseZIndex]="10000"
      [dismissableMask]="false"
      [header]="editingUsuarioId ? 'Editar adoptante' : 'Nuevo adoptante'"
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
            formControlName="usuario_id"
            placeholder="Seleccione usuario"
            class="w-full"
          ></p-select>
          <small
            class="p-error"
            *ngIf="form.controls['usuario_id'].invalid && form.controls['usuario_id'].touched"
          >
            El usuario es obligatorio.
          </small>
        </div>

        <!-- CI -->
        <div class="field" style="display:flex; flex-direction:column; gap:0.25rem;">
          <label class="font-medium">CI *</label>
          <input pInputText formControlName="ci" class="w-full" />
          <small
            class="p-error"
            *ngIf="form.controls['ci'].invalid && form.controls['ci'].touched"
          >
            El CI es obligatorio.
          </small>
        </div>

        <!-- Tiene patio -->
        <div class="field" style="display:flex; align-items:center; gap:0.5rem;">
          <p-checkbox
            formControlName="tiene_patio"
            [binary]="true"
            inputId="tiene_patio"
          ></p-checkbox>
          <label for="tiene_patio" class="font-medium">Tiene patio</label>
        </div>

        <!-- Foto factura -->
        <div class="field" style="display:flex; flex-direction:column; gap:0.25rem;">
          <label class="font-medium">Foto factura S3 (URL)</label>
          <input pInputText formControlName="foto_factura_s3" class="w-full" />
        </div>
      </form>

      <!-- Botones -->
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

        <!-- Usamos as para que Angular sepa que no es null -->
        <ng-container *ngIf="adoptanteToDelete as a">
          <p class="m-0">
            ¿Seguro que desea eliminar el perfil adoptante del usuario<br />
            <strong>
              #{{ a.user.id }}
              ({{ usuarioEmail(a.user.id) }})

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
export class SnoutyAdoptantesPage implements OnInit {
  usuarios: Usuario[] = [];
  usuarioOptions: UsuarioOption[] = [];

  adoptantes: PerfilAdoptante[] = [];
  form: FormGroup;
  dialogVisible = false;
  editingUsuarioId: number | null = null;

  confirmVisible = false;
  adoptanteToDelete: PerfilAdoptante | null = null;
  deleteError = '';

  private baseUsuarios = 'http://127.0.0.1:8000/api/usuarios/';
  private baseAdoptantes = 'http://127.0.0.1:8000/api/perfiles-adoptante/';

  constructor(private http: HttpClient, private fb: FormBuilder) {
    this.form = this.fb.group({
      usuario_id: [null, Validators.required],
      ci: ['', Validators.required],
      tiene_patio: [false],
      foto_factura_s3: [''],
    });
  }

  ngOnInit(): void {
    this.loadUsuarios();
    this.loadAdoptantes();
  }

  // ========= CARGA DE DATOS =========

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

  loadAdoptantes() {
    this.http.get<PerfilAdoptanteApi[]>(this.baseAdoptantes).subscribe({
      next: (data) => {
        this.adoptantes = data.map((a) => ({
          user: {
            id: a.user.id,
            username: a.user.username,
            email: a.user.email,
          },
          ci: a.ci,
          tiene_patio: a.tiene_patio,
          foto_factura_s3: a.foto_factura_s3 ?? null,
        }));
      },
      error: (err) => console.error('Error cargando adoptantes', err),
    });
  }

  // ========= HELPERS DE USUARIO =========

  private usuarioById(id: number): Usuario | undefined {
    return this.usuarios.find((u) => u.id === id);
  }

  usuarioEmail(id?: number | null): string {
    if (!id) return '';
    return this.usuarioById(id)?.email || '';
  }

  usuarioNombres(id?: number | null): string {
    if (!id) return '';
    return this.usuarioById(id)?.nombres || '';
  }

  usuarioApellidos(id?: number | null): string {
    if (!id) return '';
    return this.usuarioById(id)?.apellidos || '';
  }

  // ========= CRUD FORM =========

  openNew() {
    this.editingUsuarioId = null;
    this.form.reset({
      usuario_id: null,
      ci: '',
      tiene_patio: false,
      foto_factura_s3: '',
    });
    this.dialogVisible = true;
  }

  edit(row: PerfilAdoptante) {
    this.editingUsuarioId = row.user.id;
    this.form.patchValue({
      usuario_id: row.user.id,
      ci: row.ci,
      tiene_patio: !!row.tiene_patio,
      foto_factura_s3: row.foto_factura_s3 || '',
    });
    this.dialogVisible = true;
  }

  closeDialog() {
    this.dialogVisible = false;
  }

  save() {
    if (this.form.invalid) return;

    const payload = {
      user_id: this.form.value['usuario_id'],
      ci: this.form.value['ci'],
      tiene_patio: !!this.form.value['tiene_patio'],
      foto_factura_s3: this.form.value['foto_factura_s3'] || null,
    };

    if (this.editingUsuarioId !== null) {
      this.http
        .put(`${this.baseAdoptantes}${this.editingUsuarioId}/`, payload)
        .subscribe({
          next: () => {
            this.dialogVisible = false;
            this.loadAdoptantes();
          },
          error: (err) => console.error('Error actualizando adoptante', err),
        });
    } else {
      this.http.post(this.baseAdoptantes, payload).subscribe({
        next: () => {
          this.dialogVisible = false;
          this.loadAdoptantes();
        },
        error: (err) => console.error('Error creando adoptante', err),
      });
    }
  }

  // ========= DELETE =========

  openDeleteConfirm(row: PerfilAdoptante) {
    this.adoptanteToDelete = row;
    this.deleteError = '';
    this.confirmVisible = true;
  }

  cancelDelete() {
    this.confirmVisible = false;
    this.adoptanteToDelete = null;
    this.deleteError = '';
  }

  confirmDelete() {
    const adoptante = this.adoptanteToDelete;
    if (!adoptante || !adoptante.user || adoptante.user.id == null) {
      return;
    }

    const userId = adoptante.user.id;

    this.http.delete(`${this.baseAdoptantes}${userId}/`).subscribe({
      next: () => {
        this.confirmVisible = false;
        this.adoptanteToDelete = null;
        this.deleteError = '';
        this.loadAdoptantes();
      },
      error: (err) => {
        console.error('Error eliminando adoptante', err);
        this.deleteError = 'Ocurrió un error al eliminar el perfil adoptante.';
      },
    });
  }
}
