// src/app/pages/snouty/snouty.routes.ts
import { Routes } from '@angular/router';

import { SnoutyEspeciesPage } from './especies';
import { SnoutyRazasPage } from './razas';
import { SnoutyUsuariosPage } from './usuarios';
import { SnoutyTutoresPage } from './tutores';
import { SnoutyAdoptantesPage } from './adoptantes';
import { SnoutyUbicacionesPage } from './ubicaciones';
import { SnoutyMascotasPage } from './mascotas';
import { SnoutyFotosMascotaPage } from './fotos';
import { SnoutyHistorialesPage } from './historiales';
import { SnoutyCartillasPage } from './cartillas';
import { SnoutyVacunasPage } from './vacunas';
import { SnoutySolicitudesAdopcionPage } from './solicitudes';
import { SnoutyValoracionesPage } from './valoraciones';

import { RoleGuard } from '../auth/guards/role.guard';

const SNOUTY_ROUTES: Routes = [
  // ==== SOLO ADMIN ====
  {
    path: 'especies',
    component: SnoutyEspeciesPage,
    canActivate: [RoleGuard],
    data: { roles: ['ADMIN'] },
  },
  {
    path: 'razas',
    component: SnoutyRazasPage,
    canActivate: [RoleGuard],
    data: { roles: ['ADMIN'] },
  },
  {
    path: 'usuarios',
    component: SnoutyUsuariosPage,
    canActivate: [RoleGuard],
    data: { roles: ['ADMIN'] },
  },
  {
    path: 'tutores',
    component: SnoutyTutoresPage,
    canActivate: [RoleGuard],
    data: { roles: ['ADMIN'] },
  },

  // ==== ADMIN + TUTOR ====
  {
    path: 'adoptantes',
    component: SnoutyAdoptantesPage,
    canActivate: [RoleGuard],
    data: { roles: ['ADMIN', 'TUTOR'] },
  },
  {
    path: 'ubicaciones',
    component: SnoutyUbicacionesPage,
    canActivate: [RoleGuard],
    data: { roles: ['ADMIN', 'TUTOR'] },
  },
  {
    path: 'mascotas',
    component: SnoutyMascotasPage,
    canActivate: [RoleGuard],
    data: { roles: ['ADMIN', 'TUTOR'] },
  },
  {
    path: 'fotos-mascota',
    component: SnoutyFotosMascotaPage,
    canActivate: [RoleGuard],
    data: { roles: ['ADMIN', 'TUTOR'] },
  },
  {
    path: 'historiales-medicos',
    component: SnoutyHistorialesPage,
    canActivate: [RoleGuard],
    data: { roles: ['ADMIN', 'TUTOR'] },
  },
  {
    path: 'cartillas-medicas',
    component: SnoutyCartillasPage,
    canActivate: [RoleGuard],
    data: { roles: ['ADMIN', 'TUTOR'] },
  },
  {
    path: 'vacunas',
    component: SnoutyVacunasPage,
    canActivate: [RoleGuard],
    data: { roles: ['ADMIN', 'TUTOR'] },
  },

  // ==== SOLICITUDES & VALORACIONES: TODOS ====
  {
    path: 'solicitudes-adopcion',
    component: SnoutySolicitudesAdopcionPage,
    canActivate: [RoleGuard],
    data: { roles: ['ADMIN', 'TUTOR', 'ADOPTANTE'] },
  },
  {
    path: 'valoraciones',
    component: SnoutyValoracionesPage,
    canActivate: [RoleGuard],
    data: { roles: ['ADMIN', 'TUTOR', 'ADOPTANTE'] },
  },

  { path: '**', redirectTo: 'mascotas' },
];

export default SNOUTY_ROUTES;
