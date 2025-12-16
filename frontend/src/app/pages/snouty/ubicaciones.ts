import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { DialogModule } from 'primeng/dialog';
import { Ubicacion } from './snouty.models';

@Component({
    selector: 'app-snouty-ubicaciones',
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
            <h5 class="m-0">Gestión de Ubicaciones</h5>
            <button
                pButton
                type="button"
                label="Nueva ubicación"
                icon="pi pi-plus"
                (click)="openNew()"
            ></button>
        </div>

        <p-table
            [value]="ubicaciones"
            [paginator]="true"
            [rows]="10"
            dataKey="id"
            [tableStyle]="{ 'min-width': '50rem' }"
        >
            <ng-template pTemplate="header">
                <tr>
                    <th style="width:6rem">ID</th>
                    <th>Dirección</th>
                    <th>Latitud</th>
                    <th>Longitud</th>
                    <th>Creado</th>
                    <th style="width:8rem">Acciones</th>
                </tr>
            </ng-template>
            <ng-template pTemplate="body" let-row>
                <tr>
                    <td>{{ row.id }}</td>
                    <td>{{ row.direccion || '-' }}</td>
                    <td>{{ row.latitud ?? '-' }}</td>
                    <td>{{ row.longitud ?? '-' }}</td>
                    <td>{{ row.created_at | date: 'yyyy-MM-dd HH:mm' }}</td>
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

    <!-- DIALOGO FORM -->
    <p-dialog
        [(visible)]="dialogVisible"
        [modal]="true"
        [closable]="false"
        [draggable]="false"
        [breakpoints]="{ '1200px': '40vw', '960px': '55vw', '640px': '90vw' }"
        [style]="{ width: '32vw', maxWidth: '420px' }"
        [baseZIndex]="10000"
        [dismissableMask]="false"
        [header]="editingId ? 'Editar ubicación' : 'Nueva ubicación'"
    >
        <form
            [formGroup]="form"
            class="p-fluid"
            style="display:flex; flex-direction:column; gap:1rem;"
        >
            <div class="field" style="display:flex; flex-direction:column; gap:0.25rem;">
                <label class="font-medium">Dirección</label>
                <input
                    pInputText
                    formControlName="direccion"
                    placeholder="Ej: Av. Beni #123"
                />
            </div>

            <div class="field" style="display:flex; flex-direction:column; gap:0.25rem;">
                <label class="font-medium">Latitud</label>
                <input
                    pInputText
                    formControlName="latitud"
                    placeholder="-17.7834932"
                />
            </div>

            <div class="field" style="display:flex; flex-direction:column; gap:0.25rem;">
                <label class="font-medium">Longitud</label>
                <input
                    pInputText
                    formControlName="longitud"
                    placeholder="-63.1821234"
                />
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

    <!-- DIALOGO CONFIRMACIÓN -->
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
                ¿Seguro que desea eliminar la ubicación<br>
                <strong>"{{ ubicacionToDelete?.direccion || ('#' + ubicacionToDelete?.id) }}"</strong>?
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
export class SnoutyUbicacionesPage implements OnInit {
    ubicaciones: Ubicacion[] = [];
    form: FormGroup;
    dialogVisible = false;
    editingId: number | null = null;

    confirmVisible = false;
    ubicacionToDelete: Ubicacion | null = null;
    deleteError = '';

    private baseUrl = 'http://127.0.0.1:8000/api/ubicaciones/';

    constructor(private http: HttpClient, private fb: FormBuilder) {
        this.form = this.fb.group({
            direccion: [''],
            latitud: [''],
            longitud: [''],
        });
    }

    ngOnInit(): void {
        this.loadUbicaciones();
    }

    loadUbicaciones() {
        this.http.get<Ubicacion[]>(this.baseUrl).subscribe({
            next: data => (this.ubicaciones = data),
            error: err => console.error('Error cargando ubicaciones', err)
        });
    }

    openNew() {
        this.editingId = null;
        this.form.reset({
            direccion: '',
            latitud: '',
            longitud: '',
        });
        this.dialogVisible = true;
    }

    edit(row: Ubicacion) {
        this.editingId = row.id ?? null;
        this.form.patchValue({
            direccion: row.direccion || '',
            latitud: row.latitud ?? '',
            longitud: row.longitud ?? '',
        });
        this.dialogVisible = true;
    }

    closeDialog() {
        this.dialogVisible = false;
    }

    save() {
        if (this.form.invalid) return;

        const payload: any = {
            direccion: (this.form.value['direccion'] || '').trim() || null,
            latitud: this.form.value['latitud'] !== '' ? Number(this.form.value['latitud']) : null,
            longitud: this.form.value['longitud'] !== '' ? Number(this.form.value['longitud']) : null,
        };

        if (this.editingId) {
            this.http.put<Ubicacion>(`${this.baseUrl}${this.editingId}/`, payload).subscribe({
                next: () => {
                    this.dialogVisible = false;
                    this.loadUbicaciones();
                },
                error: err => console.error('Error actualizando ubicación', err)
            });
        } else {
            this.http.post<Ubicacion>(this.baseUrl, payload).subscribe({
                next: () => {
                    this.dialogVisible = false;
                    this.loadUbicaciones();
                },
                error: err => console.error('Error creando ubicación', err)
            });
        }
    }

    openDeleteConfirm(row: Ubicacion) {
        if (!row.id) return;
        this.ubicacionToDelete = row;
        this.deleteError = '';
        this.confirmVisible = true;
    }

    cancelDelete() {
        this.confirmVisible = false;
        this.ubicacionToDelete = null;
        this.deleteError = '';
    }

    confirmDelete() {
        if (!this.ubicacionToDelete?.id) return;

        this.http.delete(`${this.baseUrl}${this.ubicacionToDelete.id}/`).subscribe({
            next: () => {
                this.confirmVisible = false;
                this.ubicacionToDelete = null;
                this.deleteError = '';
                this.loadUbicaciones();
            },
            error: err => {
                console.error('Error eliminando ubicación', err);
                this.deleteError = 'Ocurrió un error al eliminar la ubicación.';
            }
        });
    }
}
