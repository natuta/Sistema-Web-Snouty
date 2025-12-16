import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { HttpClient } from '@angular/common/http';

import { forkJoin, of, EMPTY, Observable } from 'rxjs';
import { catchError, finalize, map, expand, reduce } from 'rxjs/operators';

import { MascotaService, MascotaCard } from '../service/mascota.service';

// PrimeNG
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { AutoCompleteModule } from 'primeng/autocomplete';
import { RadioButtonModule } from 'primeng/radiobutton';
import { DialogModule } from 'primeng/dialog';
import { RippleModule } from 'primeng/ripple';

const API_URL = 'http://localhost:8000/api';

type CartillaLite = { id?: number; mascota_id?: number; fecha?: string; peso_kg?: number | null };
type FotoMascotaLite = { id?: number; mascota_id?: number; fecha?: string; imagen_url?: string | null; s3_url?: string | null };

type EspecieLite = { id: number; nombre?: string };
type RazaLite = { id: number; nombre?: string; especie_id?: number };
type UbicacionLite = { id: number; nombre?: string };

// ✅ para sacar el tutor (nombre completo)
type PerfilTutorLite = { id: number; usuario_id?: number; usuario?: any };
type UsuarioLite = { id: number; first_name?: string; last_name?: string; nombres?: string; apellidos?: string; apellido_paterno?: string; apellido_materno?: string; username?: string; email?: string };

