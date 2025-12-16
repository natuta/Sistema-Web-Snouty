import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { DialogModule } from 'primeng/dialog';
import { Especie } from './snouty.models';

@Component({
    selector: 'app-snouty-especies',
    standalone: true,
    imports: [
        CommonModule,
        ReactiveFormsModule,
        TableModule,
        ButtonModule,
        InputTextModule,
        DialogModule
    ],
    template: `
    <div class="card">
        <div class="flex justify-content-between align-items-center mb-3">
            <h5 class="m-0">Gestión de Especies</h5>
            <button
                pButton
                type="button"
                label="Nueva especie"
                icon="pi pi-plus"
                (click)="openNew()"
            ></button>
        </div>

        <p-table
            [value]="especies"
            [paginator]="true"
            [rows]="10"
            dataKey="id"
            [tableStyle]="{ 'min-width': '40rem' }"
        >
            <ng-template pTemplate="header">
                <tr>
                    <th style="width:6rem">ID</th>
                    <th>Nombre</th>
                    <th style="width:8rem">Acciones</th>
                </tr>
            </ng-template>
            <ng-template pTemplate="body" let-row>
                <tr>
                    <td>{{ row.id }}</td>
                    <td>{{ row.nombre }}</td>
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
        [breakpoints]="{ '1200px': '40vw', '960px': '55vw', '640px': '90vw' }"
        [style]="{ width: '32vw', maxWidth: '420px' }"
        [baseZIndex]="10000"
        [dismissableMask]="false"
        [header]="editingId ? 'Editar especie' : 'Nueva especie'"
    >
        <!-- Contenido del formulario -->
        <form
            [formGroup]="form"
            class="p-fluid"
            style="display:flex; flex-direction:column; gap:1rem;"
        >
            <div class="field" style="display:flex; flex-direction:column; gap:0.25rem;">
                <label class="font-medium">Nombre *</label>
                <input
                    pInputText
                    formControlName="nombre"
                    placeholder="Ej: Canino"
                />
                <small
                    class="p-error"
                    *ngIf="form.controls['nombre'].invalid && form.controls['nombre'].touched"
                >
                    El nombre es obligatorio.
                </small>
            </div>
        </form>

        <!-- Botones en la parte de abajo -->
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
            <p class="m-0">
                ¿Seguro que desea eliminar la especie<br>
                <strong>"{{ especieToDelete?.nombre }}"</strong>?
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
    `
})
export class SnoutyEspeciesPage implements OnInit {
    especies: Especie[] = [];
    form: FormGroup;
    dialogVisible = false;
    editingId: number | null = null;

    // 🔹 Para el diálogo de confirmación
    confirmVisible = false;
    especieToDelete: Especie | null = null;
    deleteError = '';

    private baseUrl = 'http://127.0.0.1:8000/api/especies/';

    constructor(private http: HttpClient, private fb: FormBuilder) {
        this.form = this.fb.group({
            nombre: ['', [Validators.required, Validators.maxLength(80)]]
        });
    }

    ngOnInit(): void {
        this.loadEspecies();
    }

    loadEspecies() {
        this.http.get<Especie[]>(this.baseUrl).subscribe({
            next: data => (this.especies = data),
            error: err => console.error('Error cargando especies', err)
        });
    }

    openNew() {
        this.editingId = null;
        this.form.reset({ nombre: '' });
        this.dialogVisible = true;
    }

    edit(row: Especie) {
        this.editingId = row.id ?? null;
        this.form.patchValue({ nombre: row.nombre });
        this.dialogVisible = true;
    }

    closeDialog() {
        this.dialogVisible = false;
    }

    save() {
        if (this.form.invalid) return;

        const payload = {
            nombre: (this.form.value.nombre || '').trim()
        };

        if (this.editingId) {
            this.http.put<Especie>(`${this.baseUrl}${this.editingId}/`, payload).subscribe({
                next: () => {
                    this.dialogVisible = false;
                    this.loadEspecies();
                },
                error: err => console.error('Error actualizando especie', err)
            });
        } else {
            this.http.post<Especie>(this.baseUrl, payload).subscribe({
                next: () => {
                    this.dialogVisible = false;
                    this.loadEspecies();
                },
                error: err => console.error('Error creando especie', err)
            });
        }
    }

    // 🔹 Abrir diálogo de confirmación centrado
    openDeleteConfirm(row: Especie) {
        if (!row.id) return;
        this.especieToDelete = row;
        this.deleteError = '';
        this.confirmVisible = true;
    }

    cancelDelete() {
        this.confirmVisible = false;
        this.especieToDelete = null;
        this.deleteError = '';
    }

    confirmDelete() {
        if (!this.especieToDelete?.id) return;

        this.http.delete(`${this.baseUrl}${this.especieToDelete.id}/`).subscribe({
            next: () => {
                this.confirmVisible = false;
                this.especieToDelete = null;
                this.deleteError = '';
                this.loadEspecies();
            },
            error: err => {
                console.error('Error eliminando especie', err);
                // mensaje amigable cuando Django lanza RestrictedError por razas asociadas
                if (err.status === 500) {
                    this.deleteError = 'No se puede eliminar esta especie porque tiene razas asociadas.';
                } else {
                    this.deleteError = 'Ocurrió un error al eliminar la especie.';
                }
            }
        });
    }
}
