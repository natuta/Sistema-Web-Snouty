// src/app/core/interceptors/jwt.interceptor.ts
import {
  HttpEvent,
  HttpHandlerFn,
  HttpRequest,
  HttpInterceptorFn,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, Observable, throwError } from 'rxjs';

import { AuthService } from '../../pages/auth/services/auth.service';

/**
 * Interceptor JWT FUNCIONAL (Angular 16+):
 * - Agrega Authorization: Bearer <access_token>
 *   a TODAS las peticiones (menos /api/token/ y /api/token/refresh/)
 * - Si recibe 401, hace logout silencioso y redirige a /auth/login
 */
export const jwtInterceptor: HttpInterceptorFn = (
  req: HttpRequest<unknown>,
  next: HttpHandlerFn,
): Observable<HttpEvent<unknown>> => {
  const authService = inject(AuthService);
  const router = inject(Router);

  const accessToken = authService.getAccessToken();
  let authReq = req;

  // No agregamos header a los endpoints de login/refresh
  const isAuthUrl =
    req.url.includes('/api/token/') ||
    req.url.includes('/api/token/refresh/');

  if (accessToken && !isAuthUrl) {
    authReq = req.clone({
      setHeaders: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
  }

  return next(authReq).pipe(
    catchError((error) => {
      if (error.status === 401) {
        // Token inválido / expirado → logout y redirigir
        authService.logout(true);        // 👈 ahora sí existe logout(true)
        router.navigate(['/auth/login']);
      }
      return throwError(() => error);
    }),
  );
};