@Component({
  selector: 'app-mascotas-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    ButtonModule,
    InputTextModule,
    AutoCompleteModule,
    RadioButtonModule,
    DialogModule,
    RippleModule,
  ],
  template: `
    <div class="mascotas-container">

      <div class="card mascotas-search-card shadow-2">
        <div class="text-center mb-3">
          <h2 class="m-0">Mascotas activas para adopción</h2>
        </div>

        <div class="mascotas-search-row">
          <div class="mascotas-search-inline">
            <div class="mascotas-search-input">
              <p-autoComplete
                [(ngModel)]="filtroTexto"
                [suggestions]="sugerencias"
                (completeMethod)="buscarSugerencias($event)"
                (ngModelChange)="aplicarFiltros()"
                placeholder="Buscar por nombre, raza, especie, sexo o tamaño"
                [minLength]="0"
                [delay]="200"
                [showClear]="true"
                class="w-full"
              ></p-autoComplete>
            </div>

            <button
              pButton icon="pi pi-search"
              class="p-button-rounded p-button-icon-only mascotas-search-icon-btn"
              (click)="aplicarFiltros()"
              aria-label="Buscar"
            ></button>
          </div>
        </div>

        <div class="mascotas-filtros-panel">
          <div class="filtro-grupo">
            <div class="filtro-titulo">Sexo</div>
            <div class="filtro-opciones">
              <div class="opt-item">
                <p-radioButton inputId="sexoTodos" name="sexo" value="TODOS"
                  [(ngModel)]="filtroSexo" (ngModelChange)="aplicarFiltros()"></p-radioButton>
                <label for="sexoTodos">Todos</label>
              </div>
              <div class="opt-item">
                <p-radioButton inputId="sexoM" name="sexo" value="M"
                  [(ngModel)]="filtroSexo" (ngModelChange)="aplicarFiltros()"></p-radioButton>
                <label for="sexoM">Macho</label>
              </div>
              <div class="opt-item">
                <p-radioButton inputId="sexoF" name="sexo" value="F"
                  [(ngModel)]="filtroSexo" (ngModelChange)="aplicarFiltros()"></p-radioButton>
                <label for="sexoF">Hembra</label>
              </div>
            </div>
          </div>

          <div class="filtro-grupo">
            <div class="filtro-titulo">Tamaño (por peso)</div>
            <div class="filtro-opciones">
              <div class="opt-item">
                <p-radioButton inputId="tamTodos" name="tamano" value="TODOS"
                  [(ngModel)]="filtroTamano" (ngModelChange)="aplicarFiltros()"></p-radioButton>
                <label for="tamTodos">Todos</label>
              </div>
              <div class="opt-item">
                <p-radioButton inputId="tamChico" name="tamano" value="CHICO"
                  [(ngModel)]="filtroTamano" (ngModelChange)="aplicarFiltros()"></p-radioButton>
                <label for="tamChico">Pequeño</label>
              </div>
              <div class="opt-item">
                <p-radioButton inputId="tamMediano" name="tamano" value="MEDIANO"
                  [(ngModel)]="filtroTamano" (ngModelChange)="aplicarFiltros()"></p-radioButton>
                <label for="tamMediano">Mediano</label>
              </div>
              <div class="opt-item">
                <p-radioButton inputId="tamGrande" name="tamano" value="GRANDE"
                  [(ngModel)]="filtroTamano" (ngModelChange)="aplicarFiltros()"></p-radioButton>
                <label for="tamGrande">Grande</label>
              </div>
            </div>
          </div>

          <div class="filtro-grupo">
            <div class="filtro-titulo">Edad</div>
            <div class="filtro-opciones">
              <div class="opt-item">
                <p-radioButton inputId="edadTodos" name="edad" value="TODOS"
                  [(ngModel)]="filtroEdad" (ngModelChange)="aplicarFiltros()"></p-radioButton>
                <label for="edadTodos">Todas</label>
              </div>
              <div class="opt-item">
                <p-radioButton inputId="edad0_12" name="edad" value="0_12"
                  [(ngModel)]="filtroEdad" (ngModelChange)="aplicarFiltros()"></p-radioButton>
                <label for="edad0_12">0 a 12 meses</label>
              </div>
              <div class="opt-item">
                <p-radioButton inputId="edad1_3" name="edad" value="1_3"
                  [(ngModel)]="filtroEdad" (ngModelChange)="aplicarFiltros()"></p-radioButton>
                <label for="edad1_3">1 a 3 años</label>
              </div>
              <div class="opt-item">
                <p-radioButton inputId="edad3mas" name="edad" value="3_MAS"
                  [(ngModel)]="filtroEdad" (ngModelChange)="aplicarFiltros()"></p-radioButton>
                <label for="edad3mas">3 en adelante</label>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="card mascotas-grid-card">
        <div *ngIf="loading" class="text-center py-4">Cargando mascotas...</div>

        <div *ngIf="!loading && mascotasFiltradas.length === 0" class="text-center py-4">
          No se encontraron mascotas.
        </div>

        <!-- ✅ CARD: SOLO FOTO + NOMBRE + BOTÓN VER DETALLE -->
        <div class="pets-grid" *ngIf="!loading && mascotasPagina.length > 0">
          <div class="pet-card" *ngFor="let mascota of mascotasPagina; trackBy: trackByMascotaId">

            <ng-container *ngIf="hasFoto(mascota); else blankImg">
              <img
                [src]="getFotoMascota(mascota)"
                [alt]="mascota.nombre"
                class="pet-img"
                loading="lazy"
                (error)="onImgError($event, mascota?.id)"
              />
            </ng-container>

            <ng-template #blankImg>
              <div class="pet-img blank"></div>
            </ng-template>

            <div class="pet-body">
              <div class="pet-name">{{ mascota.nombre }}</div>

              <button
                pButton
                icon="pi pi-eye"
                label="Ver detalle"
                class="p-button-sm"
                (click)="onClickMascota(mascota)">
              </button>
            </div>
          </div>
        </div>

        <div class="mascotas-pagination" *ngIf="!loading && totalPaginas > 1">
          <button pButton icon="pi pi-chevron-left" class="p-button-rounded"
            (click)="paginaAnterior()" [disabled]="paginaActual === 1"></button>
          <span>Página {{ paginaActual }} de {{ totalPaginas }}</span>
          <button pButton icon="pi pi-chevron-right" class="p-button-rounded"
            (click)="paginaSiguiente()" [disabled]="paginaActual === totalPaginas"></button>
        </div>
      </div>

      <!-- ✅ DETALLE: AQUÍ SE VE TODO -->
      <p-dialog [(visible)]="mostrarModal" [modal]="true"
                [style]="{ width: '820px' }"
                [breakpoints]="{ '960px': '92vw', '640px': '96vw' }"
                (onHide)="cerrarModal()">

        <ng-template pTemplate="header">
          <div class="dlg-header">
            <div class="dlg-title">{{ selectedMascota?.nombre }}</div>
            <div class="dlg-sub">
              {{ getEspecieNombre(selectedMascota) }} • {{ getRazaNombre(selectedMascota) }}
            </div>
          </div>
        </ng-template>

        <div *ngIf="selectedMascota" class="dlg-body">
          <div class="dlg-left">
            <ng-container *ngIf="hasFoto(selectedMascota); else blankDetailImg">
              <img
                [src]="getFotoMascota(selectedMascota)"
                [alt]="selectedMascota.nombre"
                class="dlg-img"
                (error)="onImgError($event, selectedMascota.id)"
              />
            </ng-container>

            <ng-template #blankDetailImg>
              <div class="dlg-img blank"></div>
            </ng-template>

            <div class="dlg-chips">
              <span class="chip">{{ getSexoLabel(selectedMascota) }}</span>
              <span class="chip">{{ getEdadLabel(selectedMascota) }}</span>
              <span class="chip">{{ getEstadoLabel(selectedMascota) }}</span>
            </div>

            <div class="dlg-tutor">
              <div class="k">Tutor</div>
              <div class="v">{{ getTutorNombreCompleto(selectedMascota) }}</div>
            </div>
          </div>

          <div class="dlg-right">
            <div class="info-grid">
              <div class="info-item">
                <div class="k">Especie</div>
                <div class="v">{{ getEspecieNombre(selectedMascota) }}</div>
              </div>

              <div class="info-item">
                <div class="k">Raza</div>
                <div class="v">{{ getRazaNombre(selectedMascota) }}</div>
              </div>

              <div class="info-item">
                <div class="k">Ubicación</div>
                <div class="v">{{ getUbicacionNombre(selectedMascota) }}</div>
              </div>

              <div class="info-item">
                <div class="k">Color</div>
                <div class="v">{{ selectedMascota.color || '—' }}</div>
              </div>

              <div class="info-item">
                <div class="k">Tamaño (cm)</div>
                <div class="v">{{ selectedMascota.tamano_cm ?? '—' }}</div>
              </div>

              <div class="info-item">
                <div class="k">Fecha registro</div>
                <div class="v">{{ formatFecha(selectedMascota.fecha_registro) }}</div>
              </div>
            </div>

            <div class="desc-box">
              <div class="k">Descripción</div>
              <div class="desc">{{ selectedMascota.descripcion || 'Sin descripción.' }}</div>
            </div>
          </div>
        </div>

        <ng-template pTemplate="footer">
          <button pButton label="Cerrar" class="p-button-secondary p-button-text"
            (click)="cerrarModal()"></button>

          <button pButton icon="pi pi-heart" label="Adoptar"
            class="p-button-success"
            [disabled]="!selectedMascota"
            (click)="selectedMascota && irASolicitudAdopcion(selectedMascota)">
          </button>
        </ng-template>
      </p-dialog>

    </div>
  `,
  styles: [`
    .mascotas-container { max-width: 1100px; margin: 1rem auto; display: flex; flex-direction: column; gap: 1.5rem; }

    .mascotas-search-card, .mascotas-grid-card {
      border: none !important;
      border-radius: 18px !important;
      padding: 1.5rem;
      box-shadow: 0 5px 20px rgba(0,0,0,0.08);
      background: #ffffff;
    }

    .mascotas-search-row { display: flex; justify-content: center; width: 100%; }
    .mascotas-search-inline { display: flex; align-items: center; width: 100%; max-width: 980px; }
    .mascotas-search-input { flex: 1; }
    :host ::ng-deep .mascotas-search-input .p-autocomplete,
    :host ::ng-deep .mascotas-search-input .p-autocomplete-input { width: 100% !important; }
    :host ::ng-deep .mascotas-search-input input { width: 100% !important; height: 46px !important; font-size: 1rem !important; border-radius: 12px !important; }
    .mascotas-search-icon-btn { width: 52px; height: 46px; margin-left: .5rem; border-radius: 12px !important; }

    .mascotas-filtros-panel { margin-top: 1rem; display: flex; flex-wrap: wrap; gap: 1.5rem; justify-content: center; }
    .filtro-grupo { min-width: 220px; padding: 0.75rem 1rem; border-radius: 12px; background: #f8f9fa; box-shadow: 0 2px 6px rgba(0,0,0,0.03); }
    .filtro-titulo { font-weight: 600; margin-bottom: 0.4rem; font-size: 0.95rem; }
    .opt-item { display:flex; align-items:center; gap:.5rem; margin:.25rem 0; }

    .pets-grid { margin-top: 1rem; display: grid; grid-template-columns: repeat(3, minmax(240px, 1fr)); gap: 1.5rem; }
    @media (max-width: 992px) { .pets-grid { grid-template-columns: repeat(2, minmax(230px, 1fr)); } }
    @media (max-width: 768px) { .pets-grid { grid-template-columns: 1fr; } }

    /* ✅ CARDS IGUALES */
    .pet-card {
      width: 100%;
      max-width: 320px;
      height: 320px;
      margin: 0 auto;

      border-radius: 18px;
      overflow: hidden;
      background: #fff;
      box-shadow: 0 4px 16px rgba(0,0,0,0.12);

      display: flex;
      flex-direction: column;
    }

    /* ✅ FOTO AJUSTADA AL CARD */
    .pet-img {
      width: 100%;
      height: 210px;
      object-fit: cover;
      display: block;
      background: #ffffff;
      flex: 0 0 auto;
    }
    .pet-img.blank { background: #ffffff; }

    .pet-body {
      flex: 1 1 auto;
      padding: 12px;
      text-align: center;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 10px;
    }
    .pet-name { font-weight: 800; font-size: 1.05rem; }

    .mascotas-pagination { display: flex; justify-content: center; align-items: center; gap: 1rem; margin-top: 1rem; }

    /* ===== MODAL DETALLE ===== */
    .dlg-header { display:flex; flex-direction: column; gap: 2px; }
    .dlg-title { font-weight: 900; font-size: 1.15rem; line-height: 1.2; }
    .dlg-sub { font-size: .92rem; opacity: .75; }

    .dlg-body { display: grid; grid-template-columns: 320px 1fr; gap: 16px; padding-top: 6px; }
    @media (max-width: 860px) { .dlg-body { grid-template-columns: 1fr; } }

    .dlg-img {
      width: 100%;
      height: 280px;
      border-radius: 14px;
      object-fit: cover;
      background: #ffffff;
      display: block;
    }
    .dlg-img.blank { background: #ffffff; }

    .dlg-chips { margin-top: 10px; display:flex; gap: 8px; flex-wrap: wrap; }
    .chip { font-size: .78rem; padding: 5px 10px; border-radius: 999px; background: #eef2ff; }

    .dlg-tutor { margin-top: 12px; background: #f8f9fa; border-radius: 12px; padding: 10px 12px; }
    .k { font-weight: 800; font-size: .85rem; opacity: .85; }
    .v { margin-top: 4px; font-size: .98rem; }

    .info-grid { display: grid; grid-template-columns: repeat(2, minmax(180px, 1fr)); gap: 12px; }
    @media (max-width: 560px) { .info-grid { grid-template-columns: 1fr; } }

    .info-item { background: #f8f9fa; border-radius: 12px; padding: 10px 12px; }

    .desc-box { margin-top: 12px; background: #f8f9fa; border-radius: 12px; padding: 10px 12px; }
    .desc { margin-top: 6px; line-height: 1.35; opacity: .9; }
  `]
})
export class MascotasDashboard implements OnInit {
  mascotas: MascotaCard[] = [];
  mascotasFiltradas: MascotaCard[] = [];
  mascotasPagina: MascotaCard[] = [];

