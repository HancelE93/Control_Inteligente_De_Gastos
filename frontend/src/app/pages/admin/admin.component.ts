import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { formatUsd, roleLabel, statusLabel } from '../../core/format';
import {
  AdminUser,
  DepartmentSummary,
  ExpenseCategoryPolicy,
  ExpenseRequest,
  UserRole,
} from '../../models/expense.model';
import { AuthService } from '../../services/auth.service';
import { ExcelExportService } from '../../services/excel-export.service';
import { ExpenseService } from '../../services/expense.service';
import { PdfExportService } from '../../services/pdf-export.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="container">
      <div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 22px;">
        <div>
          <h1 style="margin: 0; font-size: 26px; font-weight: 800; letter-spacing: -0.02em;">
            Administración Corporativa
          </h1>
          <p style="margin: 4px 0 0; font-size: 13px; color: var(--text-muted);">
            Control presupuestario, gestión de usuarios RBAC, políticas de gasto y auditoría global.
          </p>
        </div>

        @if (summary().length > 0) {
          <div style="display: flex; gap: 8px; flex-wrap: wrap;">
            <button type="button" class="btn btn-outline" (click)="exportConsolidatedExcel()">
              ↓ Exportar Excel
            </button>
            <button type="button" class="btn btn-outline" (click)="exportConsolidatedPdf()">
              ↓ Exportar PDF
            </button>
          </div>
        }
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
            <div class="kpi-value">{{ formatUsd(totalBudget()) }}</div>
          </div>
          <div class="card">
            <div class="kpi-label">Ejecutado (Aprobado)</div>
            <div class="kpi-value" style="color: var(--badge-approved-fg);">
              {{ formatUsd(totalApproved()) }}
            </div>
          </div>
          <div class="card">
            <div class="kpi-label">Usuarios Activos</div>
            <div class="kpi-value">{{ activeUsersCount() }} / {{ users().length }}</div>
          </div>
        </div>
      }

      <div style="display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 20px;">
        <button
          type="button"
          class="btn"
          [class.btn-primary]="activeTab() === 'budgets'"
          [class.btn-outline]="activeTab() !== 'budgets'"
          (click)="activeTab.set('budgets')"
        >
          Presupuestos
        </button>
        <button
          type="button"
          class="btn"
          [class.btn-primary]="activeTab() === 'users'"
          [class.btn-outline]="activeTab() !== 'users'"
          (click)="activeTab.set('users')"
        >
          Usuarios y Roles ({{ users().length }})
        </button>
        <button
          type="button"
          class="btn"
          [class.btn-primary]="activeTab() === 'categories'"
          [class.btn-outline]="activeTab() !== 'categories'"
          (click)="activeTab.set('categories')"
        >
          Categorías y Políticas ({{ categories().length }})
        </button>
        <button
          type="button"
          class="btn"
          [class.btn-primary]="activeTab() === 'audit'"
          [class.btn-outline]="activeTab() !== 'audit'"
          (click)="activeTab.set('audit')"
        >
          Auditoría Global ({{ auditExpenses().length }})
        </button>
      </div>

      @if (activeTab() === 'budgets') {
        @if (!loading() && summary().length > 0) {
          <div class="card" style="margin-bottom: 24px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; flex-wrap: wrap; gap: 8px;">
              <h2 style="margin: 0; font-size: 15px; font-weight: 700;">
                Comparativo Ejecutivo: Asignado vs. Ejecutado
              </h2>
              <span class="tabular-nums" style="font-size: 12px; color: var(--text-muted);">
                Uso global: <strong>{{ globalUsagePercent() }}%</strong>
              </span>
            </div>

            <div style="display: flex; flex-direction: column; gap: 14px;">
              @for (dept of summary(); track dept.departmentId) {
                <div>
                  <div style="display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 5px;">
                    <span style="font-weight: 700;">{{ dept.departmentName }}</span>
                    <span class="tabular-nums" style="color: var(--text-muted);">
                      {{ formatUsd(dept.approvedAmount) }} /
                      {{ formatUsd(dept.monthlyBudget) }}
                      ({{ budgetPercent(dept) }}%)
                    </span>
                  </div>
                  <div style="height: 10px; border-radius: 999px; background: var(--surface-muted); border: 1px solid var(--border-subtle); overflow: hidden;">
                    <div
                      style="height: 100%; border-radius: 999px; transition: width 0.35s ease;"
                      [style.width.%]="budgetPercent(dept)"
                      [style.background]="budgetColor(dept)"
                    ></div>
                  </div>
                </div>
              }
            </div>
          </div>

          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 14px;">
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
                  Ejecutado: <strong style="color: var(--text);">{{ formatUsd(dept.approvedAmount) }}</strong> •
                  Pendiente: <strong>{{ formatUsd(dept.pendingAmount) }}</strong>
                </div>

                <div style="margin-bottom: 12px; height: 7px; border-radius: 999px; background: var(--surface-muted); overflow: hidden;">
                  <div
                    style="height: 100%; border-radius: 999px; transition: width 0.35s ease;"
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
      }

      @if (activeTab() === 'users') {
        <div class="card" style="margin-bottom: 20px;">
          <h2 style="margin: 0 0 12px; font-size: 15px; font-weight: 700;">
            Crear Nuevo Usuario
          </h2>
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 10px; align-items: end;">
            <div>
              <label style="display: block; font-size: 11px; font-weight: 600; margin-bottom: 4px;">Nombre completo</label>
              <input class="input" type="text" [(ngModel)]="newUser.fullName" placeholder="Ej. Ana Torres" />
            </div>
            <div>
              <label style="display: block; font-size: 11px; font-weight: 600; margin-bottom: 4px;">Correo corporativo</label>
              <input class="input" type="email" [(ngModel)]="newUser.email" placeholder="ana@expenseflow.dev" />
            </div>
            <div>
              <label style="display: block; font-size: 11px; font-weight: 600; margin-bottom: 4px;">Clave inicial</label>
              <input class="input" type="password" [(ngModel)]="newUser.password" placeholder="Mín. 6 chars" />
            </div>
            <div>
              <label style="display: block; font-size: 11px; font-weight: 600; margin-bottom: 4px;">Departamento</label>
              <select class="input" [(ngModel)]="newUser.departmentId">
                @for (d of summary(); track d.departmentId) {
                  <option [value]="d.departmentId">{{ d.departmentName }}</option>
                }
              </select>
            </div>
            <div>
              <label style="display: block; font-size: 11px; font-weight: 600; margin-bottom: 4px;">Rol</label>
              <select class="input" [(ngModel)]="newUser.role">
                <option value="Employee">Empleado</option>
                <option value="Manager">Gerente</option>
                <option value="Admin">Administrador</option>
              </select>
            </div>
            <button type="button" class="btn btn-primary" [disabled]="creatingUser()" (click)="createUser()">
              {{ creatingUser() ? 'Creando...' : '+ Crear Usuario' }}
            </button>
          </div>
        </div>

        <div class="card" style="padding: 0; overflow-x: auto;">
          <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
            <thead>
              <tr style="border-bottom: 1px solid var(--border-subtle); text-align: left; color: var(--text-muted); font-size: 11px; text-transform: uppercase;">
                <th style="padding: 12px 16px;">Colaborador</th>
                <th style="padding: 12px 16px;">Correo</th>
                <th style="padding: 12px 16px;">Departamento</th>
                <th style="padding: 12px 16px;">Rol</th>
                <th style="padding: 12px 16px;">Estado</th>
              </tr>
            </thead>
            <tbody>
              @for (u of users(); track u.id) {
                <tr style="border-bottom: 1px solid var(--border-subtle);">
                  <td style="padding: 12px 16px; font-weight: 600;">{{ u.fullName }}</td>
                  <td style="padding: 12px 16px; color: var(--text-muted);">{{ u.email }}</td>
                  <td style="padding: 12px 16px;">
                    <select
                      class="input"
                      style="padding: 5px 8px; font-size: 12px; width: auto;"
                      [ngModel]="u.departmentId"
                      (ngModelChange)="updateUser(u, { departmentId: $event })"
                    >
                      @for (d of summary(); track d.departmentId) {
                        <option [value]="d.departmentId">{{ d.departmentName }}</option>
                      }
                    </select>
                  </td>
                  <td style="padding: 12px 16px;">
                    <select
                      class="input"
                      style="padding: 5px 8px; font-size: 12px; width: auto;"
                      [ngModel]="u.role"
                      (ngModelChange)="updateUser(u, { role: $event })"
                    >
                      <option value="Employee">Empleado</option>
                      <option value="Manager">Gerente</option>
                      <option value="Admin">Administrador</option>
                    </select>
                  </td>
                  <td style="padding: 12px 16px;">
                    <button
                      type="button"
                      class="btn"
                      style="padding: 5px 10px; font-size: 11px;"
                      [class.btn-success]="u.isActive"
                      [class.btn-danger]="!u.isActive"
                      [disabled]="u.id === auth.currentUser()?.id"
                      (click)="updateUser(u, { isActive: !u.isActive })"
                    >
                      {{ u.isActive ? 'Activo' : 'Inactivo' }}
                    </button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }

      @if (activeTab() === 'categories') {
        <div class="card" style="margin-bottom: 20px;">
          <h2 style="margin: 0 0 12px; font-size: 15px; font-weight: 700;">
            Nueva Categoría y Política de Gasto
          </h2>
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 10px; align-items: end;">
            <div>
              <label style="display: block; font-size: 11px; font-weight: 600; margin-bottom: 4px;">Nombre</label>
              <input class="input" type="text" [(ngModel)]="newCategory.name" placeholder="Ej. Capacitación" />
            </div>
            <div>
              <label style="display: block; font-size: 11px; font-weight: 600; margin-bottom: 4px;">Límite sugerido (USD)</label>
              <input class="input tabular-nums" type="number" min="1" [(ngModel)]="newCategory.maxSuggestedAmount" />
            </div>
            <label style="display: flex; align-items: center; gap: 8px; font-size: 13px; padding-bottom: 10px;">
              <input type="checkbox" [(ngModel)]="newCategory.requiresReceipt" />
              Exige comprobante
            </label>
            <button type="button" class="btn btn-primary" (click)="createCategory()">
              + Agregar Categoría
            </button>
          </div>
        </div>

        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 14px;">
          @for (cat of categories(); track cat.id) {
            <div class="card">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
                <strong style="font-size: 15px;">{{ cat.name }}</strong>
                <span class="badge" [class.badge-approved]="cat.isActive" [class.badge-draft]="!cat.isActive">
                  {{ cat.isActive ? 'Activa' : 'Inactiva' }}
                </span>
              </div>

              <label style="display: block; font-size: 11px; font-weight: 600; color: var(--text-muted); margin-bottom: 4px;">
                Monto máximo sugerido (USD)
              </label>
              <input
                class="input tabular-nums"
                type="number"
                [(ngModel)]="cat.maxSuggestedAmount"
                style="margin-bottom: 10px;"
              />

              <label style="display: flex; align-items: center; gap: 8px; font-size: 12px; margin-bottom: 12px;">
                <input type="checkbox" [(ngModel)]="cat.requiresReceipt" />
                Exigir comprobante adjunto
              </label>

              <div style="display: flex; gap: 8px;">
                <button type="button" class="btn btn-primary" style="flex: 1;" (click)="saveCategory(cat)">
                  Guardar
                </button>
                <button
                  type="button"
                  class="btn btn-outline"
                  (click)="cat.isActive = !cat.isActive; saveCategory(cat)"
                >
                  {{ cat.isActive ? 'Desactivar' : 'Activar' }}
                </button>
              </div>
            </div>
          }
        </div>
      }

      @if (activeTab() === 'audit') {
        <div class="card" style="padding: 0; overflow-x: auto;">
          <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
            <thead>
              <tr style="border-bottom: 1px solid var(--border-subtle); text-align: left; color: var(--text-muted); font-size: 11px; text-transform: uppercase;">
                <th style="padding: 12px 14px;">Código</th>
                <th style="padding: 12px 14px;">Solicitante</th>
                <th style="padding: 12px 14px;">Depto.</th>
                <th style="padding: 12px 14px;">Concepto</th>
                <th style="padding: 12px 14px;">Monto</th>
                <th style="padding: 12px 14px;">Estado</th>
                <th style="padding: 12px 14px;">Revisor & Comentario</th>
              </tr>
            </thead>
            <tbody>
              @for (e of auditExpenses(); track e.id) {
                <tr style="border-bottom: 1px solid var(--border-subtle);">
                  <td style="padding: 12px 14px; font-family: monospace; font-weight: 700; color: var(--badge-role-fg);">
                    {{ e.requestCode }}
                  </td>
                  <td style="padding: 12px 14px; font-weight: 600;">{{ e.employeeName }}</td>
                  <td style="padding: 12px 14px;">{{ e.departmentName }}</td>
                  <td style="padding: 12px 14px;">{{ e.title }}</td>
                  <td class="tabular-nums" style="padding: 12px 14px; font-weight: 700;">
                    {{ formatUsd(e.amount) }}
                  </td>
                  <td style="padding: 12px 14px;">
                    <span class="badge" [ngClass]="'badge-' + e.status.toLowerCase()">
                      {{ statusLabel(e.status) }}
                    </span>
                  </td>
                  <td style="padding: 12px 14px; font-size: 12px; color: var(--text-muted);">
                    @if (e.reviewedByName) {
                      <strong>{{ e.reviewedByName }}:</strong> {{ e.reviewComment || 'Sin comentario' }}
                    } @else {
                      <span>—</span>
                    }
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="7" style="padding: 32px; text-align: center; color: var(--text-muted);">
                    No hay registros de auditoría.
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
  readonly auth = inject(AuthService);
  private readonly expenseService = inject(ExpenseService);
  private readonly excelExport = inject(ExcelExportService);
  private readonly pdfExport = inject(PdfExportService);
  private readonly toast = inject(ToastService);

  readonly formatUsd = formatUsd;
  readonly roleLabel = roleLabel;
  readonly statusLabel = statusLabel;

  readonly activeTab = signal<'budgets' | 'users' | 'categories' | 'audit'>('budgets');
  readonly summary = signal<DepartmentSummary[]>([]);
  readonly users = signal<AdminUser[]>([]);
  readonly categories = signal<ExpenseCategoryPolicy[]>([]);
  readonly auditExpenses = signal<ExpenseRequest[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly savingId = signal<string | null>(null);
  readonly creatingUser = signal(false);
  readonly budgetInputs: Record<string, number> = {};

  newUser: {
    fullName: string;
    email: string;
    password: string;
    role: UserRole;
    departmentId: string;
  } = {
    fullName: '',
    email: '',
    password: '',
    role: 'Employee',
    departmentId: '',
  };

  newCategory = {
    name: '',
    maxSuggestedAmount: 300,
    requiresReceipt: true,
    isActive: true,
  };

  readonly totalBudget = computed(() =>
    this.summary().reduce((acc, d) => acc + d.monthlyBudget, 0)
  );

  readonly totalApproved = computed(() =>
    this.summary().reduce((acc, d) => acc + d.approvedAmount, 0)
  );

  readonly globalUsagePercent = computed(() => {
    const budget = this.totalBudget();
    if (!budget) return 0;
    return Math.min(100, Math.round((this.totalApproved() / budget) * 100));
  });

  readonly activeUsersCount = computed(() =>
    this.users().filter((u) => u.isActive).length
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
        if (!this.newUser.departmentId && data.length > 0) {
          this.newUser.departmentId = data[0].departmentId;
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

    this.expenseService.getCategories().subscribe({
      next: (cats) => this.categories.set(cats),
    });

    this.expenseService.getExpenses().subscribe({
      next: (items) => this.auditExpenses.set(items),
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

  createUser() {
    if (!this.newUser.fullName || !this.newUser.email || this.newUser.password.length < 6) {
      this.toast.error('Completa nombre, correo válido y contraseña (mín. 6 caracteres).');
      return;
    }

    this.creatingUser.set(true);
    this.expenseService.createUser(this.newUser).subscribe({
      next: (created) => {
        this.users.update((list) => [...list, created]);
        this.newUser = {
          fullName: '',
          email: '',
          password: '',
          role: 'Employee',
          departmentId: this.summary()[0]?.departmentId || '',
        };
        this.toast.success(`Usuario ${created.fullName} creado.`);
        this.creatingUser.set(false);
      },
      error: (err) => {
        this.toast.error(err?.error?.error || 'No se pudo crear el usuario');
        this.creatingUser.set(false);
      },
    });
  }

  updateUser(u: AdminUser, patch: { role?: UserRole; departmentId?: string; isActive?: boolean }) {
    this.expenseService.updateUser(u.id, patch).subscribe({
      next: (updated) => {
        this.users.update((list) =>
          list.map((item) => (item.id === u.id ? updated : item))
        );
        this.toast.success(`Usuario ${updated.fullName} actualizado.`);
      },
      error: (err) => {
        this.toast.error(err?.error?.error || 'No se pudo actualizar el usuario');
        this.load();
      },
    });
  }

  createCategory() {
    if (!this.newCategory.name.trim()) {
      this.toast.error('Ingresa un nombre para la categoría.');
      return;
    }

    this.expenseService.createCategory(this.newCategory).subscribe({
      next: (created) => {
        this.categories.update((list) => [...list, created]);
        this.newCategory = { name: '', maxSuggestedAmount: 300, requiresReceipt: true, isActive: true };
        this.toast.success(`Categoría ${created.name} creada.`);
      },
      error: (err) => this.toast.error(err?.error?.error || 'No se pudo crear la categoría'),
    });
  }

  saveCategory(cat: ExpenseCategoryPolicy) {
    this.expenseService
      .updateCategory(cat.id, {
        name: cat.name,
        maxSuggestedAmount: Number(cat.maxSuggestedAmount),
        requiresReceipt: cat.requiresReceipt,
        isActive: cat.isActive,
      })
      .subscribe({
        next: (updated) => {
          this.categories.update((list) =>
            list.map((c) => (c.id === cat.id ? updated : c))
          );
          this.toast.success(`Política de ${updated.name} guardada.`);
        },
        error: (err) => this.toast.error(err?.error?.error || 'Error guardando categoría'),
      });
  }

  async exportConsolidatedExcel() {
    await this.excelExport.exportAdminConsolidated(
      this.summary(),
      this.auditExpenses(),
      this.auth.currentUser()?.fullName || 'Administrador'
    );
    this.toast.success('Consolidado Excel (.xlsx) descargado.');
  }

  async exportConsolidatedPdf() {
    await this.pdfExport.exportAdminConsolidated(
      this.summary(),
      this.auditExpenses(),
      this.auth.currentUser()?.fullName || 'Administrador'
    );
    this.toast.success('Consolidado PDF (.pdf) descargado.');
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
}
