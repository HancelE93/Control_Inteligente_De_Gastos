import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ReceiptModalComponent } from '../../components/receipt-modal/receipt-modal.component';
import { DepartmentSummary, ExpenseRequest } from '../../models/expense.model';
import { ExpenseService } from '../../services/expense.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-approvals',
  standalone: true,
  imports: [CommonModule, FormsModule, ReceiptModalComponent],
  template: `
    <div class="container">
      <div style="margin-bottom: 22px;">
        <h1 style="margin: 0; font-size: 26px; font-weight: 800; letter-spacing: -0.02em;">
          Bandeja de Aprobaciones & Presupuesto
        </h1>
        <p style="margin: 4px 0 0; font-size: 13px; color: var(--text-muted);">
          Control presupuestario por departamento y revisión de solicitudes pendientes.
        </p>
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
                {{ dept.approvedAmount | currency:'USD':'symbol':'1.2-2' }}
                <span style="font-size: 12px; font-weight: 500; color: var(--text-muted);">
                  / {{ dept.monthlyBudget | currency:'USD':'symbol':'1.0-0' }}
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
                <span>Disponible: <strong style="color: var(--text);">{{ availableBudget(dept) | currency:'USD':'symbol':'1.2-2' }}</strong></span>
                <span>Pendiente: <strong>{{ dept.pendingAmount | currency:'USD':'symbol':'1.2-2' }}</strong></span>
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

      <h2 style="margin: 0 0 12px; font-size: 17px; font-weight: 700;">
        Solicitudes Pendientes ({{ pendingExpenses().length }})
      </h2>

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
      } @else if (pendingExpenses().length === 0) {
        <div class="card" style="text-align: center; padding: 44px; color: var(--text-muted);">
          <p style="margin: 0 0 4px; font-weight: 700; color: var(--text);">¡Todo al día!</p>
          <p style="margin: 0; font-size: 13px;">No hay solicitudes pendientes de revisión.</p>
        </div>
      } @else {
        <div style="display: flex; flex-direction: column; gap: 12px;">
          @for (item of pendingExpenses(); track item.id) {
            <div class="card">
              <div style="display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px;">
                <div>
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
                </div>

                <div style="display: flex; flex-direction: column; align-items: flex-end; gap: 6px;">
                  <div class="tabular-nums" style="font-size: 22px; font-weight: 800;">
                    {{ item.amount | currency:'USD':'symbol':'1.2-2' }}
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
  private readonly expenseService = inject(ExpenseService);
  private readonly toast = inject(ToastService);

  readonly pendingExpenses = signal<ExpenseRequest[]>([]);
  readonly summary = signal<DepartmentSummary[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly reviewingId = signal<string | null>(null);
  readonly selectedReceipt = signal<ExpenseRequest | null>(null);
  readonly comments: Record<string, string> = {};
  readonly commentErrors: Record<string, string> = {};

  ngOnInit() {
    this.loadAll();
  }

  loadAll() {
    this.loading.set(true);
    this.error.set('');
    this.expenseService.getExpenses('Pending').subscribe({
      next: (items) => {
        this.pendingExpenses.set(items);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err?.error?.error || 'Error cargando pendientes');
        this.loading.set(false);
      },
    });

    this.expenseService.getSummary().subscribe({
      next: (data) => this.summary.set(data),
    });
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