  filtroTexto = '';
  sugerencias: string[] = [];

  filtroSexo: 'TODOS' | 'M' | 'F' = 'TODOS';
  filtroTamano: 'TODOS' | 'CHICO' | 'MEDIANO' | 'GRANDE' = 'TODOS';
  filtroEdad: 'TODOS' | '0_12' | '1_3' | '3_MAS' = 'TODOS';

  selectedMascota: MascotaCard | null = null;
  mostrarModal = false;

  pageSize = 6;
  paginaActual = 1;
  totalPaginas = 1;

  loading = false;

  private fotoByMascotaId = new Map<number, string>();
  private pesoByMascotaId = new Map<number, number>();
  private failedFotoIds = new Set<number>();

  private especieNombreById = new Map<number, string>();
  private razaNombreById = new Map<number, string>();
  private ubicacionNombreById = new Map<number, string>();

  // ✅ tutorId -> usuarioId -> nombre completo
  private tutorUsuarioIdByTutorId = new Map<number, number>();
  private usuarioNombreById = new Map<number, string>();

  constructor(
    private mascotaService: MascotaService,
    private http: HttpClient,
    private router: Router
  ) {}

  trackByMascotaId = (index: number, m: MascotaCard) => (m?.id ?? index);

  ngOnInit(): void {
    this.loading = true;

    this.mascotaService.getMascotasDisponibles().subscribe({
      next: (data) => {
        this.mascotas = data || [];

        forkJoin({
          fotos: this.fetchAll<FotoMascotaLite>(`${API_URL}/fotos-mascota/?page_size=2000`),
          cartillas: this.fetchAll<CartillaLite>(`${API_URL}/cartillas-medicas/?page_size=2000`),
          especies: this.fetchAll<EspecieLite>(`${API_URL}/especies/?page_size=2000`),
          razas: this.fetchAll<RazaLite>(`${API_URL}/razas/?page_size=5000`),
          ubicaciones: this.fetchAll<UbicacionLite>(`${API_URL}/ubicaciones/?page_size=5000`),
          perfilesTutor: this.fetchAll<PerfilTutorLite>(`${API_URL}/perfiles-tutor/?page_size=5000`),
          usuarios: this.fetchAll<UsuarioLite>(`${API_URL}/usuarios/?page_size=5000`),
        })
          .pipe(finalize(() => (this.loading = false)))
          .subscribe(({ fotos, cartillas, especies, razas, ubicaciones, perfilesTutor, usuarios }) => {
            this.buildFotoMap(fotos);
            this.buildPesoMap(cartillas);
            this.buildCatalogos(especies, razas, ubicaciones);
            this.buildTutorMaps(perfilesTutor, usuarios);
            this.aplicarFiltros();
          });
      },
      error: () => (this.loading = false),
    });
  }

