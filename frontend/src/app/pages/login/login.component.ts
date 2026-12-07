import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { UserRole } from '../../models/expense.model';
import { AuthService } from '../../services/auth.service';

type LoadingAction = UserRole | 'form' | null;

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div style="max-width: 440px; margin: 40px auto; padding: 0 16px;">
      <div class="card">
        <h1 style="margin: 0 0 6px; font-size: 22px; font-weight: 800; letter-spacing: -0.02em;">
          {{ isRegister() ? 'Crear cuenta corporativa' : 'ExpenseFlow ERP' }}
        </h1>
        <p style="margin: 0 0 20px; font-size: 13px; color: var(--text-muted); line-height: 1.45;">
          Portal corporativo de gastos, viáticos y aprobaciones.
        </p>

        <div style="margin-bottom: 18px;">
          <p style="margin: 0 0 8px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: var(--text-muted);">
            Acceso rápido demo por rol
          </p>
          <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px;">
            <button
              type="button"
              class="btn btn-outline"
              [disabled]="loadingAction() !== null"
              (click)="demo('Employee')"
            >
              {{ loadingAction() === 'Employee' ? 'Entrando...' : 'Empleado' }}
            </button>
            <button
              type="button"
              class="btn btn-outline"
              [disabled]="loadingAction() !== null"
              (click)="demo('Manager')"
            >
              {{ loadingAction() === 'Manager' ? 'Entrando...' : 'Gerente' }}
            </button>
            <button
              type="button"
              class="btn btn-outline"
              [disabled]="loadingAction() !== null"
              (click)="demo('Admin')"
            >
              {{ loadingAction() === 'Admin' ? 'Entrando...' : 'Admin' }}
            </button>
          </div>
        </div>

        <div style="display: flex; align-items: center; gap: 10px; margin: 16px 0; font-size: 12px; color: var(--text-muted);">
          <div style="flex: 1; height: 1px; background: var(--border-subtle);"></div>
          <span>o con tus credenciales</span>
          <div style="flex: 1; height: 1px; background: var(--border-subtle);"></div>
        </div>

        @if (error()) {
          <div class="alert-error" role="alert" style="margin-bottom: 14px;">
            {{ error() }}
          </div>
        }

        <form [formGroup]="form" (ngSubmit)="submit()" style="display: flex; flex-direction: column; gap: 12px;">
          @if (isRegister()) {
            <div>
              <label for="fullName" style="display: block; font-size: 12px; font-weight: 600; margin-bottom: 4px;">
                Nombre completo
              </label>
              <input
                id="fullName"
                class="input"
                type="text"
                formControlName="fullName"
                placeholder="Ej. Hansel Espin"
              />
            </div>
          }

          <div>
            <label for="email" style="display: block; font-size: 12px; font-weight: 600; margin-bottom: 4px;">
              Correo corporativo
            </label>
            <input
              id="email"
              class="input"
              type="email"
              formControlName="email"
              placeholder="nombre@expenseflow.dev"
            />
          </div>

          <div>
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
              <label for="password" style="font-size: 12px; font-weight: 600;">Contraseña</label>
              @if (!isRegister()) {
                <button
                  type="button"
                  (click)="showForgot.set(!showForgot())"
                  style="background: none; border: none; padding: 0; font-size: 11px; color: var(--primary); font-weight: 600; cursor: pointer;"
                >
                  ¿Olvidaste tu contraseña?
                </button>
              }
            </div>
            <input
              id="password"
              class="input"
              type="password"
              formControlName="password"
              placeholder="••••••••"
            />
          </div>

          @if (showForgot() && !isRegister()) {
            <div style="padding: 10px 12px; border-radius: 10px; background: var(--surface-muted); border: 1px solid var(--border-subtle); font-size: 12px; color: var(--text-muted);">
              Para restablecer tu clave corporativa contacta a Soporte TI, o usa los botones de acceso demo superiores.
            </div>
          }

          <button
            type="submit"
            class="btn btn-primary"
            style="width: 100%; margin-top: 4px;"
            [disabled]="loadingAction() !== null"
          >
            {{
              loadingAction() === 'form'
                ? 'Autenticando...'
                : isRegister()
                  ? 'Registrarme'
                  : 'Iniciar sesión'
            }}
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
  readonly loadingAction = signal<LoadingAction>(null);
  readonly error = signal('');
  readonly showForgot = signal(false);

  readonly form = this.fb.nonNullable.group({
    fullName: [''],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  toggleMode() {
    this.isRegister.update((v) => !v);
    this.error.set('');
    this.showForgot.set(false);
  }

  demo(role: UserRole) {
    this.loadingAction.set(role);
    this.error.set('');
    this.auth.demoLogin(role).subscribe({
      next: (res) => this.redirectByRole(res.user.role),
      error: (err) => {
        this.error.set(
          err?.error?.error || 'No se pudo conectar con el servidor de autenticación.'
        );
        this.loadingAction.set(null);
      },
    });
  }

  submit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('Ingresa un correo corporativo válido y una contraseña de al menos 6 caracteres.');
      return;
    }

    const { fullName, email, password } = this.form.getRawValue();
    this.loadingAction.set('form');
    this.error.set('');

    const req$ = this.isRegister()
      ? this.auth.register(fullName, email, password)
      : this.auth.login(email, password);

    req$.subscribe({
      next: (res) => this.redirectByRole(res.user.role),
      error: (err) => {
        this.error.set(err?.error?.error || 'Credenciales inválidas o error de conexión.');
        this.loadingAction.set(null);
      },
    });
  }

  private redirectByRole(role: UserRole) {
    const dest =
      role === 'Admin' ? '/admin' : role === 'Manager' ? '/approvals' : '/expenses';
    void this.router.navigate([dest]);
  }
}
