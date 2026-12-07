import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { ToastContainerComponent } from './components/toast-container/toast-container.component';
import { AuthService } from './services/auth.service';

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
    <div style="min-height: 100vh; display: flex; flex-direction: column;">
      <header style="position: sticky; top: 0; z-index: 20; background: var(--surface); border-bottom: 1px solid var(--border-subtle);">
        <div class="container" style="padding: 12px 16px; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px;">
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
            <button
              type="button"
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
                <span class="badge badge-role">{{ roleLabel(user.role) }}</span>
              </span>
              <button type="button" class="btn btn-outline" (click)="auth.logout()">Salir</button>
            }
          </div>
        </div>
      </header>

      <main style="flex: 1;">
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
  readonly dark = signal(localStorage.getItem('expenseflow_theme') !== 'light');

  ngOnInit() {
    this.applyTheme();
  }

  toggleTheme() {
    this.dark.update((v) => !v);
    localStorage.setItem('expenseflow_theme', this.dark() ? 'dark' : 'light');
    this.applyTheme();
  }

  cleanDisplayName(fullName: string): string {
    return fullName.replace(/\s*\((Empleado|Gerente|Admin)\)\s*$/i, '').trim();
  }

  roleLabel(role: string): string {
    const map: Record<string, string> = {
      Employee: 'Empleado',
      Manager: 'Gerente',
      Admin: 'Admin',
    };
    return map[role] || role;
  }

  private applyTheme() {
    document.documentElement.classList.toggle('dark', this.dark());
  }
}