  // ✅ trae TODO si hay {results,next}
  private fetchAll<T>(url: string): Observable<T[]> {
    return this.http.get<any>(url).pipe(
      expand(resp => resp?.next ? this.http.get<any>(resp.next) : EMPTY),
      map(resp => (resp?.results ?? resp ?? []) as T[]),
      reduce((acc, cur) => acc.concat(cur), [] as T[]),
      catchError(() => of([] as T[]))
    );
  }

  private safeUrl(raw: any): string {
    const u = String(raw || '').trim();
    if (!u) return '';
    try { return encodeURI(u); } catch { return u; }
  }

  private buildFotoMap(fotos: FotoMascotaLite[]): void {
    this.fotoByMascotaId.clear();
    this.failedFotoIds.clear();

    const best = new Map<number, FotoMascotaLite>();

    for (const f of fotos || []) {
      const mid = f?.mascota_id;
      if (mid === undefined || mid === null) continue;

      const url = this.safeUrl(f.imagen_url || f.s3_url);
      if (!url) continue;

      const prev = best.get(mid);
      if (!prev) { best.set(mid, f); continue; }

      const fa = String(prev.fecha || '');
      const fb = String(f.fecha || '');
      const cmp = fb.localeCompare(fa);
      if (cmp > 0) best.set(mid, f);
      else if (cmp === 0 && Number(f.id || 0) > Number(prev.id || 0)) best.set(mid, f);
    }

    best.forEach((f, mid) => {
      const url = this.safeUrl(f.imagen_url || f.s3_url);
      if (url) this.fotoByMascotaId.set(mid, url);
    });
  }

