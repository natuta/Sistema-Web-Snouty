import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { DialogModule } from 'primeng/dialog';
import { SelectModule } from 'primeng/select';
import { Especie, Raza } from './snouty.models';

@Component({
    selector: 'app-snouty-razas',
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
    <div class="card">
        <div class="flex justify-content-between align-items-center mb-3">
            <h5 class="m-0">Gestión de Razas</h5>
            <button
                pButton
                type="button"
                label="Nueva raza"
                icon="pi pi-plus"
                (click)="openNew()"
            ></button>
        </div>

        <p-table
            [value]="razas"
            [paginator]="true"
            [rows]="10"
            dataKey="id"
            [tableStyle]="{ 'min-width': '50rem' }"
        >
            <ng-template pTemplate="header">
                <tr>
                    <th style="width:5rem">ID</th>
                    <th>Especie</th>
                    <th>Nombre</th>
                    <th style="width:8rem">Acciones</th>
                </tr>
            </ng-template>
            <ng-template pTemplate="body" let-row>
                <tr>
                    <td>{{ row.id }}</td>
                    <td>{{ nombreEspecie(row.especie_id) }}</td>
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
        [style]="{ width: '32vw', maxWidth: '460px' }"
        [baseZIndex]="10000"
        [dismissableMask]="false"
        [header]="editingId ? 'Editar raza' : 'Nueva raza'"
    >
        <form
            [formGroup]="form"
            class="p-fluid"
            style="display:flex; flex-direction:column; gap:1rem;"
        >
            <!-- Especie -->
            <div class="field" style="display:flex; flex-direction:column; gap:0.25rem;">
                <label class="font-medium">Especie *</label>
                <p-select
                    [options]="especies"
                    optionLabel="nombre"
                    optionValue="id"
                    formControlName="especie_id"
                    placeholder="Seleccione especie"
                    style="width: 100%;"
                ></p-select>
                <small
                    class="p-error"
                    *ngIf="form.controls['especie_id'].invalid && form.controls['especie_id'].touched"
                >
                    La especie es obligatoria.
                </small>
            </div>

            <!-- Nombre raza -->
            <div class="field" style="display:flex; flex-direction:column; gap:0.25rem;">
                <label class="font-medium">Nombre de la raza *</label>
                <input
                    pInputText
                    formControlName="nombre"
                    placeholder="Ej: Pastor Alemán"
                />
                <small
                    class="p-error"
                    *ngIf="form.controls['nombre'].invalid && form.controls['nombre'].touched"
                >
                    El nombre es obligatorio.
                </small>
            </div>
        </form>

        <!-- Botones abajo -->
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
                ¿Seguro que desea eliminar la raza<br>
                <strong>"{{ razaToDelete?.nombre }}"</strong>?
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
export class SnoutyRazasPage implements OnInit {
    especies: Especie[] = [];
    razas: Raza[] = [];
    form: FormGroup;
    dialogVisible = false;
    editingId: number | null = null;

    // Para el diálogo de confirmación
    confirmVisible = false;
    razaToDelete: Raza | null = null;
    deleteError = '';

    private baseRazas = 'http://127.0.0.1:8000/api/razas/';
    private baseEspecies = 'http://127.0.0.1:8000/api/especies/';

    constructor(private http: HttpClient, private fb: FormBuilder) {
        this.form = this.fb.group({
            especie_id: [null, Validators.required],
            nombre: ['', [Validators.required, Validators.maxLength(80)]]
        });
    }

    ngOnInit(): void {
        this.loadEspecies();
        this.loadRazas();
    }

    loadEspecies() {
        this.http.get<Especie[]>(this.baseEspecies).subscribe({
            next: data => (this.especies = data),
            error: err => console.error('Error cargando especies', err)
        });
    }

    loadRazas() {
        this.http.get<Raza[]>(this.baseRazas).subscribe({
            next: data => (this.razas = data),
            error: err => console.error('Error cargando razas', err)
        });
    }

    nombreEspecie(id: number): string {
        const e = this.especies.find(x => x.id === id);
        return e ? e.nombre : `#${id}`;
    }

    openNew() {
        this.editingId = null;
        this.form.reset({
            especie_id: null,
            nombre: ''
        });
        this.dialogVisible = true;
    }

    edit(row: Raza) {
        this.editingId = row.id ?? null;
        this.form.patchValue({
            especie_id: row.especie_id,
            nombre: row.nombre
        });
        this.dialogVisible = true;
    }

    closeDialog() {
        this.dialogVisible = false;
    }

    save() {
        if (this.form.invalid) return;

        const payload: Raza = {
            especie_id: this.form.value['especie_id'],
            nombre: (this.form.value['nombre'] || '').trim()
        };

        if (this.editingId) {
            this.http.put<Raza>(`${this.baseRazas}${this.editingId}/`, payload).subscribe({
                next: () => {
                    this.dialogVisible = false;
                    this.loadRazas();
                },
                error: err => console.error('Error actualizando raza', err)
            });
        } else {
            this.http.post<Raza>(this.baseRazas, payload).subscribe({
                next: () => {
                    this.dialogVisible = false;
                    this.loadRazas();
                },
                error: err => console.error('Error creando raza', err)
            });
        }
    }

    // Abrir diálogo de confirmación
    openDeleteConfirm(row: Raza) {
        if (!row.id) return;
        this.razaToDelete = row;
        this.deleteError = '';
        this.confirmVisible = true;
    }

    cancelDelete() {
        this.confirmVisible = false;
        this.razaToDelete = null;
        this.deleteError = '';
    }

    confirmDelete() {
        if (!this.razaToDelete?.id) return;

        this.http.delete(`${this.baseRazas}${this.razaToDelete.id}/`).subscribe({
            next: () => {
                this.confirmVisible = false;
                this.razaToDelete = null;
                this.deleteError = '';
                this.loadRazas();
            },
            error: err => {
                console.error('Error eliminando raza', err);
                // Mensaje amigable si el backend devuelve 500 por restricciones (FK usadas)
                if (err.status === 500) {
                    this.deleteError = 'No se puede eliminar esta raza porque está siendo utilizada en otros registros.';
                } else {
                    this.deleteError = 'Ocurrió un error al eliminar la raza.';
                }
            }
        });
    }
}
