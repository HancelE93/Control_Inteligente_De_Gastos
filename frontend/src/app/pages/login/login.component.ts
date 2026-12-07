import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { UserRole } from '../../models/expense.model';
import { AuthService } from '../../services/auth.service';
import { ToastService } from '../../services/toast.service';

type LoadingAction = UserRole | 'form' | null;

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="login-stage" style="flex-direction: column; justify-content: center;">
      <div class="login-split">
        <section style="display: flex; flex-direction: column; gap: 20px;">
          <div>
            <span class="badge badge-role" style="margin-bottom: 14px;">
              Entorno Demo Interactivo
            </span>
            <h1 style="margin: 0 0 12px; font-size: 32px; font-weight: 800; letter-spacing: -0.03em; line-height: 1.12;">
              Control inteligente de gastos corporativos y aprobaciones
            </h1>
            <p style="margin: 0; font-size: 15px; color: var(--text-muted); line-height: 1.6; max-width: 520px;">
              Centraliza viáticos, comprobantes digitales y presupuestos por departamento en un solo flujo ágil y auditable.
            </p>
          </div>

          <div class="value-grid">
            <div class="card feature-card" style="padding: 18px; height: 100%; display: flex; flex-direction: column;">
              <div style="width: 36px; height: 36px; border-radius: 10px; background: var(--badge-role-bg); color: var(--badge-role-fg); border: 1px solid var(--badge-role-border); display: flex; align-items: center; justify-content: center; margin-bottom: 10px;">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                  <polyline points="14 2 14 8 20 8"/>
                  <line x1="16" y1="13" x2="8" y2="13"/>
                  <line x1="16" y1="17" x2="8" y2="17"/>
                </svg>
              </div>
              <strong style="display: block; font-size: 13px; margin-bottom: 4px;">
                Registro rápido de gastos y recibos
              </strong>
              <span style="font-size: 12px; color: var(--text-muted); line-height: 1.4;">
                Carga facturas en imagen o PDF con vista previa inmediata.
              </span>
            </div>

            <div class="card feature-card" style="padding: 18px; height: 100%; display: flex; flex-direction: column;">
              <div style="width: 36px; height: 36px; border-radius: 10px; background: var(--badge-approved-bg); color: var(--badge-approved-fg); border: 1px solid var(--badge-approved-border); display: flex; align-items: center; justify-content: center; margin-bottom: 10px;">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                  <path d="m9 12 2 2 4-4"/>
                </svg>
              </div>
              <strong style="display: block; font-size: 13px; margin-bottom: 4px;">
                Flujo de aprobación por roles
              </strong>
              <span style="font-size: 12px; color: var(--text-muted); line-height: 1.4;">
                Permisos claros para Empleado, Gerente y Administrador.
              </span>
            </div>

            <div class="card feature-card" style="padding: 18px; height: 100%; display: flex; flex-direction: column;">
              <div style="width: 36px; height: 36px; border-radius: 10px; background: var(--badge-pending-bg); color: var(--badge-pending-fg); border: 1px solid var(--badge-pending-border); display: flex; align-items: center; justify-content: center; margin-bottom: 10px;">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/>
                  <path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/>
                  <path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/>
                </svg>
              </div>
              <strong style="display: block; font-size: 13px; margin-bottom: 4px;">
                Control de presupuesto por departamento
              </strong>
              <span style="font-size: 12px; color: var(--text-muted); line-height: 1.4;">
                Alertas automáticas antes de superar el saldo asignado.
              </span>
            </div>

            <div class="card feature-card" style="padding: 18px; height: 100%; display: flex; flex-direction: column;">
              <div style="width: 36px; height: 36px; border-radius: 10px; background: var(--badge-role-bg); color: var(--badge-role-fg); border: 1px solid var(--badge-role-border); display: flex; align-items: center; justify-content: center; margin-bottom: 10px;">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M3 3v18h18"/>
                  <path d="m19 9-5 5-4-4-3 3"/>
                </svg>
              </div>
              <strong style="display: block; font-size: 13px; margin-bottom: 4px;">
                Informes y exportación Excel
              </strong>
              <span style="font-size: 12px; color: var(--text-muted); line-height: 1.4;">
                Descarga reportes corporativos .xlsx con fórmulas en un clic.
              </span>
            </div>
          </div>
        </section>

        <section class="card card-accent-top" style="padding: 26px 28px;">
          <h2 style="margin: 0 0 4px; font-size: 21px; font-weight: 800; letter-spacing: -0.02em;">
            {{ isRegister() ? 'Crear cuenta corporativa' : 'Iniciar sesión' }}
          </h2>
          <p style="margin: 0 0 18px; font-size: 13px; color: var(--text-muted);">
            Portal corporativo de gastos, viáticos y aprobaciones.
          </p>

          <div style="margin-bottom: 18px;">
            <p style="margin: 0 0 8px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: var(--text-muted);">
              Acceso rápido demo por rol
            </p>
            <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px;">
              <button
                type="button"
                translate="no"
                class="btn btn-outline"
                style="padding: 9px 8px; font-size: 12px;"
                [disabled]="isLoading()"
                (click)="demo('Employee')"
              >
                @if (loadingAction() === 'Employee') {
                  <span class="spinner"></span>
                }
                Empleado
              </button>
              <button
                type="button"
                translate="no"
                class="btn btn-outline"
                style="padding: 9px 8px; font-size: 12px;"
                [disabled]="isLoading()"
                (click)="demo('Manager')"
              >
                @if (loadingAction() === 'Manager') {
                  <span class="spinner"></span>
                }
                Gerente
              </button>
              <button
                type="button"
                translate="no"
                class="btn btn-outline"
                style="padding: 9px 8px; font-size: 12px;"
                [disabled]="isLoading()"
                (click)="demo('Admin')"
              >
                @if (loadingAction() === 'Admin') {
                  <span class="spinner"></span>
                }
                Administrador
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
              <div style="position: relative;">
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  style="position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: var(--text-muted); pointer-events: none;"
                >
                  <rect width="20" height="16" x="2" y="4" rx="2"/>
                  <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
                </svg>
                <input
                  id="email"
                  class="input"
                  style="padding-left: 36px;"
                  type="email"
                  formControlName="email"
                  placeholder="nombre@expenseflow.dev"
                />
              </div>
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
              <div style="position: relative;">
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  style="position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: var(--text-muted); pointer-events: none;"
                >
                  <rect width="18" height="11" x="3" y="11" rx="2" ry="2"/>
                  <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                </svg>
                <input
                  id="password"
                  class="input"
                  style="padding-left: 36px; padding-right: 42px;"
                  [type]="showPassword() ? 'text' : 'password'"
                  formControlName="password"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  (click)="showPassword.set(!showPassword())"
                  [attr.aria-label]="showPassword() ? 'Ocultar contraseña' : 'Mostrar contraseña'"
                  style="position: absolute; right: 10px; top: 50%; transform: translateY(-50%); background: none; border: none; color: var(--text-muted); cursor: pointer; display: flex; align-items: center; padding: 4px;"
                >
                  @if (showPassword()) {
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/>
                      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/>
                      <line x1="1" y1="1" x2="23" y2="23"/>
                    </svg>
                  } @else {
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                      <circle cx="12" cy="12" r="3"/>
                    </svg>
                  }
                </button>
              </div>
            </div>

            @if (showForgot() && !isRegister()) {
              <div style="padding: 10px 12px; border-radius: 10px; background: var(--surface-muted); border: 1px solid var(--border-subtle); font-size: 12px; color: var(--text-muted);">
                En el entorno demo no se envían correos de recuperación. Utiliza los botones superiores de <strong>Acceso rápido demo por rol</strong>.
              </div>
            }

            <button
              type="submit"
              class="btn btn-primary"
              style="width: 100%; margin-top: 4px;"
              [disabled]="isLoading()"
            >
              @if (isLoading()) {
                <span class="spinner"></span>
                <span>Autenticando...</span>
              } @else {
                <span>{{ isRegister() ? 'Registrarme como Empleado' : 'Iniciar sesión' }}</span>
              }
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
        </section>
      </div>

      <footer style="margin-top: 8px; padding: 12px 16px; text-align: center; font-size: 12px; color: var(--text-muted);">
        ExpenseFlow ERP • Angular 19 &amp; .NET 8
      </footer>
    </div>
  `,
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  readonly isRegister = signal(false);
  readonly isLoading = signal(false);
  readonly loadingAction = signal<LoadingAction>(null);
  readonly showPassword = signal(false);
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
    this.isLoading.set(true);
    this.loadingAction.set(role);
    this.error.set('');
    this.auth.demoLogin(role).subscribe({
      next: (res) => {
        this.toast.success(`Bienvenido, ${res.user.fullName}`);
        this.redirectByRole(res.user.role);
      },
      error: (err) => {
        this.error.set(
          err?.error?.error || 'No se pudo conectar con el servidor de autenticación.'
        );
        this.isLoading.set(false);
        this.loadingAction.set(null);
      },
    });
  }

  submit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set(
        'Ingresa un correo corporativo válido y una contraseña de al menos 6 caracteres.'
      );
      return;
    }

    const { fullName, email, password } = this.form.getRawValue();
    this.isLoading.set(true);
    this.loadingAction.set('form');
    this.error.set('');

    const req$ = this.isRegister()
      ? this.auth.register(fullName, email, password)
      : this.auth.login(email, password);

    req$.subscribe({
      next: (res) => {
        this.toast.success(`Sesión iniciada como ${res.user.fullName}`);
        this.redirectByRole(res.user.role);
      },
      error: (err) => {
        this.error.set(err?.error?.error || 'Credenciales inválidas o error de conexión.');
        this.isLoading.set(false);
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