  private buildPesoMap(cartillas: CartillaLite[]): void {
    this.pesoByMascotaId.clear();

    const last = new Map<number, CartillaLite>();

    for (const c of cartillas || []) {
      const mid = c?.mascota_id;
      if (mid === undefined || mid === null) continue;

      const prev = last.get(mid);
      if (!prev) { last.set(mid, c); continue; }

      const fa = String(prev.fecha || '');
      const fb = String(c.fecha || '');
      const cmp = fb.localeCompare(fa);
      if (cmp > 0) last.set(mid, c);
      else if (cmp === 0 && Number(c.id || 0) > Number(prev.id || 0)) last.set(mid, c);
    }

    last.forEach((c, mid) => {
      const peso = Number(c.peso_kg ?? 0);
      this.pesoByMascotaId.set(mid, Number.isFinite(peso) ? peso : 0);
    });
  }

  private buildCatalogos(especies: EspecieLite[], razas: RazaLite[], ubicaciones: UbicacionLite[]): void {
    this.especieNombreById.clear();
    this.razaNombreById.clear();
    this.ubicacionNombreById.clear();

    (especies || []).forEach(e => this.especieNombreById.set(e.id, String(e.nombre || '').trim()));
    (razas || []).forEach(r => this.razaNombreById.set(r.id, String(r.nombre || '').trim()));
    (ubicaciones || []).forEach(u => this.ubicacionNombreById.set(u.id, String(u.nombre || '').trim()));
  }

