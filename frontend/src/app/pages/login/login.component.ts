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
    <div class="login-split">
      <section
        class="card"
        style="display: flex; flex-direction: column; justify-content: space-between; padding: 32px; background: linear-gradient(145deg, var(--surface) 0%, var(--surface-muted) 100%);"
      >
        <div>
          <span class="badge badge-role" style="margin-bottom: 16px;">
            Entorno Demo Interactivo
          </span>
          <h1 style="margin: 0 0 12px; font-size: 28px; font-weight: 800; letter-spacing: -0.025em; line-height: 1.15;">
            Gestión corporativa de gastos sin fricción
          </h1>
          <p style="margin: 0 0 28px; font-size: 14px; color: var(--text-muted); line-height: 1.6;">
            Centraliza solicitudes de viáticos, comprobantes digitales y flujos de aprobación
            con visibilidad financiera en tiempo real para tu equipo.
          </p>

          <div style="display: flex; flex-direction: column; gap: 16px;">
            <div style="display: flex; gap: 12px; align-items: flex-start;">
              <div style="width: 34px; height: 34px; border-radius: 10px; background: var(--badge-role-bg); color: var(--badge-role-fg); display: flex; align-items: center; justify-content: center; font-weight: 800; flex-shrink: 0;">
                1
              </div>
              <div>
                <strong style="font-size: 14px; display: block;">Control de viáticos y comprobantes</strong>
                <span style="font-size: 12px; color: var(--text-muted);">
                  Adjunta facturas o recibos y categoriza cada gasto con trazabilidad completa.
                </span>
              </div>
            </div>

            <div style="display: flex; gap: 12px; align-items: flex-start;">
              <div style="width: 34px; height: 34px; border-radius: 10px; background: var(--badge-approved-bg); color: var(--badge-approved-fg); display: flex; align-items: center; justify-content: center; font-weight: 800; flex-shrink: 0;">
                2
              </div>
              <div>
                <strong style="font-size: 14px; display: block;">Aprobación multinivel RBAC</strong>
                <span style="font-size: 12px; color: var(--text-muted);">
                  Vistas y permisos diferenciados para Empleado, Gerente y Admin Corporativo.
                </span>
              </div>
            </div>

            <div style="display: flex; gap: 12px; align-items: flex-start;">
              <div style="width: 34px; height: 34px; border-radius: 10px; background: var(--badge-pending-bg); color: var(--badge-pending-fg); display: flex; align-items: center; justify-content: center; font-weight: 800; flex-shrink: 0;">
                3
              </div>
              <div>
                <strong style="font-size: 14px; display: block;">Presupuestos en tiempo real</strong>
                <span style="font-size: 12px; color: var(--text-muted);">
                  Alertas automáticas de consumo por departamento antes de aprobar excedentes.
                </span>
              </div>
            </div>
          </div>
        </div>

        <p style="margin: 28px 0 0; font-size: 12px; color: var(--text-muted); border-top: 1px solid var(--border-subtle); padding-top: 16px;">
          Usa los botones de <strong>Acceso rápido demo</strong> en el panel derecho para probar los 3 roles en 1 clic.
        </p>
      </section>

      <section class="card" style="padding: 32px;">
        <h2 style="margin: 0 0 6px; font-size: 22px; font-weight: 800; letter-spacing: -0.02em;">
          {{ isRegister() ? 'Crear cuenta corporativa' : 'Iniciar sesión' }}
        </h2>
        <p style="margin: 0 0 20px; font-size: 13px; color: var(--text-muted);">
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
              class="btn btn-outline"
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
              class="btn btn-outline"
              [disabled]="isLoading()"
              (click)="demo('Admin')"
            >
              @if (loadingAction() === 'Admin') {
                <span class="spinner"></span>
              }
              Admin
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
            <div style="position: relative;">
              <input
                id="password"
                class="input"
                style="padding-right: 64px;"
                [type]="showPassword() ? 'text' : 'password'"
                formControlName="password"
                placeholder="••••••••"
              />
              <button
                type="button"
                (click)="showPassword.set(!showPassword())"
                style="position: absolute; right: 10px; top: 50%; transform: translateY(-50%); background: none; border: none; color: var(--text-muted); font-size: 11px; font-weight: 700; cursor: pointer;"
              >
                {{ showPassword() ? 'Ocultar' : 'Mostrar' }}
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
              <span>{{ isRegister() ? 'Registrarme' : 'Iniciar sesión' }}</span>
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
