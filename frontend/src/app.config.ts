// src/app.config.ts
import { ApplicationConfig } from '@angular/core';
import {
  provideHttpClient,
  withFetch,
  withInterceptors,
} from '@angular/common/http';
import {
  provideRouter,
  withEnabledBlockingInitialNavigation,
  withInMemoryScrolling,
} from '@angular/router';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';

import Aura from '@primeuix/themes/aura';
import { providePrimeNG } from 'primeng/config';
import { ConfirmationService } from 'primeng/api';

import { appRoutes } from './app.routes';
import { jwtInterceptor } from './app/core/interceptors/jwt.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    // Rutas de la app
    provideRouter(
      appRoutes,
      withInMemoryScrolling({
        anchorScrolling: 'enabled',
        scrollPositionRestoration: 'enabled',
      }),
      withEnabledBlockingInitialNavigation(),
    ),

    // HTTP + Fetch + Interceptor JWT
    provideHttpClient(
      withFetch(),
      withInterceptors([jwtInterceptor]),
    ),

    // Animaciones
    provideAnimationsAsync(),

    // PrimeNG con tema Aura
    providePrimeNG({
      theme: {
        preset: Aura,
        options: { darkModeSelector: '.app-dark' },
      },
    }),

    // Servicios globales de PrimeNG
    ConfirmationService,
  ],
};