  private buildTutorMaps(perfilesTutor: PerfilTutorLite[], usuarios: UsuarioLite[]): void {
    this.tutorUsuarioIdByTutorId.clear();
    this.usuarioNombreById.clear();

    // usuarios: armar nombre completo
    for (const u of usuarios || []) {
      const id = Number((u as any).id || 0);
      if (!id) continue;

      const full =
        this.joinParts([
          (u as any).first_name,
          (u as any).last_name,
        ]) ||
        this.joinParts([
          (u as any).nombres,
          (u as any).apellido_paterno,
          (u as any).apellido_materno,
        ]) ||
        this.joinParts([
          (u as any).nombres,
          (u as any).apellidos,
        ]) ||
        String((u as any).username || (u as any).email || '').trim();

      if (full) this.usuarioNombreById.set(id, full);
    }

    // perfiles tutor: tutor.id -> usuario_id (o usuario.id)
    for (const t of perfilesTutor || []) {
      const tutorId = Number((t as any).id || 0);
      if (!tutorId) continue;

      const usuarioId =
        Number((t as any).usuario_id || 0) ||
        Number((t as any).usuario?.id || 0);

      if (usuarioId) this.tutorUsuarioIdByTutorId.set(tutorId, usuarioId);
    }
  }

  private joinParts(parts: any[]): string {
    return parts
      .map(x => String(x || '').trim())
      .filter(Boolean)
      .join(' ')
      .trim();
  }

  // ---------- IMÁGENES ----------
  hasFoto(m: MascotaCard | null): boolean {
    const id = m?.id;
    if (id === undefined || id === null) return false;
    if (this.failedFotoIds.has(id)) return false;
    return !!this.fotoByMascotaId.get(id);
  }

  getFotoMascota(m: MascotaCard | null): string {
    const id = m?.id;
    if (id === undefined || id === null) return '';
    if (this.failedFotoIds.has(id)) return '';
    return this.fotoByMascotaId.get(id) || '';
  }

  onImgError(ev: Event, mascotaId?: number): void {
    if (mascotaId !== undefined && mascotaId !== null) this.failedFotoIds.add(mascotaId);
    const img = ev.target as HTMLImageElement | null;
    if (img) img.removeAttribute('src');
  }

  // ---------- NOMBRES POR ID ----------
  getEspecieNombre(m: any): string {
    const id = Number(m?.especie_id || 0);
    return id ? (this.especieNombreById.get(id) || '—') : '—';
  }

  getRazaNombre(m: any): string {
    const id = Number(m?.raza_id || 0);
    return id ? (this.razaNombreById.get(id) || '—') : '—';
  }

  getUbicacionNombre(m: any): string {
    const id = Number(m?.ubicacion_id || 0);
    return id ? (this.ubicacionNombreById.get(id) || '—') : '—';
  }

  getTutorNombreCompleto(m: any): string {
    const tutorId = Number(m?.perfil_tutor_id || 0);
    if (!tutorId) return '—';
    const usuarioId = this.tutorUsuarioIdByTutorId.get(tutorId);
    if (!usuarioId) return '—';
    return this.usuarioNombreById.get(usuarioId) || '—';
  }

  // ---------- Labels básicos ----------
  getSexoLabel(m: any): string {
    return m?.sexo === 'M' ? 'Macho' : m?.sexo === 'F' ? 'Hembra' : '—';
  }

  getEstadoLabel(m: any): string {
    const e = String(m?.estado || '').toUpperCase();
    if (e === 'DISPONIBLE') return 'Disponible';
    if (e === 'RESERVADO') return 'Reservado';
    if (e === 'INACTIVO') return 'Inactivo';
    return e || '—';
  }

  getEdadLabel(m: any): string {
    const meses = Number(m?.edad_meses ?? 0);
    if (!meses) return 'Edad: —';
    if (meses < 12) return `${meses} mes(es)`;
    const anios = Math.floor(meses / 12);
    const resto = meses % 12;
    return resto ? `${anios} año(s) ${resto} mes(es)` : `${anios} año(s)`;
  }

