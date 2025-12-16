import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';

import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { CheckboxModule } from 'primeng/checkbox';

import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  templateUrl: './register.html',
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterModule,
    InputTextModule,
    ButtonModule,
    CheckboxModule
  ]
})
export class RegisterComponent {
  form: FormGroup;
  loading = false;
  error = '';

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private auth: AuthService
  ) {
    this.form = this.fb.group({
      nombres: ['', Validators.required],
      apellidos: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      telefono: [''],
      rol: ['ADOPTANTE', Validators.required],
      password: ['', [Validators.required, Validators.minLength(6)]],
      password2: ['', Validators.required],
      nit: [''],
      ci: [''],
      tiene_patio: [false]
    });
  }

  // 👇 Para poder usar f['campo'] en el HTML
  get f() {
    return this.form.controls;
  }

  goToLogin() {
    this.router.navigate(['/auth/login']);
  }

  onSubmit() {
    this.error = '';

    if (this.form.invalid) {
      this.error = 'Completa correctamente el formulario.';
      return;
    }

    if (this.form.value.password !== this.form.value.password2) {
      this.error = 'Las contraseñas no coinciden.';
      return;
    }

    this.loading = true;

    
  }
}
