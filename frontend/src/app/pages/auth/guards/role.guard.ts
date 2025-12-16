// src/app/pages/auth/guards/role.guard.ts
import { Injectable } from '@angular/core';
import {
  CanActivate,
  ActivatedRouteSnapshot,
  RouterStateSnapshot,
  Router,
} from '@angular/router';
import { AuthService } from '../services/auth.service';

@Injectable({ providedIn: 'root' })
export class RoleGuard implements CanActivate {
  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): boolean {
    const expectedRoles = (route.data?.['roles'] as string[]) || [];

    // 1) Si NO está logueado → ir al login
    if (!this.authService.isLoggedIn()) {
      this.router.navigate(['/auth/login'], {
        queryParams: { returnUrl: state.url },
      });
      return false;
    }

    // 2) Si hay roles requeridos y el usuario no los cumple → acceso denegado
    if (expectedRoles.length && !this.authService.hasRole(expectedRoles)) {
      this.router.navigate(['/notfound']); // o ['/access'] si tienes página de acceso denegado
      return false;
    }

    // 3) Todo OK
    return true;
  }
}