  formatFecha(fecha: any): string {
    const s = String(fecha || '').trim();
    return s || '—';
  }

  // ---------- filtros/paginación ----------
  private getTamanoPorPeso(m: MascotaCard): 'CHICO' | 'MEDIANO' | 'GRANDE' | 'SIN_DATO' {
    const id = m?.id;
    const peso = (id !== undefined && id !== null) ? (this.pesoByMascotaId.get(id) ?? 0) : 0;
    if (!peso || peso <= 0) return 'SIN_DATO';
    if (peso < 15) return 'CHICO';
    if (peso <= 40) return 'MEDIANO';
    return 'GRANDE';
  }

  private getTextoBusqueda(m: MascotaCard): string {
    const sexoTxt = m.sexo === 'M' ? 'macho' : (m.sexo === 'F' ? 'hembra' : '');
    const t = this.getTamanoPorPeso(m);
    const tamTxt = t === 'CHICO' ? 'pequeño chico' : t === 'MEDIANO' ? 'mediano' : t === 'GRANDE' ? 'grande' : '';
    return `
      ${m.nombre || ''}
      ${this.getRazaNombre(m)}
      ${this.getEspecieNombre(m)}
      ${sexoTxt}
      ${tamTxt}
    `.toLowerCase();
  }

  buscarSugerencias(event: any): void {
    const q = String(event.query || '').toLowerCase().trim();
    if (!q) { this.sugerencias = []; return; }

    const set = new Set<string>();
    this.mascotas.forEach(m => {
      if (!m) return;
      if (m.nombre) set.add(m.nombre);
      const e = this.getEspecieNombre(m);
      const r = this.getRazaNombre(m);
      if (e && e !== '—') set.add(e);
      if (r && r !== '—') set.add(r);
    });

    this.sugerencias = Array.from(set).filter(t => t.toLowerCase().includes(q)).slice(0, 10);
  }

  aplicarFiltros(): void {
    const texto = this.filtroTexto.toLowerCase().trim();

    this.mascotasFiltradas = this.mascotas.filter(m => {
      if (!m) return false;

      const coincideTexto = !texto || this.getTextoBusqueda(m).includes(texto);
      const coincideSexo = this.filtroSexo === 'TODOS' || m.sexo === this.filtroSexo;

      const tam = this.getTamanoPorPeso(m);
      const coincideTamano =
        this.filtroTamano === 'TODOS' ? true : (tam !== 'SIN_DATO' && tam === this.filtroTamano);

      const edad = Number((m as any).edad_meses ?? 0);
      let coincideEdad = true;
      if (this.filtroEdad === '0_12') coincideEdad = edad <= 12;
      else if (this.filtroEdad === '1_3') coincideEdad = edad > 12 && edad <= 36;
      else if (this.filtroEdad === '3_MAS') coincideEdad = edad > 36;

      return coincideTexto && coincideSexo && coincideTamano && coincideEdad;
    });

    this.paginaActual = 1;
    this.actualizarPaginacion();
  }

  actualizarPaginacion(): void {
    this.totalPaginas = Math.max(1, Math.ceil(this.mascotasFiltradas.length / this.pageSize));
    const inicio = (this.paginaActual - 1) * this.pageSize;
    this.mascotasPagina = this.mascotasFiltradas.slice(inicio, inicio + this.pageSize);
  }

  paginaAnterior(): void {
    if (this.paginaActual > 1) { this.paginaActual--; this.actualizarPaginacion(); }
  }

  paginaSiguiente(): void {
    if (this.paginaActual < this.totalPaginas) { this.paginaActual++; this.actualizarPaginacion(); }
  }

  // ✅ SOLO se abre modal con el botón "Ver detalle"
  onClickMascota(m: MascotaCard): void {
    this.selectedMascota = m;
    this.mostrarModal = true;
  }

  cerrarModal(): void {
    this.mostrarModal = false;
    this.selectedMascota = null;
  }

  irASolicitudAdopcion(m: MascotaCard): void {
    const id = m?.id;
    if (id === undefined || id === null) return;
    this.router.navigate(['/snouty/solicitud-adopcion'], { queryParams: { mascotaId: id } });
  }
}
