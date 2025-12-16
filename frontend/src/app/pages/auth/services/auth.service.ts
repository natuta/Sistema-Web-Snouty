// src/app/pages/auth/services/auth.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { Router } from '@angular/router';

export type UserRole = 'ADMIN' | 'TUTOR' | 'ADOPTANTE' | null;

export interface AuthUser {
  id: number;
  username: string;
  email: string;
  rol: UserRole;
  nombres?: string;
  apellidos?: string;
}

export interface LoginResponse {
  access: string;
  refresh: string;
  user_id: number;
  username: string;
  email: string;
  rol: UserRole;
  nombres?: string;
  apellidos?: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  // 🔧 Cambia esta URL si tu backend está en otra dirección
  private apiUrl = 'http://127.0.0.1:8000';

  private readonly ACCESS_KEY = 'snouty_access_token';
  private readonly REFRESH_KEY = 'snouty_refresh_token';
  private readonly USER_KEY = 'snouty_current_user';

  private currentUserSubject = new BehaviorSubject<AuthUser | null>(null);
  currentUser$ = this.currentUserSubject.asObservable();

  constructor(
    private http: HttpClient,
    private router: Router
  ) {
    // Restaurar usuario desde localStorage al recargar
    const storedUser = localStorage.getItem(this.USER_KEY);
    if (storedUser) {
      try {
        const user: AuthUser = JSON.parse(storedUser);
        this.currentUserSubject.next(user);
      } catch {
        this.currentUserSubject.next(null);
      }
    }
  }

  /**
   * Login contra /api/token/ (SimpleJWT personalizado).
   * El usuario ingresa su correo, pero el backend espera "username".
   */
  login(email: string, password: string): Observable<AuthUser> {
    const url = `${this.apiUrl}/api/token/`;

    const body = {
      username: email, // usamos el correo como username
      password: password,
    };

    return this.http.post<LoginResponse>(url, body).pipe(
      tap((res) => {
        // Guardar tokens
        localStorage.setItem(this.ACCESS_KEY, res.access);
        localStorage.setItem(this.REFRESH_KEY, res.refresh);

        // Construir el usuario autenticado
        const user: AuthUser = {
          id: res.user_id,
          username: res.username || res.email,
          email: res.email,
          rol: res.rol,
          nombres: res.nombres,
          apellidos: res.apellidos,
        };

        // Guardar usuario en localStorage
        localStorage.setItem(this.USER_KEY, JSON.stringify(user));
        this.currentUserSubject.next(user);

        console.log('✅ AuthService.login() → usuario autenticado:', user);
      }),
      // Nos interesa que desde fuera se vea como Observable<AuthUser>
    ) as unknown as Observable<AuthUser>;
  }

  /**
   * Logout
   * @param silent si es true, NO navega automáticamente al login.
   */
  logout(silent = false): void {
    localStorage.removeItem(this.ACCESS_KEY);
    localStorage.removeItem(this.REFRESH_KEY);
    localStorage.removeItem(this.USER_KEY);
    this.currentUserSubject.next(null);

    if (!silent) {
      this.router.navigate(['/auth/login']);
    }
  }

  getAccessToken(): string | null {
    return localStorage.getItem(this.ACCESS_KEY);
  }

  getRefreshToken(): string | null {
    return localStorage.getItem(this.REFRESH_KEY);
  }

  isLoggedIn(): boolean {
    const token = this.getAccessToken();
    const user = this.currentUserSubject.value;
    return !!token && !!user;
  }

  hasRole(expectedRoles: string[]): boolean {
    const user = this.currentUserSubject.value;
    if (!user || !user.rol) return false;
    return expectedRoles.includes(user.rol);
  }

  getCurrentUser(): AuthUser | null {
    return this.currentUserSubject.value;
  }
}
