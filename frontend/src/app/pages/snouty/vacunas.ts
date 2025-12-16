import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { DialogModule } from 'primeng/dialog';
import { SelectModule } from 'primeng/select';

import { Vacuna, CartillaMedica } from './snouty.models';

@Component({
    selector: 'app-snouty-vacunas',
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
            <h5 class="m-0">Gestión de Vacunas</h5>
            <button
                pButton
                type="button"
                label="Nueva vacuna"
                icon="pi pi-plus"
                (click)="openNew()"
            ></button>
        </div>

        <p-table
            [value]="vacunas"
            [paginator]="true"
            [rows]="10"
            dataKey="id"
            [tableStyle]="{ 'min-width': '60rem' }"
        >
            <ng-template pTemplate="header">
                <tr>
                    <th style="width:5rem">ID</th>
                    <th>Cartilla</th>
                    <th>Tipo</th>
                    <th>Producto</th>
                    <th>Fecha aplicación</th>
                    <th>Próxima dosis</th>
                    <th>Veterinaria</th>
                    <th style="width:8rem">Acciones</th>
                </tr>
            </ng-template>
            <ng-template pTemplate="body" let-row>
                <tr>
                    <td>{{ row.id }}</td>
                    <td>{{ cartillaLabel(row.cartilla_medica_id) }}</td>
                    <td>{{ row.tipo }}</td>
                    <td>{{ row.producto || '-' }}</td>
                    <td>{{ row.fecha_aplicacion }}</td>
                    <td>{{ row.proxima_dosis || '-' }}</td>
                    <td>{{ row.veterinaria || '-' }}</td>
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
        [style]="{ width: '40vw', maxWidth: '480px' }"
        [baseZIndex]="10000"
        [dismissableMask]="false"
        [header]="editingId ? 'Editar vacuna' : 'Nueva vacuna'"
    >
        <form
            [formGroup]="form"
            class="p-fluid"
            style="display:flex; flex-direction:column; gap:1rem;"
        >
            <!-- Cartilla médica -->
            <div
                class="field"
                style="display:flex; flex-direction:column; gap:0.25rem;"
            >
                <label class="font-medium">Cartilla médica *</label>
                <p-select
                    [options]="cartillas"
                    optionLabel="id"
                    [optionValue]="'id'"
                    formControlName="cartilla_medica_id"
                    placeholder="Seleccione cartilla"
                    class="w-full"
                    [style]="{ width: '100%' }"
                ></p-select>
                <small
                    class="p-error"
                    *ngIf="
                        form.controls['cartilla_medica_id'].invalid &&
                        form.controls['cartilla_medica_id'].touched
                    "
                >
                    La cartilla es obligatoria.
                </small>
            </div>

            <!-- Tipo de vacuna -->
            <div
                class="field"
                style="display:flex; flex-direction:column; gap:0.25rem;"
            >
                <label class="font-medium">Tipo de vacuna *</label>
                <input
                    pInputText
                    formControlName="tipo"
                    class="w-full"
                    placeholder="Ej: Antirrábica"
                />
                <small
                    class="p-error"
                    *ngIf="
                        form.controls['tipo'].invalid &&
                        form.controls['tipo'].touched
                    "
                >
                    El tipo de vacuna es obligatorio.
                </small>
            </div>

            <!-- Producto -->
            <div
                class="field"
                style="display:flex; flex-direction:column; gap:0.25rem;"
            >
                <label class="font-medium">Producto</label>
                <input
                    pInputText
                    formControlName="producto"
                    class="w-full"
                    placeholder="Nombre comercial / lote"
                />
            </div>

            <!-- Fecha aplicación -->
            <div
                class="field"
                style="display:flex; flex-direction:column; gap:0.25rem;"
            >
                <label class="font-medium">Fecha de aplicación *</label>
                <input
                    pInputText
                    type="date"
                    formControlName="fecha_aplicacion"
                    class="w-full"
                />
                <small
                    class="p-error"
                    *ngIf="
                        form.controls['fecha_aplicacion'].invalid &&
                        form.controls['fecha_aplicacion'].touched
                    "
                >
                    La fecha de aplicación es obligatoria.
                </small>
            </div>

            <!-- Próxima dosis -->
            <div
                class="field"
                style="display:flex; flex-direction:column; gap:0.25rem;"
            >
                <label class="font-medium">Próxima dosis</label>
                <input
                    pInputText
                    type="date"
                    formControlName="proxima_dosis"
                    class="w-full"
                />
            </div>

            <!-- Veterinaria -->
            <div
                class="field"
                style="display:flex; flex-direction:column; gap:0.25rem;"
            >
                <label class="font-medium">Veterinaria</label>
                <input
                    pInputText
                    formControlName="veterinaria"
                    class="w-full"
                    placeholder="Nombre de la veterinaria"
                />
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
                ¿Seguro que desea eliminar la vacuna<br>
                <strong>"{{ vacunaToDelete?.tipo }}"</strong>?
            </p>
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
export class SnoutyVacunasPage implements OnInit {
    vacunas: Vacuna[] = [];
    cartillas: CartillaMedica[] = [];

    form: FormGroup;
    dialogVisible = false;
    editingId: number | null = null;

    confirmVisible = false;
    vacunaToDelete: Vacuna | null = null;

    private baseVacunas = 'http://127.0.0.1:8000/api/vacunas/';
    private baseCartillas = 'http://127.0.0.1:8000/api/cartillas-medicas/';

    constructor(private http: HttpClient, private fb: FormBuilder) {
        this.form = this.fb.group({
            cartilla_medica_id: [null, Validators.required],
            tipo: ['', [Validators.required, Validators.maxLength(80)]],
            producto: ['', [Validators.maxLength(120)]],
            fecha_aplicacion: ['', Validators.required],
            proxima_dosis: [''],
            veterinaria: ['', [Validators.maxLength(120)]]
        });
    }

    ngOnInit(): void {
        this.loadCartillas();
        this.loadVacunas();
    }

    loadCartillas() {
        this.http.get<CartillaMedica[]>(this.baseCartillas).subscribe({
            next: data => (this.cartillas = data),
            error: err => console.error('Error cargando cartillas médicas', err)
        });
    }

    loadVacunas() {
        this.http.get<Vacuna[]>(this.baseVacunas).subscribe({
            next: data => (this.vacunas = data),
            error: err => console.error('Error cargando vacunas', err)
        });
    }

    cartillaLabel(id: number): string {
        const c = this.cartillas.find(x => x.id === id);
        return c ? `Cartilla #${c.id}` : `#${id}`;
    }

    openNew() {
        this.editingId = null;
        this.form.reset({
            cartilla_medica_id: null,
            tipo: '',
            producto: '',
            fecha_aplicacion: '',
            proxima_dosis: '',
            veterinaria: ''
        });
        this.dialogVisible = true;
    }

    edit(row: Vacuna) {
        this.editingId = row.id ?? null;
        this.form.patchValue({
            cartilla_medica_id: row.cartilla_medica_id,
            tipo: row.tipo,
            producto: row.producto || '',
            fecha_aplicacion: row.fecha_aplicacion,
            proxima_dosis: row.proxima_dosis || '',
            veterinaria: row.veterinaria || ''
        });
        this.dialogVisible = true;
    }

    closeDialog() {
        this.dialogVisible = false;
    }

    save() {
        if (this.form.invalid) return;

        const payload: Vacuna = {
            cartilla_medica_id: this.form.value['cartilla_medica_id'],
            tipo: (this.form.value['tipo'] || '').trim(),
            producto: this.form.value['producto']?.trim() || null,
            fecha_aplicacion: this.form.value['fecha_aplicacion'],
            proxima_dosis: this.form.value['proxima_dosis']?.trim() || null,
            veterinaria: this.form.value['veterinaria']?.trim() || null
        };

        if (this.editingId) {
            this.http.put<Vacuna>(`${this.baseVacunas}${this.editingId}/`, payload).subscribe({
                next: () => {
                    this.dialogVisible = false;
                    this.loadVacunas();
                },
                error: err => console.error('Error actualizando vacuna', err)
            });
        } else {
            this.http.post<Vacuna>(this.baseVacunas, payload).subscribe({
                next: () => {
                    this.dialogVisible = false;
                    this.loadVacunas();
                },
                error: err => console.error('Error creando vacuna', err)
            });
        }
    }

    openDeleteConfirm(row: Vacuna) {
        if (!row.id) return;
        this.vacunaToDelete = row;
        this.confirmVisible = true;
    }

    cancelDelete() {
        this.confirmVisible = false;
        this.vacunaToDelete = null;
    }

    confirmDelete() {
        if (!this.vacunaToDelete?.id) return;

        this.http.delete(`${this.baseVacunas}${this.vacunaToDelete.id}/`).subscribe({
            next: () => {
                this.confirmVisible = false;
                this.vacunaToDelete = null;
                this.loadVacunas();
            },
            error: err => console.error('Error eliminando vacuna', err)
        });
    }
}
