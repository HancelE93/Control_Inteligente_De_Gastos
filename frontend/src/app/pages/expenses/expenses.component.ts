import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ReceiptModalComponent } from '../../components/receipt-modal/receipt-modal.component';
import { ExpenseRequest } from '../../models/expense.model';
import { AuthService } from '../../services/auth.service';
import { ExpenseService } from '../../services/expense.service';
import { ToastService } from '../../services/toast.service';

interface CategorySlice {
  category: string;
  amount: number;
  percent: number;
  color: string;
}

const CATEGORY_COLORS: Record<string, string> = {
  Viajes: '#3b82f6',
  Software: '#8b5cf6',
  Alimentación: '#10b981',
  Equipamiento: '#f59e0b',
  Transporte: '#06b6d4',
};

@Component({
  selector: 'app-expenses',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, ReceiptModalComponent],
  template: `
    <div class="container">
      <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 20px;">
        <div>
          <h1 style="margin: 0; font-size: 26px; font-weight: 800; letter-spacing: -0.02em;">
            Mis Solicitudes de Gasto
          </h1>
          <p style="margin: 4px 0 0; font-size: 13px; color: var(--text-muted);">
            Registra viáticos, software o compras y haz seguimiento de su aprobación y reembolso.
          </p>
        </div>
        <div style="display: flex; gap: 8px; flex-wrap: wrap;">
          @if (filteredExpenses().length > 0) {
            <button type="button" class="btn btn-outline" (click)="exportCsv()">
              ↓ Exportar CSV
            </button>
          }
          <a routerLink="/expenses/new" class="btn btn-primary">+ Nueva Solicitud</a>
        </div>
      </div>

      @if (loading()) {
        <div class="kpi-grid">
          <div class="skeleton" style="height: 92px;"></div>
          <div class="skeleton" style="height: 92px;"></div>
          <div class="skeleton" style="height: 92px;"></div>
        </div>
      } @else if (allExpenses().length > 0) {
        <div class="kpi-grid">
          <div class="card">
            <div class="kpi-label">Total Solicitudes</div>
            <div class="kpi-value">{{ allExpenses().length }}</div>
          </div>
          <div class="card">
            <div class="kpi-label">Aprobado</div>
            <div class="kpi-value" style="color: var(--badge-approved-fg);">
              {{ approvedTotal() | currency:'USD':'symbol':'1.2-2' }}
            </div>
          </div>
          <div class="card">
            <div class="kpi-label">Pendiente de Revisión</div>
            <div class="kpi-value" style="color: var(--badge-pending-fg);">
              {{ pendingTotal() | currency:'USD':'symbol':'1.2-2' }}
            </div>
          </div>
        </div>

        <div class="card" style="margin-bottom: 22px;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px;">
            <h2 style="margin: 0; font-size: 14px; font-weight: 700;">
              Distribución de Gastos por Categoría
            </h2>
            <span class="tabular-nums" style="font-size: 12px; color: var(--text-muted);">
              Total registrado: <strong>{{ grandTotal() | currency:'USD':'symbol':'1.2-2' }}</strong>
            </span>
          </div>

          <div style="display: flex; flex-direction: column; gap: 10px;">
            @for (cat of categoryBreakdown(); track cat.category) {
              <div>
                <div style="display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 4px;">
                  <span style="font-weight: 600;">{{ cat.category }}</span>
                  <span class="tabular-nums" style="color: var(--text-muted);">
                    {{ cat.amount | currency:'USD':'symbol':'1.2-2' }} ({{ cat.percent }}%)
                  </span>
                </div>
                <div style="height: 8px; border-radius: 999px; background: var(--surface-muted); overflow: hidden;">
                  <div
                    style="height: 100%; border-radius: 999px; transition: width 0.35s ease;"
                    [style.width.%]="cat.percent"
                    [style.background]="cat.color"
                  ></div>
                </div>
              </div>
            }
          </div>
        </div>
      }

      <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 18px;">
        <div style="display: flex; flex-wrap: wrap; gap: 8px;">
          @for (s of statuses; track s.value) {
            <button
              type="button"
              class="btn"
              [class.btn-primary]="filterStatus() === s.value"
              [class.btn-outline]="filterStatus() !== s.value"
              (click)="setStatus(s.value)"
            >
              {{ s.label }}
            </button>
          }
        </div>

        <div style="display: flex; flex-wrap: wrap; gap: 8px; align-items: center;">
          <select
            class="input"
            style="width: auto; min-width: 145px; font-size: 13px; padding: 8px 10px;"
            [ngModel]="dateRange()"
            (ngModelChange)="setDateRange($event)"
          >
            <option value="all">Todas las fechas</option>
            <option value="thisMonth">Este mes</option>
            <option value="lastMonth">Mes pasado</option>
          </select>

          <input
            class="input"
            style="width: 230px; font-size: 13px; padding: 8px 12px;"
            type="text"
            [ngModel]="search()"
            (ngModelChange)="setSearch($event)"
            placeholder="Buscar código, título..."
          />
        </div>
      </div>

      @if (error()) {
        <div class="alert-error" role="alert" style="margin-bottom: 16px;">
          {{ error() }}
        </div>
      }

      @if (loading()) {
        <div style="display: flex; flex-direction: column; gap: 12px;">
          <div class="skeleton" style="height: 112px;"></div>
          <div class="skeleton" style="height: 112px;"></div>
          <div class="skeleton" style="height: 112px;"></div>
        </div>
      } @else if (filteredExpenses().length === 0) {
        <div class="card" style="text-align: center; padding: 48px;">
          <p style="margin: 0 0 6px; font-weight: 700;">No hay solicitudes con ese criterio</p>
          <p style="margin: 0 0 16px; font-size: 13px; color: var(--text-muted);">
            Prueba cambiando los filtros de fecha o estado, o registra una nueva solicitud.
          </p>
          <a routerLink="/expenses/new" class="btn btn-primary">Crear nueva solicitud</a>
        </div>
      } @else {
        <div style="display: flex; flex-direction: column; gap: 12px;">
          @for (item of paginatedExpenses(); track item.id) {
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
                    {{ item.category }} • {{ item.departmentName }}
                  </span>
                </div>

                <h3 style="margin: 0; font-size: 16px; font-weight: 700;">{{ item.title }}</h3>
                @if (item.description) {
                  <p style="margin: 4px 0 0; font-size: 13px; color: var(--text-muted);">
                    {{ item.description }}
                  </p>
                }
                @if (item.reviewComment || item.reviewedByName) {
                  <p style="margin: 8px 0 0; font-size: 12px; color: var(--text-muted); background: var(--surface-muted); padding: 8px 10px; border-radius: 8px; border: 1px solid var(--border-subtle);">
                    <strong>
                      {{ item.status === 'Rejected' ? 'Motivo de rechazo' : 'Revisión' }}
                      @if (item.reviewedByName) { ({{ item.reviewedByName }}) }:
                    </strong>
                    {{ item.reviewComment || 'Revisado sin comentario adicional.' }}
                  </p>
                }
              </div>

              <div style="display: flex; flex-direction: column; align-items: flex-end; gap: 8px;">
                <div class="tabular-nums" style="font-size: 20px; font-weight: 800;">
                  {{ item.amount | currency:'USD':'symbol':'1.2-2' }}
                </div>
                <div style="font-size: 11px; color: var(--text-muted);">
                  Fecha: {{ item.expenseDate | date:'dd/MM/yyyy' }}
                </div>

                <div style="display: flex; gap: 8px; flex-wrap: wrap; justify-content: flex-end;">
                  <button
                    type="button"
                    class="btn btn-outline"
                    style="padding: 6px 10px; font-size: 12px;"
                    (click)="selectedReceipt.set(item)"
                  >
                    Ver comprobante
                  </button>
                  @if (item.status === 'Draft') {
                    <button type="button" class="btn btn-primary" (click)="submitDraft(item.id)">
                      Enviar a aprobación
                    </button>
                  }
                  @if ((item.status === 'Draft' || item.status === 'Rejected' || item.status === 'Pending') && item.employeeId === auth.currentUser()?.id) {
                    <button type="button" class="btn btn-danger" (click)="remove(item)">
                      {{ item.status === 'Pending' ? 'Retirar' : 'Eliminar' }}
                    </button>
                  }
                </div>
              </div>
            </div>
          }
        </div>

        @if (totalPages() > 1) {
          <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 18px; font-size: 13px;">
            <span style="color: var(--text-muted);">
              Página <strong>{{ currentPage() }}</strong> de <strong>{{ totalPages() }}</strong>
              ({{ filteredExpenses().length }} registros)
            </span>
            <div style="display: flex; gap: 8px;">
              <button
                type="button"
                class="btn btn-outline"
                [disabled]="currentPage() === 1"
                (click)="currentPage.set(currentPage() - 1)"
              >
                ← Anterior
              </button>
              <button
                type="button"
                class="btn btn-outline"
                [disabled]="currentPage() === totalPages()"
                (click)="currentPage.set(currentPage() + 1)"
              >
                Siguiente →
              </button>
            </div>
          </div>
        }
      }

      <app-receipt-modal
        [expense]="selectedReceipt()"
        (closed)="selectedReceipt.set(null)"
      />
    </div>
  `,
})
export class ExpensesComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly expenseService = inject(ExpenseService);
  private readonly toast = inject(ToastService);

  readonly allExpenses = signal<ExpenseRequest[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly filterStatus = signal('All');
  readonly dateRange = signal<'all' | 'thisMonth' | 'lastMonth'>('all');
  readonly search = signal('');
  readonly currentPage = signal(1);
  readonly pageSize = 5;
  readonly selectedReceipt = signal<ExpenseRequest | null>(null);

  readonly filteredExpenses = computed(() => {
    const status = this.filterStatus();
    const range = this.dateRange();
    const term = this.search().trim().toLowerCase();
    const now = new Date();

    return this.allExpenses().filter((e) => {
      if (status !== 'All' && e.status !== status) return false;

      if (range !== 'all') {
        const d = new Date(e.expenseDate);
        if (range === 'thisMonth') {
          if (d.getMonth() !== now.getMonth() || d.getFullYear() !== now.getFullYear()) {
            return false;
          }
        } else if (range === 'lastMonth') {
          const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
          if (d.getMonth() !== prev.getMonth() || d.getFullYear() !== prev.getFullYear()) {
            return false;
          }
        }
      }

      if (!term) return true;
      return (
        e.title.toLowerCase().includes(term) ||
        e.requestCode.toLowerCase().includes(term) ||
        e.category.toLowerCase().includes(term)
      );
    });
  });

  readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.filteredExpenses().length / this.pageSize))
  );

  readonly paginatedExpenses = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.filteredExpenses().slice(start, start + this.pageSize);
  });

  readonly approvedTotal = computed(() =>
    this.allExpenses()
      .filter((e) => e.status === 'Approved')
      .reduce((sum, e) => sum + e.amount, 0)
  );

  readonly pendingTotal = computed(() =>
    this.allExpenses()
      .filter((e) => e.status === 'Pending')
      .reduce((sum, e) => sum + e.amount, 0)
  );

  readonly grandTotal = computed(() =>
    this.allExpenses().reduce((sum, e) => sum + e.amount, 0)
  );

  readonly categoryBreakdown = computed<CategorySlice[]>(() => {
    const total = this.grandTotal();
    if (total === 0) return [];

    const map = new Map<string, number>();
    for (const e of this.allExpenses()) {
      map.set(e.category, (map.get(e.category) || 0) + e.amount);
    }

    return Array.from(map.entries())
      .map(([category, amount]) => ({
        category,
        amount,
        percent: Math.round((amount / total) * 100),
        color: CATEGORY_COLORS[category] || '#64748b',
      }))
      .sort((a, b) => b.amount - a.amount);
  });

  readonly statuses = [
    { label: 'Todas', value: 'All' },
    { label: 'Pendientes', value: 'Pending' },
    { label: 'Aprobadas', value: 'Approved' },
    { label: 'Rechazadas', value: 'Rejected' },
    { label: 'Borradores', value: 'Draft' },
  ];

  ngOnInit() {
    this.load();
  }

  setStatus(status: string) {
    this.filterStatus.set(status);
    this.currentPage.set(1);
  }

  setDateRange(range: 'all' | 'thisMonth' | 'lastMonth') {
    this.dateRange.set(range);
    this.currentPage.set(1);
  }

  setSearch(val: string) {
    this.search.set(val);
    this.currentPage.set(1);
  }

  load() {
    this.loading.set(true);
    this.error.set('');
    this.expenseService.getExpenses().subscribe({
      next: (data) => {
        this.allExpenses.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err?.error?.error || 'Error al cargar solicitudes');
        this.loading.set(false);
      },
    });
  }

  submitDraft(id: string) {
    this.expenseService.submitDraft(id).subscribe({
      next: (updated) => {
        this.allExpenses.update((list) =>
          list.map((e) => (e.id === id ? updated : e))
        );
        this.toast.success('Borrador enviado a aprobación.');
      },
      error: (err) => this.toast.error(err?.error?.error || 'No se pudo enviar'),
    });
  }

  remove(item: ExpenseRequest) {
    const message =
      item.status === 'Pending'
        ? `La solicitud ${item.requestCode} está pendiente de revisión. ¿Deseas retirarla y eliminarla?`
        : `¿Eliminar la solicitud ${item.requestCode}?`;

    if (!window.confirm(message)) return;

    this.expenseService.deleteExpense(item.id).subscribe({
      next: () => {
        this.allExpenses.update((list) => list.filter((e) => e.id !== item.id));
        this.toast.info(`Solicitud ${item.requestCode} eliminada.`);
      },
      error: (err) => this.toast.error(err?.error?.error || 'No se pudo eliminar'),
    });
  }

  exportCsv() {
    const rows = [
      ['Codigo', 'Titulo', 'Categoria', 'Departamento', 'Monto', 'Estado', 'Fecha'],
      ...this.filteredExpenses().map((e) => [
        e.requestCode,
        `"${e.title.replace(/"/g, '""')}"`,
        e.category,
        e.departmentName,
        e.amount.toFixed(2),
        e.status,
        e.expenseDate.split('T')[0],
      ]),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `expenseflow-reporte-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    this.toast.success('Reporte CSV exportado.');
  }

  statusLabel(status: string): string {
    const map: Record<string, string> = {
      Pending: 'Pendiente',
      Approved: 'Aprobada',
      Rejected: 'Rechazada',
      Draft: 'Borrador',
    };
    return map[status] || status;
  }
}
