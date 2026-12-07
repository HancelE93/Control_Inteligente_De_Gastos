import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { UserRole } from '../../models/expense.model';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div style="max-width: 440px; margin: 40px auto; padding: 0 16px;">
      <div class="card">
        <h1 style="margin: 0 0 6px; font-size: 22px; font-weight: 800;">
          {{ isRegister() ? 'Crear cuenta corporativa' : 'ExpenseFlow ERP' }}
        </h1>
        <p style="margin: 0 0 18px; font-size: 13px; color: var(--text-muted);">
          Portal de gastos, viáticos y aprobaciones (.NET 8 + SQL Server + Angular)
        </p>

        <div style="margin-bottom: 18px;">
          <p style="margin: 0 0 8px; font-size: 11px; font-weight: 700; text-transform: uppercase; color: var(--text-muted);">
            Acceso rápido Demo por Rol (1 clic)
          </p>
          <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px;">
            <button type="button" class="btn btn-outline" [disabled]="loading()" (click)="demo('Employee')">
              Empleado
            </button>
            <button type="button" class="btn btn-outline" [disabled]="loading()" (click)="demo('Manager')">
              Gerente
            </button>
            <button type="button" class="btn btn-outline" [disabled]="loading()" (click)="demo('Admin')">
              Admin
            </button>
          </div>
        </div>

        <div style="display: flex; align-items: center; gap: 10px; margin: 16px 0; font-size: 12px; color: var(--text-muted);">
          <div style="flex: 1; height: 1px; background: var(--border);"></div>
          <span>o con tus credenciales</span>
          <div style="flex: 1; height: 1px; background: var(--border);"></div>
        </div>

        @if (error()) {
          <div style="margin-bottom: 14px; padding: 10px 12px; border-radius: 10px; background: rgba(239,68,68,0.12); color: #ef4444; font-size: 12px;">
            {{ error() }}
          </div>
        }

        <form [formGroup]="form" (ngSubmit)="submit()" style="display: flex; flex-direction: column; gap: 12px;">
          @if (isRegister()) {
            <div>
              <label style="display: block; font-size: 12px; font-weight: 600; margin-bottom: 4px;">Nombre completo</label>
              <input class="input" type="text" formControlName="fullName" placeholder="Ej. Hansel Espin" />
            </div>
          }

          <div>
            <label style="display: block; font-size: 12px; font-weight: 600; margin-bottom: 4px;">Correo corporativo</label>
            <input class="input" type="email" formControlName="email" placeholder="nombre@expenseflow.dev" />
          </div>

          <div>
            <label style="display: block; font-size: 12px; font-weight: 600; margin-bottom: 4px;">Contraseña</label>
            <input class="input" type="password" formControlName="password" placeholder="••••••" />
          </div>

          <button type="submit" class="btn btn-primary" style="width: 100%; margin-top: 4px;" [disabled]="loading()">
            {{ loading() ? 'Ingresando...' : (isRegister() ? 'Registrarme' : 'Iniciar sesión') }}
          </button>
        </form>

        <p style="margin: 16px 0 0; text-align: center; font-size: 12px; color: var(--text-muted);">
          {{ isRegister() ? '¿Ya tienes cuenta?' : '¿No tienes cuenta?' }}
          <button
            type="button"
            (click)="toggleMode()"
            style="background: none; border: none; color: var(--primary); font-weight: 700; cursor: pointer;"
          >
            {{ isRegister() ? 'Inicia sesión' : 'Regístrate' }}
          </button>
        </p>
      </div>
    </div>
  `,
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly isRegister = signal(false);
  readonly loading = signal(false);
  readonly error = signal('');

  readonly form = this.fb.nonNullable.group({
    fullName: [''],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  toggleMode() {
    this.isRegister.update((v) => !v);
    this.error.set('');
  }

  demo(role: UserRole) {
    this.loading.set(true);
    this.error.set('');
    this.auth.demoLogin(role).subscribe({
      next: (res) => {
        const dest = res.user.role === 'Employee' ? '/expenses' : '/approvals';
        void this.router.navigate([dest]);
      },
      error: (err) => {
        this.error.set(err?.error?.error || 'No se pudo conectar con la API .NET');
        this.loading.set(false);
      },
    });
  }

  submit() {
    if (this.form.invalid) {
      this.error.set('Completa los campos correctamente.');
      return;
    }

    const { fullName, email, password } = this.form.getRawValue();
    this.loading.set(true);
    this.error.set('');

    const req$ = this.isRegister()
      ? this.auth.register(fullName, email, password)
      : this.auth.login(email, password);

    req$.subscribe({
      next: (res) => {
        const dest = res.user.role === 'Employee' ? '/expenses' : '/approvals';
        void this.router.navigate([dest]);
      },
      error: (err) => {
        this.error.set(err?.error?.error || 'Credenciales inválidas');
        this.loading.set(false);
      },
    });
  }
}
