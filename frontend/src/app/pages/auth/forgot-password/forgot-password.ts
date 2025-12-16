// src/app/pages/auth/forgot-password/forgot-password.ts
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';

import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  templateUrl: './forgot-password.html',
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterModule,
    InputTextModule,
    ButtonModule
  ]
})
export class ForgotPasswordComponent {
  form: FormGroup;
  loading = false;
  error = '';
  message = '';

  // URL nativa de Django (no backend extra)
  passwordResetUrl: string = 'http://127.0.0.1:8000/auth/password_reset/';

  constructor(
    private fb: FormBuilder,
    private router: Router
  ) {
    this.form = this.fb.group({
      email: ['', [Validators.required, Validators.email]]
    });
  }

  onSubmit() {
    this.error = '';
    this.message = '';

    if (this.form.invalid) {
      this.error = 'Ingresa un correo válido.';
      return;
    }

    // Aquí podrías usar el email si quisieras hacer algo localmente
    const email = this.form.value.email;
    console.log('Email para recuperar contraseña:', email);

    // En vez de hacer request al backend, abrimos directamente
    // el formulario de Django en otra pestaña.
    window.open(this.passwordResetUrl, '_blank');

    this.message = 'Se abrió la página de recuperación de contraseña.';
  }

  goToLogin() {
    this.router.navigate(['/auth/login']);
  }
}
