// src/app/pages/auth/login/login.ts
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  FormGroup,
  Validators,
  ReactiveFormsModule,
} from '@angular/forms';
import { Router, RouterModule } from '@angular/router';

import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';

import { AuthService, AuthUser } from '../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  templateUrl: './login.html',
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterModule,
    InputTextModule,
    ButtonModule,
  ],
})
export class LoginComponent {
  form: FormGroup;
  loading = false;
  error: string | null = null;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router
  ) {
    this.form = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required]],
    });
  }

  get f() {
    return this.form.controls;
  }

  onSubmit(): void {
    this.error = null;

    if (this.form.invalid) {
      return;
    }

    const email = this.f['email'].value;
    const password = this.f['password'].value;

    this.loading = true;

    this.authService.login(email, password).subscribe({
      next: (user: AuthUser) => {
        console.log('Login correcto:', user);
        this.loading = false;

        // Redirección según rol
        if (user.rol === 'ADMIN') {
          this.router.navigate(['/dashboard']);
        } else if (user.rol === 'TUTOR') {
          this.router.navigate(['/snouty/mascotas']);
        } else if (user.rol === 'ADOPTANTE') {
          this.router.navigate(['/mascotas-disponibles']);
        } else {
          // Por si acaso
          this.router.navigate(['/dashboard']);
        }
      },
      error: (err) => {
        console.error('Error login:', err);
        this.loading = false;
        this.error = 'Credenciales incorrectas.';
      },
    });
  }

  goToRegister(): void {
    this.router.navigate(['/auth/register']);
  }

  goToForgot(): void {
    this.router.navigate(['/auth/forgot']);
  }
}
