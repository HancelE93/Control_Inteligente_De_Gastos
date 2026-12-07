import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './services/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div style="min-height: 100vh; display: flex; flex-direction: column;">
      <header style="position: sticky; top: 0; z-index: 20; background: var(--surface); border-bottom: 1px solid var(--border);">
        <div class="container" style="padding: 12px 16px; display: flex; align-items: center; justify-content: space-between; gap: 12px;">
          <div style="display: flex; align-items: center; gap: 20px;">
            <a routerLink="/" style="text-decoration: none; color: var(--text); font-size: 18px; font-weight: 800; display: flex; align-items: center; gap: 8px;">
              <span style="width: 30px; height: 30px; border-radius: 8px; background: var(--primary); color: #fff; display: inline-flex; align-items: center; justify-content: center; font-size: 14px;">
                EF
              </span>
              <span>Expense<span style="color: var(--primary);">Flow</span></span>
            </a>

            @if (auth.isAuthenticated()) {
              <nav style="display: flex; align-items: center; gap: 6px;">
                <a
                  routerLink="/expenses"
                  routerLinkActive="active-link"
                  class="btn btn-outline"
                  style="padding: 6px 12px; border-color: transparent;"
                >
                  Mis Gastos
                </a>
                @if (auth.isApprover()) {
                  <a
                    routerLink="/approvals"
                    routerLinkActive="active-link"
                    class="btn btn-outline"
                    style="padding: 6px 12px; border-color: transparent;"
                  >
                    Aprobaciones
                  </a>
                }
              </nav>
            }
          </div>

          <div style="display: flex; align-items: center; gap: 10px;">
            <button type="button" class="btn btn-outline" (click)="toggleTheme()" style="padding: 7px 10px;">
              {{ dark() ? '☀ Claro' : '☾ Oscuro' }}
            </button>

            @if (auth.currentUser(); as user) {
              <span style="font-size: 12px; color: var(--text-muted); display: inline-flex; align-items: center; gap: 6px;">
                <strong>{{ user.fullName }}</strong>
                <span class="badge badge-pending">{{ user.role }}</span>
              </span>
              <button type="button" class="btn btn-outline" (click)="auth.logout()">Salir</button>
            }
          </div>
        </div>
      </header>

      <main style="flex: 1;">
        <router-outlet />
      </main>
    </div>
  `,
  styles: [
    `
      .active-link {
        background: var(--surface-muted) !important;
        border-color: var(--border) !important;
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

  private applyTheme() {
    document.documentElement.classList.toggle('dark', this.dark());
  }
}
