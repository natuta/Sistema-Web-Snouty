import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { DialogModule } from 'primeng/dialog';
import { SelectModule } from 'primeng/select';
import { CheckboxModule } from 'primeng/checkbox';
import {
    CartillaMedica,
    Mascota,
    HistorialMedico,
    ActitudClinica,
    CondicionCorporal,
    EstadoDeshidratacion,
} from './snouty.models';

@Component({
    selector: 'app-snouty-cartillas',
    standalone: true,
    imports: [
        CommonModule,
        ReactiveFormsModule,
        TableModule,
        ButtonModule,
        InputTextModule,
        DialogModule,
        SelectModule,
        CheckboxModule
    ],
    styles: [
        `
        .snouty-form-2col {
            display: flex;
            flex-direction: row;
            gap: 1.25rem;
            align-items: flex-start;
            width: 100%;
            max-width: 640px;      /* ancho tope del formulario */
            margin: 0 auto;        /* centrado */
        }

        .snouty-col {
            flex: 1 1 0;
            min-width: 0;
            display: flex;
            flex-direction: column;
            gap: 0.75rem;
        }

        .snouty-field label {
            display: block;
            margin-bottom: 0.25rem;
        }

        .snouty-field small.block {
            font-size: 0.78rem;
        }

        /* Grid solo para la sección Mucosas: 3 filas x 2 columnas */
        .mucosa-grid {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            column-gap: 0.75rem;
            row-gap: 0.5rem;
            width: 100%;
        }

        .mucosa-item {
            display: flex;
            flex-direction: column;
        }

        @media (max-width: 768px) {
            .snouty-form-2col {
                flex-direction: column;
                max-width: 100%;
            }
        }
        `
    ],
    template: `
    <div class="card">
        <div class="flex justify-content-between align-items-center mb-3">
            <h5 class="m-0">Cartillas Médicas</h5>
            <button
                pButton
                type="button"
                label="Nueva cartilla"
                icon="pi pi-plus"
                (click)="openNew()"
            ></button>
        </div>

        <p-table
            [value]="cartillas"
            [paginator]="true"
            [rows]="10"
            dataKey="id"
            [tableStyle]="{ 'min-width': '70rem' }"
        >
            <ng-template pTemplate="header">
                <tr>
                    <th style="width:5rem">ID</th>
                    <th>Mascota</th>
                    <th>Esterilizado</th>
                    <th>Actitud</th>
                    <th>Condición</th>
                    <th>Deshidratación</th>
                    <th>Fecha</th>
                    <th style="width:8rem">Acciones</th>
                </tr>
            </ng-template>
            <ng-template pTemplate="body" let-row>
                <tr>
                    <td>{{ row.id }}</td>
                    <td>{{ nombreMascota(row.mascota_id) }}</td>
                    <td>
                        <i
                            class="pi"
                            [ngClass]="row.esterilizado ? 'pi-check text-green-500' : 'pi-times text-red-500'"
                        ></i>
                    </td>
                    <td>{{ row.actitud || '-' }}</td>
                    <td>{{ row.condicion_corporal || '-' }}</td>
                    <td>{{ row.estado_deshidratacion || '-' }}</td>
                    <td>{{ row.fecha }}</td>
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

    <!-- FORM -->
    <p-dialog
        [(visible)]="dialogVisible"
        [modal]="true"
        [closable]="false"
        [draggable]="false"
        [breakpoints]="{ '1200px': '60vw', '960px': '75vw', '640px': '95vw' }"
        [style]="{ width: '55vw', maxWidth: '700px' }"
        [baseZIndex]="10000"
        [dismissableMask]="false"
        [header]="editingId ? 'Editar cartilla' : 'Nueva cartilla'"
    >
        <div style="width:100%; display:flex; justify-content:center;">
            <form [formGroup]="form" class="snouty-form-2col">
                <!-- COLUMNA IZQUIERDA -->
                <div class="snouty-col">
                    <!-- Mascota -->
                    <div class="snouty-field">
                        <label class="font-medium">Mascota *</label>
                        <p-select
                            [options]="mascotas"
                            optionLabel="nombre"
                            [optionValue]="'id'"
                            formControlName="mascota_id"
                            class="w-full"
                        ></p-select>
                    </div>

                    <!-- Historial médico -->
                    <div class="snouty-field">
                        <label class="font-medium">Historial médico</label>
                        <p-select
                            [options]="historiales"
                            optionLabel="id"
                            [optionValue]="'id'"
                            formControlName="historial_medico_id"
                            placeholder="(Opcional)"
                            class="w-full"
                        ></p-select>
                    </div>

                    <!-- Peso + Esterilizado -->
                    <div class="snouty-field">
                        <label class="font-medium">Peso y esterilización</label>
                        <div class="flex gap-3 align-items-center" style="width:100%;">
                            <div style="flex: 1;">
                                <small class="block mb-1">Peso (kg)</small>
                                <input
                                    pInputText
                                    type="number"
                                    step="0.1"
                                    min="0"
                                    formControlName="peso_kg"
                                    class="w-full"
                                />
                            </div>
                            <div style="flex: 1; display:flex; align-items:center; gap:0.5rem; margin-top:1.3rem;">
                                <p-checkbox
                                    formControlName="esterilizado"
                                    [binary]="true"
                                    inputId="esterilizado"
                                ></p-checkbox>
                                <label for="esterilizado" class="font-medium">Esterilizado</label>
                            </div>
                        </div>
                    </div>

                    <!-- Fecha -->
                    <div class="snouty-field">
                        <label class="font-medium">Fecha *</label>
                        <input
                            pInputText
                            type="date"
                            formControlName="fecha"
                            class="w-full"
                        />
                    </div>

                    <!-- Estado clínico (Actitud + Condición) -->
                    <div class="snouty-field">
                        <label class="font-medium">Estado clínico</label>
                        <div class="flex gap-3 mt-1" style="width:100%;">
                            <div style="flex: 1;">
                                <small class="block mb-1">Actitud</small>
                                <p-select
                                    [options]="actitudOptions"
                                    optionLabel="label"
                                    optionValue="value"
                                    formControlName="actitud"
                                    class="w-full"
                                    placeholder="(Opcional)"
                                ></p-select>
                            </div>
                            <div style="flex: 1;">
                                <small class="block mb-1">Condición</small>
                                <p-select
                                    [options]="condicionOptions"
                                    optionLabel="label"
                                    optionValue="value"
                                    formControlName="condicion_corporal"
                                    class="w-full"
                                    placeholder="(Opcional)"
                                ></p-select>
                            </div>
                        </div>
                    </div>

                    <!-- Signos vitales -->
                    <div class="snouty-field">
                        <label class="font-medium">Signos vitales</label>
                        <div class="flex gap-2" style="width: 100%;">
                            <div style="flex: 1;">
                                <small class="block mb-1">Temp (°C)</small>
                                <input
                                    pInputText
                                    type="number"
                                    step="0.1"
                                    formControlName="temperatura_c"
                                    class="w-full"
                                />
                            </div>
                            <div style="flex: 1;">
                                <small class="block mb-1">F. cardíaca (lpm)</small>
                                <input
                                    pInputText
                                    type="number"
                                    min="0"
                                    formControlName="frec_cardiaca_lpm"
                                    class="w-full"
                                />
                            </div>
                            <div style="flex: 1;">
                                <small class="block mb-1">F. respiratoria (rpm)</small>
                                <input
                                    pInputText
                                    type="number"
                                    min="0"
                                    formControlName="frec_respiratoria_rpm"
                                    class="w-full"
                                />
                            </div>
                        </div>
                    </div>
                </div>

                <!-- COLUMNA DERECHA -->
                <div class="snouty-col">
                    <!-- Enfermedades anteriores -->
                    <div class="snouty-field">
                        <label class="font-medium">Enfermedades anteriores</label>
                        <input
                            pInputText
                            formControlName="enfermedades_anteriores"
                            class="w-full"
                        />
                    </div>

                    <!-- Alergias -->
                     <div class="snouty-field">
                        <label class="font-medium">Alergias</label>
                        <input
                            pInputText
                            formControlName="alergias"
                            class="w-full"
                        />
                    </div>

                    <!-- Deshidratación -->
                    <div class="snouty-field">
                        <label class="font-medium">Deshidratación</label>
                        <p-select
                            [options]="deshidratacionOptions"
                            optionLabel="label"
                            optionValue="value"
                            formControlName="estado_deshidratacion"
                            class="w-full"
                            placeholder="(Opcional)"
                        ></p-select>
                    </div>

                    <!-- Mucosas con GRID: 3 filas x 2 columnas -->
                    <div class="snouty-field">
                        <label class="font-medium">Mucosas</label>
                        <div class="mucosa-grid">
                            <!-- Fila 1: Oral / conjuntival - Piel -->
                            <div class="mucosa-item">
                                <small class="block mb-1">Oral / conjuntival</small>
                                <p-select
                                    [options]="mucosaEstadoOptions"
                                    optionLabel="label"
                                    optionValue="value"
                                    formControlName="mucosa_oral_conjuntival"
                                    class="w-full"
                                    placeholder="Seleccione"
                                ></p-select>
                            </div>
                            <div class="mucosa-item">
                                <small class="block mb-1">Piel</small>
                                <p-select
                                    [options]="mucosaEstadoOptions"
                                    optionLabel="label"
                                    optionValue="value"
                                    formControlName="mucosa_piel"
                                    class="w-full"
                                    placeholder="Seleccione"
                                ></p-select>
                            </div>

                            <!-- Fila 2: Íntima - Rectal -->
                            <div class="mucosa-item">
                                <small class="block mb-1">Íntima</small>
                                <p-select
                                    [options]="mucosaEstadoOptions"
                                    optionLabel="label"
                                    optionValue="value"
                                    formControlName="mucosa_intima"
                                    class="w-full"
                                    placeholder="Seleccione"
                                ></p-select>
                            </div>
                            <div class="mucosa-item">
                                <small class="block mb-1">Rectal</small>
                                <p-select
                                    [options]="mucosaEstadoOptions"
                                    optionLabel="label"
                                    optionValue="value"
                                    formControlName="mucosa_rectal"
                                    class="w-full"
                                    placeholder="Seleccione"
                                ></p-select>
                            </div>

                            <!-- Fila 3: Ojos - Nódulos -->
                            <div class="mucosa-item">
                                <small class="block mb-1">Ojos</small>
                                <p-select
                                    [options]="mucosaEstadoOptions"
                                    optionLabel="label"
                                    optionValue="value"
                                    formControlName="mucosa_ojos"
                                    class="w-full"
                                    placeholder="Seleccione"
                                ></p-select>
                            </div>
                            <div class="mucosa-item">
                                <small class="block mb-1">Nódulos</small>
                                <p-select
                                    [options]="mucosaEstadoOptions"
                                    optionLabel="label"
                                    optionValue="value"
                                    formControlName="mucosa_nodulos"
                                    class="w-full"
                                    placeholder="Seleccione"
                                ></p-select>
                            </div>
                        </div>
                    </div>

                    <!-- Locomoción -->
                    <div class="snouty-field">
                        <label class="font-medium">Locomoción</label>
                        <input
                            pInputText
                            formControlName="locomocion"
                            class="w-full"
                        />
                    </div>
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
                [disabled]="form.invalid"
                type="button"
            ></button>
        </div>
    </p-dialog>

    <!-- CONFIRM -->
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
                ¿Seguro que desea eliminar la cartilla<br>
                <strong>#{{ cartillaToDelete?.id }}</strong>?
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
export class SnoutyCartillasPage implements OnInit {
    cartillas: CartillaMedica[] = [];
    mascotas: Mascota[] = [];
    historiales: HistorialMedico[] = [];

    form: FormGroup;
    dialogVisible = false;
    editingId: number | null = null;

    confirmVisible = false;
    cartillaToDelete: CartillaMedica | null = null;
    deleteError = '';

    private baseCartillas = 'http://127.0.0.1:8000/api/cartillas-medicas/';
    private baseMascotas = 'http://127.0.0.1:8000/api/mascotas/';
    private baseHistoriales = 'http://127.0.0.1:8000/api/historiales-medicos/';

    actitudOptions = [
        { label: 'Asténico', value: 'ASTENICO' as ActitudClinica },
        { label: 'Apoplético', value: 'APOPLETICO' as ActitudClinica },
        { label: 'Linfático', value: 'LINFATICO' as ActitudClinica },
    ];

    condicionOptions = [
        { label: 'Obeso', value: 'OBESO' as CondicionCorporal },
        { label: 'Normal', value: 'NORMAL' as CondicionCorporal },
        { label: 'Delgado', value: 'DELGADO' as CondicionCorporal },
        { label: 'Caquéctico', value: 'CAQUECTICO' as CondicionCorporal },
    ];

    deshidratacionOptions = [
        { label: 'Normal', value: 'NORMAL' as EstadoDeshidratacion },
        { label: 'Al 5%', value: '5' as EstadoDeshidratacion },
        { label: 'Al 6-7%', value: '6-7' as EstadoDeshidratacion },
        { label: 'Al 8-9%', value: '8-9' as EstadoDeshidratacion },
        { label: 'Más del 10%', value: '10+' as EstadoDeshidratacion },
    ];

    mucosaEstadoOptions = [
        { label: 'Normal', value: 'Normal' },
        { label: 'Anormal', value: 'Anormal' },
    ];

    constructor(private http: HttpClient, private fb: FormBuilder) {
        this.form = this.fb.group({
            mascota_id: [null, Validators.required],
            historial_medico_id: [null],
            esterilizado: [false],
            enfermedades_anteriores: [''],
            actitud: [null],
            alergias: [''],
            condicion_corporal: [null],
            peso_kg: [null],
            estado_deshidratacion: [null],

            mucosa_oral_conjuntival: [''],
            mucosa_intima: [''],
            mucosa_rectal: [''],
            mucosa_ojos: [''],
            mucosa_nodulos: [''],
            mucosa_piel: [''],

            locomocion: [''],
            temperatura_c: [null],
            frec_cardiaca_lpm: [null],
            frec_respiratoria_rpm: [null],
            fecha: ['', Validators.required],
        });
    }

    ngOnInit(): void {
        this.loadMascotas();
        this.loadHistoriales();
        this.loadCartillas();
    }

    private toNullableNumber(value: any): number | null {
        return value === null || value === undefined || value === '' ? null : Number(value);
    }

    private getTodayISO(): string {
        const today = new Date();
        const y = today.getFullYear();
        const m = String(today.getMonth() + 1).padStart(2, '0');
        const d = String(today.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    }

    loadMascotas() {
        this.http.get<Mascota[]>(this.baseMascotas).subscribe({
            next: data => (this.mascotas = data),
            error: err => console.error('Error cargando mascotas', err)
        });
    }

    loadHistoriales() {
        this.http.get<HistorialMedico[]>(this.baseHistoriales).subscribe({
            next: data => (this.historiales = data),
            error: err => console.error('Error cargando historiales', err)
        });
    }

    loadCartillas() {
        this.http.get<CartillaMedica[]>(this.baseCartillas).subscribe({
            next: data => (this.cartillas = data),
            error: err => console.error('Error cargando cartillas', err)
        });
    }

    nombreMascota(id: number): string {
        const m = this.mascotas.find(x => x.id === id);
        return m ? m.nombre : `Mascota #${id}`;
    }

    openNew() {
        this.editingId = null;
        this.form.reset({
            mascota_id: null,
            historial_medico_id: null,
            esterilizado: false,
            enfermedades_anteriores: '',
            actitud: null,
            alergias: '',
            condicion_corporal: null,
            peso_kg: null,
            estado_deshidratacion: null,
            mucosa_oral_conjuntival: '',
            mucosa_intima: '',
            mucosa_rectal: '',
            mucosa_ojos: '',
            mucosa_nodulos: '',
            mucosa_piel: '',
            locomocion: '',
            temperatura_c: null,
            frec_cardiaca_lpm: null,
            frec_respiratoria_rpm: null,
            fecha: this.getTodayISO(),   // fecha de hoy
        });
        this.dialogVisible = true;
    }

    edit(row: CartillaMedica) {
        this.editingId = row.id ?? null;
        this.form.patchValue({
            mascota_id: row.mascota_id,
            historial_medico_id: row.historial_medico_id ?? null,
            esterilizado: row.esterilizado,
            enfermedades_anteriores: row.enfermedades_anteriores || '',
            actitud: row.actitud || null,
            alergias: row.alergias || '',
            condicion_corporal: row.condicion_corporal || null,
            peso_kg: row.peso_kg ?? null,
            estado_deshidratacion: row.estado_deshidratacion || null,
            mucosa_oral_conjuntival: row.mucosa_oral_conjuntival || '',
            mucosa_intima: row.mucosa_intima || '',
            mucosa_rectal: row.mucosa_rectal || '',
            mucosa_ojos: row.mucosa_ojos || '',
            mucosa_nodulos: row.mucosa_nodulos || '',
            mucosa_piel: row.mucosa_piel || '',
            locomocion: row.locomocion || '',
            temperatura_c: row.temperatura_c ?? null,
            frec_cardiaca_lpm: row.frec_cardiaca_lpm ?? null,
            frec_respiratoria_rpm: row.frec_respiratoria_rpm ?? null,
            fecha: row.fecha,
        });
        this.dialogVisible = true;
    }

    closeDialog() {
        this.dialogVisible = false;
    }

    save() {
        if (this.form.invalid) {
            console.warn('Formulario inválido', this.form.value);
            return;
        }

        const v = this.form.value;

        const payload: CartillaMedica = {
            mascota_id: v['mascota_id'],
            historial_medico_id: v['historial_medico_id'] || null,
            esterilizado: !!v['esterilizado'],
            enfermedades_anteriores: v['enfermedades_anteriores']?.trim() || null,
            actitud: v['actitud'] || null,
            alergias: v['alergias']?.trim() || null,
            condicion_corporal: v['condicion_corporal'] || null,
            peso_kg: this.toNullableNumber(v['peso_kg']),
            estado_deshidratacion: v['estado_deshidratacion'] || null,

            mucosa_oral_conjuntival: v['mucosa_oral_conjuntival']?.trim() || null,
            mucosa_intima: v['mucosa_intima']?.trim() || null,
            mucosa_rectal: v['mucosa_rectal']?.trim() || null,
            mucosa_ojos: v['mucosa_ojos']?.trim() || null,
            mucosa_nodulos: v['mucosa_nodulos']?.trim() || null,
            mucosa_piel: v['mucosa_piel']?.trim() || null,

            locomocion: v['locomocion']?.trim() || null,
            temperatura_c: this.toNullableNumber(v['temperatura_c']),
            frec_cardiaca_lpm: this.toNullableNumber(v['frec_cardiaca_lpm']),
            frec_respiratoria_rpm: this.toNullableNumber(v['frec_respiratoria_rpm']),
            fecha: v['fecha'],
        };

        console.log('Payload cartilla a enviar:', payload);

        if (this.editingId) {
            this.http.put<CartillaMedica>(`${this.baseCartillas}${this.editingId}/`, payload).subscribe({
                next: () => {
                    this.dialogVisible = false;
                    this.loadCartillas();
                },
                error: err => {
                    console.error('Error actualizando cartilla', err.error || err);
                    alert('Error actualizando cartilla:\n' + JSON.stringify(err.error));
                }
            });
        } else {
            this.http.post<CartillaMedica>(this.baseCartillas, payload).subscribe({
                next: () => {
                    this.dialogVisible = false;
                    this.loadCartillas();
                },
                error: err => {
                    console.error('Error creando cartilla', err.error || err);
                    alert('Error creando cartilla:\n' + JSON.stringify(err.error));
                }
            });
        }
    }

    openDeleteConfirm(row: CartillaMedica) {
        if (!row.id) return;
        this.cartillaToDelete = row;
        this.deleteError = '';
        this.confirmVisible = true;
    }

    cancelDelete() {
        this.confirmVisible = false;
        this.cartillaToDelete = null;
        this.deleteError = '';
    }

    confirmDelete() {
        if (!this.cartillaToDelete?.id) return;

        this.http.delete(`${this.baseCartillas}${this.cartillaToDelete.id}/`).subscribe({
            next: () => {
                this.confirmVisible = false;
                this.cartillaToDelete = null;
                this.deleteError = '';
                this.loadCartillas();
            },
            error: err => {
                console.error('Error eliminando cartilla', err);
                this.deleteError = 'Ocurrió un error al eliminar la cartilla.';
            }
        });
    }
}
