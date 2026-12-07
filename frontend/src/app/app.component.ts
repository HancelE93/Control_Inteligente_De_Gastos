import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { ToastContainerComponent } from './components/toast-container/toast-container.component';
import { resetDemoStore } from './core/demo-api.interceptor';
import { roleLabel } from './core/format';
import { AuthService } from './services/auth.service';
import { ToastService } from './services/toast.service';
import { environment } from '../environments/environment';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    ToastContainerComponent,
  ],
  template: `
    <div style="min-height: 100vh; display: flex; flex-direction: column; position: relative;">
      <svg
        class="app-ambient-bg"
        aria-hidden="true"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <defs>
          <pattern id="app-grid-pattern" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" stroke="var(--hero-grid)" stroke-width="1" />
          </pattern>
        </defs>
        <rect width="1440" height="900" fill="url(#app-grid-pattern)" />
        <circle cx="1220" cy="170" r="190" stroke="var(--hero-stroke-primary)" stroke-width="1.25" stroke-dasharray="6 8" />
        <circle cx="1220" cy="170" r="290" stroke="var(--hero-stroke-accent)" stroke-width="1" />
        <circle cx="190" cy="210" r="140" stroke="var(--hero-stroke-primary)" stroke-width="1" stroke-dasharray="4 6" />
        <path
          d="M -40 720 C 260 660, 420 510, 720 475 C 1020 440, 1180 270, 1480 185 L 1480 920 L -40 920 Z"
          fill="var(--hero-fill-soft)"
        />
        <path
          d="M -40 795 C 290 730, 520 620, 820 545 C 1100 475, 1260 355, 1480 285 L 1480 920 L -40 920 Z"
          fill="var(--hero-fill-accent)"
        />
        <path
          d="M -40 720 C 260 660, 420 510, 720 475 C 1020 440, 1180 270, 1480 185"
          stroke="var(--hero-stroke-primary)"
          stroke-width="2"
        />
        <path
          d="M -40 795 C 290 730, 520 620, 820 545 C 1100 475, 1260 355, 1480 285"
          stroke="var(--hero-stroke-accent)"
          stroke-width="1.75"
          stroke-dasharray="7 6"
        />
        <circle cx="420" cy="548" r="5" fill="var(--hero-stroke-primary)" />
        <circle cx="420" cy="548" r="11" stroke="var(--hero-stroke-primary)" stroke-width="1.25" />
        <circle cx="720" cy="475" r="5.5" fill="var(--hero-stroke-primary)" />
        <circle cx="720" cy="475" r="12" stroke="var(--hero-stroke-primary)" stroke-width="1.25" />
        <circle cx="1120" cy="312" r="5" fill="var(--hero-stroke-accent)" />
        <circle cx="1120" cy="312" r="11" stroke="var(--hero-stroke-accent)" stroke-width="1.25" />
      </svg>
      <header style="position: sticky; top: 0; z-index: 20; background: var(--surface); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); border-bottom: 1px solid var(--border-subtle);">
        <div class="header-inner">
          <div style="display: flex; align-items: center; gap: 20px;">
            <a routerLink="/" style="text-decoration: none; color: var(--text); font-size: 18px; font-weight: 800; display: flex; align-items: center; gap: 8px;">
              <span style="width: 32px; height: 32px; border-radius: 9px; background: var(--primary); color: #fff; display: inline-flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 800;">
                EF
              </span>
              <span>Expense<span style="color: var(--primary);">Flow</span></span>
            </a>

            @if (auth.currentUser(); as user) {
              <nav style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
                @if (user.role !== 'Admin') {
                  <a
                    routerLink="/expenses"
                    routerLinkActive="active-link"
                    class="btn btn-outline"
                    style="padding: 6px 12px; border-color: transparent;"
                  >
                    Mis Gastos
                  </a>
                }
                @if (user.role === 'Manager' || user.role === 'Admin') {
                  <a
                    routerLink="/approvals"
                    routerLinkActive="active-link"
                    class="btn btn-outline"
                    style="padding: 6px 12px; border-color: transparent;"
                  >
                    Aprobaciones
                  </a>
                }
                @if (user.role === 'Admin') {
                  <a
                    routerLink="/admin"
                    routerLinkActive="active-link"
                    class="btn btn-outline"
                    style="padding: 6px 12px; border-color: transparent;"
                  >
                    Administración
                  </a>
                }
              </nav>
            }
          </div>

          <div style="display: flex; align-items: center; gap: 10px;">
            @if (demoMode) {
              <span
                class="badge badge-pending"
                title="Datos locales persistidos en tu navegador. Backend .NET 8 + SQL Server disponible en GitHub."
                style="font-size: 11px;"
              >
                Modo Demo
              </span>
              <button
                type="button"
                class="btn btn-outline"
                (click)="resetDemo()"
                title="Restaurar datos iniciales de la demo"
                style="padding: 6px 10px; font-size: 12px;"
              >
                ↺ Reiniciar
              </button>
            }

            <button
              type="button"
              translate="no"
              class="btn btn-outline"
              (click)="toggleTheme()"
              [attr.aria-label]="dark() ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'"
              style="padding: 7px 12px;"
            >
              {{ dark() ? '☀ Claro' : '☾ Oscuro' }}
            </button>

            @if (auth.currentUser(); as user) {
              <span style="font-size: 12px; color: var(--text-muted); display: inline-flex; align-items: center; gap: 8px;">
                <strong style="color: var(--text);">{{ cleanDisplayName(user.fullName) }}</strong>
                <span translate="no" class="badge badge-role">{{ roleLabel(user.role) }}</span>
              </span>
              <button type="button" class="btn btn-outline" (click)="auth.logout()">Salir</button>
            }
          </div>
        </div>
      </header>

      <main style="flex: 1; position: relative; z-index: 1;">
        <router-outlet />
      </main>
      <app-toast-container />
    </div>
  `,
  styles: [
    `
      .active-link {
        background: var(--surface-muted) !important;
        border-color: var(--border-subtle) !important;
        font-weight: 700 !important;
      }
    `,
  ],
})
export class AppComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  readonly demoMode = environment.demoMode;
  readonly dark = signal(localStorage.getItem('expenseflow_theme') !== 'light');
  readonly roleLabel = roleLabel;

  ngOnInit() {
    this.applyTheme();
  }

  toggleTheme() {
    this.dark.update((v) => !v);
    localStorage.setItem('expenseflow_theme', this.dark() ? 'dark' : 'light');
    this.applyTheme();
  }

  cleanDisplayName(fullName: string): string {
    return fullName.replace(/\s*\((Empleado|Gerente|Admin|Administrador)\)\s*$/i, '').trim();
  }

  resetDemo() {
    resetDemoStore();
    this.toast.success('Datos de demostración restaurados.');
    this.auth.logout();
  }

  private applyTheme() {
    document.documentElement.classList.toggle('dark', this.dark());
  }
}
