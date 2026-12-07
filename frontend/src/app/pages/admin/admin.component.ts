import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AdminUser, DepartmentSummary } from '../../models/expense.model';
import { ExpenseService } from '../../services/expense.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="container">
      <div style="margin-bottom: 22px;">
        <h1 style="margin: 0; font-size: 26px; font-weight: 800; letter-spacing: -0.02em;">
          Administración Corporativa
        </h1>
        <p style="margin: 4px 0 0; font-size: 13px; color: var(--text-muted);">
          Gestión de presupuestos mensuales por departamento y directorio de usuarios.
        </p>
      </div>

      @if (error()) {
        <div class="alert-error" role="alert" style="margin-bottom: 16px;">
          {{ error() }}
        </div>
      }

      @if (loading()) {
        <div class="kpi-grid">
          <div class="skeleton" style="height: 92px;"></div>
          <div class="skeleton" style="height: 92px;"></div>
          <div class="skeleton" style="height: 92px;"></div>
        </div>
      } @else {
        <div class="kpi-grid">
          <div class="card">
            <div class="kpi-label">Presupuesto Global</div>
            <div class="kpi-value">{{ totalBudget() | currency:'USD':'symbol':'1.0-0' }}</div>
          </div>
          <div class="card">
            <div class="kpi-label">Ejecutado (Aprobado)</div>
            <div class="kpi-value" style="color: var(--badge-approved-fg);">
              {{ totalApproved() | currency:'USD':'symbol':'1.2-2' }}
            </div>
          </div>
          <div class="card">
            <div class="kpi-label">Usuarios Activos</div>
            <div class="kpi-value">{{ users().length }}</div>
          </div>
        </div>

        @if (summary().length > 0) {
          <div class="card" style="margin-bottom: 26px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; flex-wrap: wrap; gap: 8px;">
              <h2 style="margin: 0; font-size: 15px; font-weight: 700;">
                Comparativo Ejecutivo: Asignado vs. Ejecutado
              </h2>
              <div style="display: flex; gap: 14px; font-size: 11px; color: var(--text-muted);">
                <span style="display: inline-flex; align-items: center; gap: 5px;">
                  <span style="width: 10px; height: 10px; border-radius: 3px; background: var(--border);"></span>
                  Asignado
                </span>
                <span style="display: inline-flex; align-items: center; gap: 5px;">
                  <span style="width: 10px; height: 10px; border-radius: 3px; background: #10b981;"></span>
                  Ejecutado
                </span>
              </div>
            </div>

            <div style="display: flex; flex-direction: column; gap: 14px;">
              @for (dept of summary(); track dept.departmentId) {
                <div>
                  <div style="display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 5px;">
                    <span style="font-weight: 700;">{{ dept.departmentName }}</span>
                    <span class="tabular-nums" style="color: var(--text-muted);">
                      {{ dept.approvedAmount | currency:'USD':'symbol':'1.2-2' }} /
                      {{ dept.monthlyBudget | currency:'USD':'symbol':'1.0-0' }}
                      ({{ budgetPercent(dept) }}%)
                    </span>
                  </div>
                  <div style="height: 10px; border-radius: 999px; background: var(--surface-muted); border: 1px solid var(--border-subtle); overflow: hidden;">
                    <div
                      style="height: 100%; border-radius: 999px; transition: width 0.4s ease;"
                      [style.width.%]="budgetPercent(dept)"
                      [style.background]="budgetColor(dept)"
                    ></div>
                  </div>
                </div>
              }
            </div>
          </div>
        }
      }

      <h2 style="margin: 0 0 12px; font-size: 17px; font-weight: 700;">
        Presupuestos por Departamento
      </h2>

      @if (loading()) {
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 14px; margin-bottom: 28px;">
          <div class="skeleton" style="height: 170px;"></div>
          <div class="skeleton" style="height: 170px;"></div>
        </div>
      } @else {
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 14px; margin-bottom: 28px;">
          @for (dept of summary(); track dept.departmentId) {
            <div class="card">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
                <strong style="font-size: 15px;">{{ dept.departmentName }}</strong>
                <span
                  class="badge tabular-nums"
                  [style.background]="budgetColor(dept) + '22'"
                  [style.color]="budgetColor(dept)"
                >
                  {{ budgetPercent(dept) }}% usado
                </span>
              </div>

              <div class="tabular-nums" style="font-size: 12px; color: var(--text-muted); margin-bottom: 8px;">
                Ejecutado: <strong style="color: var(--text);">{{ dept.approvedAmount | currency:'USD':'symbol':'1.2-2' }}</strong> •
                Pendiente: <strong>{{ dept.pendingAmount | currency:'USD':'symbol':'1.2-2' }}</strong>
              </div>

              <div style="margin-bottom: 12px; height: 7px; border-radius: 999px; background: var(--surface-muted); overflow: hidden;">
                <div
                  style="height: 100%; border-radius: 999px; transition: width 0.4s ease;"
                  [style.width.%]="budgetPercent(dept)"
                  [style.background]="budgetColor(dept)"
                ></div>
              </div>

              <label style="display: block; font-size: 11px; font-weight: 700; color: var(--text-muted); margin-bottom: 4px;">
                Presupuesto Mensual (USD)
              </label>
              <div style="display: flex; gap: 8px;">
                <input
                  class="input tabular-nums"
                  type="number"
                  min="0"
                  step="100"
                  [(ngModel)]="budgetInputs[dept.departmentId]"
                />
                <button
                  type="button"
                  class="btn btn-primary"
                  [disabled]="savingId() === dept.departmentId"
                  (click)="saveBudget(dept.departmentId)"
                >
                  {{ savingId() === dept.departmentId ? 'Guardando...' : 'Guardar' }}
                </button>
              </div>
            </div>
          }
        </div>
      }

      <h2 style="margin: 0 0 12px; font-size: 17px; font-weight: 700;">
        Directorio de Usuarios y Roles
      </h2>

      @if (!loading() && users().length > 0) {
        <div class="card" style="padding: 0; overflow-x: auto;">
          <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
            <thead>
              <tr style="border-bottom: 1px solid var(--border-subtle); text-align: left; color: var(--text-muted); font-size: 11px; text-transform: uppercase;">
                <th style="padding: 12px 16px;">Colaborador</th>
                <th style="padding: 12px 16px;">Correo</th>
                <th style="padding: 12px 16px;">Departamento</th>
                <th style="padding: 12px 16px;">Rol</th>
              </tr>
            </thead>
            <tbody>
              @for (u of users(); track u.id) {
                <tr style="border-bottom: 1px solid var(--border-subtle);">
                  <td style="padding: 12px 16px; font-weight: 600;">{{ u.fullName }}</td>
                  <td style="padding: 12px 16px; color: var(--text-muted);">{{ u.email }}</td>
                  <td style="padding: 12px 16px;">{{ u.departmentName }}</td>
                  <td style="padding: 12px 16px;">
                    <span class="badge badge-role">{{ roleLabel(u.role) }}</span>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>
  `,
})
export class AdminComponent implements OnInit {
  private readonly expenseService = inject(ExpenseService);
  private readonly toast = inject(ToastService);

  readonly summary = signal<DepartmentSummary[]>([]);
  readonly users = signal<AdminUser[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly savingId = signal<string | null>(null);
  readonly budgetInputs: Record<string, number> = {};

  readonly totalBudget = computed(() =>
    this.summary().reduce((acc, d) => acc + d.monthlyBudget, 0)
  );

  readonly totalApproved = computed(() =>
    this.summary().reduce((acc, d) => acc + d.approvedAmount, 0)
  );

  ngOnInit() {
    this.load();
  }

  load() {
    this.loading.set(true);
    this.error.set('');
    this.expenseService.getSummary().subscribe({
      next: (data) => {
        this.summary.set(data);
        for (const d of data) {
          this.budgetInputs[d.departmentId] = d.monthlyBudget;
        }
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err?.error?.error || 'Error cargando presupuestos');
        this.loading.set(false);
      },
    });

    this.expenseService.getUsers().subscribe({
      next: (list) => this.users.set(list),
    });
  }

  saveBudget(deptId: string) {
    const val = Number(this.budgetInputs[deptId]);
    if (Number.isNaN(val) || val < 0) {
      this.toast.error('Ingresa un presupuesto válido mayor o igual a 0.');
      return;
    }

    this.savingId.set(deptId);

    this.expenseService.updateDepartmentBudget(deptId, val).subscribe({
      next: (updated) => {
        this.summary.update((list) =>
          list.map((d) =>
            d.departmentId === deptId
              ? { ...d, monthlyBudget: updated.monthlyBudget }
              : d
          )
        );
        this.toast.success(`Presupuesto de ${updated.name} actualizado.`);
        this.savingId.set(null);
      },
      error: (err) => {
        this.toast.error(err?.error?.error || 'No se pudo actualizar el presupuesto');
        this.savingId.set(null);
      },
    });
  }

  budgetPercent(dept: DepartmentSummary): number {
    if (!dept.monthlyBudget) return 0;
    return Math.min(100, Math.round((dept.approvedAmount / dept.monthlyBudget) * 100));
  }

  budgetColor(dept: DepartmentSummary): string {
    const pct = this.budgetPercent(dept);
    if (pct >= 90) return '#ef4444';
    if (pct >= 75) return '#f59e0b';
    return '#10b981';
  }

  roleLabel(role: string): string {
    const map: Record<string, string> = {
      Employee: 'Empleado',
      Manager: 'Gerente',
      Admin: 'Admin',
    };
    return map[role] || role;
  }
}
