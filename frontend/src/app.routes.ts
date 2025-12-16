// src/app/app.routes.ts
import { Routes } from '@angular/router';
import { AppLayout } from './app/layout/component/app.layout';
import { Dashboard } from './app/pages/dashboard/dashboard';
import { Documentation } from './app/pages/documentation/documentation';
import { Landing } from './app/pages/landing/landing';
import { Notfound } from './app/pages/notfound/notfound';
import { MascotasDashboard } from './app/pages/snouty/mascotas-dashboard';

import { RoleGuard } from './app/pages/auth/guards/role.guard';

export const appRoutes: Routes = [
  { path: '', redirectTo: '/auth/login', pathMatch: 'full' },

  {
    path: '',
    component: AppLayout,
    children: [
      {
        path: 'dashboard',
        component: Dashboard,
        canActivate: [RoleGuard],
        data: { roles: ['ADMIN', 'TUTOR', 'ADOPTANTE'] },
      },
      {
        path: 'mascotas-disponibles',
        component: MascotasDashboard,
        canActivate: [RoleGuard],
        data: { roles: ['ADMIN', 'TUTOR', 'ADOPTANTE'] }, // o solo ['ADOPTANTE']
      },
      {
        path: 'snouty',
        loadChildren: () =>
          import('./app/pages/snouty/snouty.routes').then((m) => m.default),
        canActivate: [RoleGuard],
        data: { roles: ['ADMIN', 'TUTOR', 'ADOPTANTE'] },
      },
      {
        path: 'uikit',
        loadChildren: () =>
          import('./app/pages/uikit/uikit.routes').then((m) => m.default),
        canActivate: [RoleGuard],
        data: { roles: ['ADMIN', 'TUTOR', 'ADOPTANTE'] },
      },
      {
        path: 'pages',
        loadChildren: () =>
          import('./app/pages/pages.routes').then((m) => m.default),
        canActivate: [RoleGuard],
        data: { roles: ['ADMIN', 'TUTOR', 'ADOPTANTE'] },
      },
      {
        path: 'documentation',
        component: Documentation,
        canActivate: [RoleGuard],
        data: { roles: ['ADMIN'] },
      },
    ],
  },

  { path: 'landing', component: Landing },
  { path: 'notfound', component: Notfound },

  {
    path: 'auth',
    loadChildren: () =>
      import('./app/pages/auth/auth.routes').then((m) => m.AUTH_ROUTES),
  },

  { path: '**', redirectTo: '/auth/login' },
];
