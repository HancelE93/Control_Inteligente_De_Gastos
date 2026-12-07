import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ReceiptModalComponent } from '../../components/receipt-modal/receipt-modal.component';
import { formatUsd, statusLabel } from '../../core/format';
import {
  DepartmentSummary,
  ExpenseCategoryPolicy,
  ExpenseRequest,
} from '../../models/expense.model';
import { AuthService } from '../../services/auth.service';
import { ExcelExportService } from '../../services/excel-export.service';
import { ExpenseService } from '../../services/expense.service';
import { PdfExportService } from '../../services/pdf-export.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-approvals',
  standalone: true,
  imports: [CommonModule, FormsModule, ReceiptModalComponent],
  template: `
    <div class="container">
      <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 22px;">
        <div>
          <h1 style="margin: 0; font-size: 26px; font-weight: 800; letter-spacing: -0.02em;">
            Bandeja de Aprobaciones & Presupuesto
          </h1>
          <p style="margin: 4px 0 0; font-size: 13px; color: var(--text-muted);">
            Control presupuestario por departamento, políticas de gasto e historial de decisiones.
          </p>
        </div>

        @if (resolvedExpenses().length > 0) {
          <div style="display: flex; gap: 8px; flex-wrap: wrap;">
            <button type="button" class="btn btn-outline" (click)="exportResolvedExcel()">
              ↓ Exportar Excel
            </button>
            <button type="button" class="btn btn-outline" (click)="exportResolvedPdf()">
              ↓ Exportar PDF
            </button>
          </div>
        }
      </div>

      @if (loading()) {
        <div class="kpi-grid">
          <div class="skeleton" style="height: 120px;"></div>
          <div class="skeleton" style="height: 120px;"></div>
          <div class="skeleton" style="height: 120px;"></div>
        </div>
      } @else if (summary().length > 0) {
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(245px, 1fr)); gap: 14px; margin-bottom: 26px;">
          @for (dept of summary(); track dept.departmentId) {
            <div class="card">
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <span style="font-size: 14px; font-weight: 700;">{{ dept.departmentName }}</span>
                <span
                  class="badge tabular-nums"
                  [style.background]="budgetColor(dept) + '22'"
                  [style.color]="budgetColor(dept)"
                >
                  {{ budgetPercent(dept) }}% usado
                </span>
              </div>

              <div class="tabular-nums" style="margin-top: 10px; font-size: 20px; font-weight: 800;">
                {{ formatUsd(dept.approvedAmount) }}
                <span style="font-size: 12px; font-weight: 500; color: var(--text-muted);">
                  / {{ formatUsd(dept.monthlyBudget) }}
                </span>
              </div>

              <div style="margin-top: 8px; height: 8px; border-radius: 999px; background: var(--surface-muted); overflow: hidden;">
                <div
                  style="height: 100%; border-radius: 999px; transition: width 0.4s ease;"
                  [style.background]="budgetColor(dept)"
                  [style.width.%]="budgetPercent(dept)"
                ></div>
              </div>

              <div class="tabular-nums" style="margin-top: 10px; display: flex; justify-content: space-between; font-size: 11px; color: var(--text-muted);">
                <span>Disponible: <strong style="color: var(--text);">{{ formatUsd(availableBudget(dept)) }}</strong></span>
                <span>Pendiente: <strong>{{ formatUsd(dept.pendingAmount) }}</strong></span>
              </div>

              @if (dept.pendingAmount > availableBudget(dept)) {
                <p style="margin: 8px 0 0; font-size: 11px; font-weight: 600; color: var(--badge-rejected-fg);">
                  ⚠ Las solicitudes pendientes exceden el saldo disponible.
                </p>
              }
            </div>
          }
        </div>
      }

      <div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 16px;">
        <div style="display: flex; gap: 8px;">
          <button
            type="button"
            class="btn"
            [class.btn-primary]="activeTab() === 'pending'"
            [class.btn-outline]="activeTab() !== 'pending'"
            (click)="activeTab.set('pending')"
          >
            Solicitudes Pendientes ({{ filteredPending().length }})
          </button>
          <button
            type="button"
            class="btn"
            [class.btn-primary]="activeTab() === 'history'"
            [class.btn-outline]="activeTab() !== 'history'"
            (click)="activeTab.set('history')"
          >
            Historial / Resueltas ({{ filteredResolved().length }})
          </button>
        </div>

        <div style="display: flex; flex-wrap: wrap; gap: 8px; align-items: center;">
          <select
            class="input"
            style="width: auto; min-width: 145px; font-size: 13px; padding: 8px 10px;"
            [ngModel]="filterDepartment()"
            (ngModelChange)="filterDepartment.set($event)"
          >
            <option value="All">Todos los deptos.</option>
            @for (dept of summary(); track dept.departmentId) {
              <option [value]="dept.departmentName">{{ dept.departmentName }}</option>
            }
          </select>

          <select
            class="input"
            style="width: auto; min-width: 140px; font-size: 13px; padding: 8px 10px;"
            [ngModel]="filterCategory()"
            (ngModelChange)="filterCategory.set($event)"
          >
            <option value="All">Todas las categ.</option>
            @for (cat of categories(); track cat.id) {
              <option [value]="cat.name">{{ cat.name }}</option>
            }
          </select>

          <input
            class="input"
            style="width: 210px; font-size: 13px; padding: 8px 12px;"
            type="text"
            [ngModel]="search()"
            (ngModelChange)="search.set($event)"
            placeholder="Buscar código o empleado..."
          />
        </div>
      </div>

      @if (error()) {
        <div class="alert-error" role="alert" style="margin-bottom: 14px;">
          {{ error() }}
        </div>
      }

      @if (loading()) {
        <div style="display: flex; flex-direction: column; gap: 12px;">
          <div class="skeleton" style="height: 130px;"></div>
          <div class="skeleton" style="height: 130px;"></div>
        </div>
      } @else if (activeTab() === 'pending') {
        <div style="display: flex; flex-direction: column; gap: 12px;">
          @for (item of filteredPending(); track item.id) {
            <div class="card">
              <div style="display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px;">
                <div style="flex: 1; min-width: 240px;">
                  <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-bottom: 6px;">
                    <span style="font-family: monospace; font-size: 12px; font-weight: 700; color: var(--badge-role-fg); background: var(--badge-role-bg); padding: 2px 8px; border-radius: 6px;">
                      {{ item.requestCode }}
                    </span>
                    <span class="badge badge-pending">Pendiente</span>
                    <span style="font-size: 12px; color: var(--text-muted);">
                      {{ item.employeeName }} • {{ item.departmentName }}
                    </span>
                  </div>
                  <h3 style="margin: 0; font-size: 16px; font-weight: 700;">{{ item.title }}</h3>
                  @if (item.description) {
                    <p style="margin: 4px 0 0; font-size: 13px; color: var(--text-muted);">
                      {{ item.description }}
                    </p>
                  }

                  @if (policyWarning(item); as warning) {
                    <div style="margin-top: 8px; padding: 7px 10px; border-radius: 8px; background: var(--badge-pending-bg); color: var(--badge-pending-fg); font-size: 12px; font-weight: 600;">
                      {{ warning }}
                    </div>
                  }
                </div>

                <div style="display: flex; flex-direction: column; align-items: flex-end; gap: 6px;">
                  <div class="tabular-nums" style="font-size: 22px; font-weight: 800;">
                    {{ formatUsd(item.amount) }}
                  </div>
                  <div style="font-size: 11px; color: var(--text-muted);">
                    {{ item.category }} • {{ item.expenseDate | date:'dd/MM/yyyy' }}
                  </div>
                  <button
                    type="button"
                    class="btn btn-outline"
                    style="padding: 5px 10px; font-size: 11px;"
                    (click)="selectedReceipt.set(item)"
                  >
                    Ver comprobante
                  </button>
                </div>
              </div>

              <div style="margin-top: 14px; padding-top: 14px; border-top: 1px solid var(--border-subtle); display: flex; flex-wrap: wrap; gap: 10px; align-items: center;">
                <input
                  class="input"
                  style="flex: 1; min-width: 220px;"
                  type="text"
                  [(ngModel)]="comments[item.id]"
                  (ngModelChange)="clearCommentError(item.id)"
                  placeholder="Comentario (opcional al aprobar, obligatorio al rechazar)..."
                />
                <button
                  type="button"
                  class="btn btn-success"
                  [disabled]="reviewingId() === item.id"
                  (click)="review(item.id, true)"
                >
                  ✓ Aprobar
                </button>
                <button
                  type="button"
                  class="btn btn-danger"
                  [disabled]="reviewingId() === item.id"
                  (click)="review(item.id, false)"
                >
                  ✕ Rechazar
                </button>
              </div>

              @if (commentErrors[item.id]) {
                <p style="margin: 8px 0 0; font-size: 12px; font-weight: 600; color: var(--badge-rejected-fg);">
                  {{ commentErrors[item.id] }}
                </p>
              }
            </div>
          } @empty {
            <div class="card" style="text-align: center; padding: 44px; color: var(--text-muted);">
              <p style="margin: 0 0 4px; font-weight: 700; color: var(--text);">¡Todo al día!</p>
              <p style="margin: 0; font-size: 13px;">No hay solicitudes pendientes con estos filtros.</p>
            </div>
          }
        </div>
      } @else {
        <div style="display: flex; flex-direction: column; gap: 12px;">
          @for (item of filteredResolved(); track item.id) {
            <div class="card" style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 14px;">
              <div style="flex: 1; min-width: 240px;">
                <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-bottom: 6px;">
                  <span style="font-family: monospace; font-size: 12px; font-weight: 700; color: var(--badge-role-fg); background: var(--badge-role-bg); padding: 2px 8px; border-radius: 6px;">
                    {{ item.requestCode }}
                  </span>
                  <span class="badge" [ngClass]="'badge-' + item.status.toLowerCase()">
                    {{ statusLabel(item.status) }}
                  </span>
                  <span style="font-size: 12px; color: var(--text-muted);">
                    {{ item.employeeName }} • {{ item.departmentName }} • {{ item.category }}
                  </span>
                </div>
                <h3 style="margin: 0; font-size: 15px; font-weight: 700;">{{ item.title }}</h3>
                @if (item.reviewComment || item.reviewedByName) {
                  <p style="margin: 6px 0 0; font-size: 12px; color: var(--text-muted); background: var(--surface-muted); padding: 6px 10px; border-radius: 8px;">
                    <strong>{{ item.reviewedByName || 'Gerencia' }}:</strong>
                    {{ item.reviewComment || 'Sin comentario adicional.' }}
                  </p>
                }
              </div>

              <div style="display: flex; flex-direction: column; align-items: flex-end; gap: 6px;">
                <div class="tabular-nums" style="font-size: 19px; font-weight: 800;">
                  {{ formatUsd(item.amount) }}
                </div>
                <div style="font-size: 11px; color: var(--text-muted);">
                  Resuelta: {{ (item.reviewedAt || item.expenseDate) | date:'dd/MM/yyyy' }}
                </div>
                <button
                  type="button"
                  class="btn btn-outline"
                  style="padding: 5px 10px; font-size: 11px;"
                  (click)="selectedReceipt.set(item)"
                >
                  Ver comprobante
                </button>
              </div>
            </div>
          } @empty {
            <div class="card" style="text-align: center; padding: 44px; color: var(--text-muted);">
              No hay solicitudes resueltas con estos filtros.
            </div>
          }
        </div>
      }

      <app-receipt-modal
        [expense]="selectedReceipt()"
        (closed)="selectedReceipt.set(null)"
      />
    </div>
  `,
})
export class ApprovalsComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly expenseService = inject(ExpenseService);
  private readonly excelExport = inject(ExcelExportService);
  private readonly pdfExport = inject(PdfExportService);
  private readonly toast = inject(ToastService);

  readonly formatUsd = formatUsd;
  readonly statusLabel = statusLabel;

  readonly allExpenses = signal<ExpenseRequest[]>([]);
  readonly summary = signal<DepartmentSummary[]>([]);
  readonly categories = signal<ExpenseCategoryPolicy[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly activeTab = signal<'pending' | 'history'>('pending');
  readonly filterDepartment = signal('All');
  readonly filterCategory = signal('All');
  readonly search = signal('');
  readonly reviewingId = signal<string | null>(null);
  readonly selectedReceipt = signal<ExpenseRequest | null>(null);
  readonly comments: Record<string, string> = {};
  readonly commentErrors: Record<string, string> = {};

  readonly pendingExpenses = computed(() =>
    this.allExpenses().filter((e) => e.status === 'Pending')
  );

  readonly resolvedExpenses = computed(() =>
    this.allExpenses().filter((e) => e.status === 'Approved' || e.status === 'Rejected')
  );

  readonly filteredPending = computed(() => this.applyFilters(this.pendingExpenses()));
  readonly filteredResolved = computed(() => this.applyFilters(this.resolvedExpenses()));

  ngOnInit() {
    this.loadAll();
    this.expenseService.getCategories().subscribe({
      next: (cats) => this.categories.set(cats),
    });
  }

  private applyFilters(list: ExpenseRequest[]): ExpenseRequest[] {
    const dept = this.filterDepartment();
    const cat = this.filterCategory();
    const term = this.search().trim().toLowerCase();

    return list.filter((e) => {
      if (dept !== 'All' && e.departmentName !== dept) return false;
      if (cat !== 'All' && e.category !== cat) return false;
      if (!term) return true;
      return (
        e.requestCode.toLowerCase().includes(term) ||
        e.title.toLowerCase().includes(term) ||
        e.employeeName.toLowerCase().includes(term)
      );
    });
  }

  loadAll() {
    this.loading.set(true);
    this.error.set('');
    this.expenseService.getExpenses().subscribe({
      next: (items) => {
        this.allExpenses.set(items);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err?.error?.error || 'Error cargando solicitudes');
        this.loading.set(false);
      },
    });

    this.expenseService.getSummary().subscribe({
      next: (data) => this.summary.set(data),
    });
  }

  policyWarning(item: ExpenseRequest): string | null {
    const warnings: string[] = [];
    const policy = this.categories().find((c) => c.name === item.category);
    if (policy && item.amount > policy.maxSuggestedAmount) {
      warnings.push(
        `Supera el límite sugerido de ${item.category} (${formatUsd(policy.maxSuggestedAmount)})`
      );
    }

    const dept = this.summary().find((d) => d.departmentId === item.departmentId);
    if (dept) {
      const avail = this.availableBudget(dept);
      if (item.amount > avail) {
        warnings.push('Excede el presupuesto disponible del departamento');
      } else if (avail > 0 && item.amount >= avail * 0.5) {
        warnings.push('Compromete más del 50% del saldo disponible');
      }
    }

    return warnings.length > 0 ? `⚠ ${warnings.join(' • ')}` : null;
  }

  clearCommentError(id: string) {
    delete this.commentErrors[id];
  }

  review(id: string, approve: boolean) {
    const comment = (this.comments[id] || '').trim();
    if (!approve && !comment) {
      this.commentErrors[id] = 'Debes ingresar un motivo para rechazar la solicitud.';
      return;
    }

    this.reviewingId.set(id);
    this.expenseService.reviewExpense(id, { approve, comment }).subscribe({
      next: () => {
        this.reviewingId.set(null);
        if (approve) {
          this.toast.success('Solicitud aprobada correctamente.');
        } else {
          this.toast.info('Solicitud rechazada con motivo registrado.');
        }
        this.loadAll();
      },
      error: (err) => {
        this.toast.error(err?.error?.error || 'Error al procesar revisión');
        this.reviewingId.set(null);
      },
    });
  }

  async exportResolvedExcel() {
    await this.excelExport.exportExpenses(
      this.filteredResolved(),
      'Historial de Aprobaciones y Rechazos',
      this.auth.currentUser()?.fullName || 'Gerente',
      'ExpenseFlow_Aprobaciones'
    );
    this.toast.success('Reporte Excel (.xlsx) descargado.');
  }

  async exportResolvedPdf() {
    await this.pdfExport.exportExpenses(
      this.filteredResolved(),
      'Historial de Aprobaciones y Presupuesto',
      this.auth.currentUser()?.fullName || 'Gerente',
      'ExpenseFlow_Aprobaciones'
    );
    this.toast.success('Reporte PDF (.pdf) descargado.');
  }

  availableBudget(dept: DepartmentSummary): number {
    return Math.max(0, dept.monthlyBudget - dept.approvedAmount);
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
