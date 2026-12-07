import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ExpenseRequest } from '../../models/expense.model';
import { AuthService } from '../../services/auth.service';
import { ExpenseService } from '../../services/expense.service';

@Component({
  selector: 'app-expenses',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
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

      @if (!loading() && allExpenses().length > 0) {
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
      }

      <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 18px;">
        <div style="display: flex; flex-wrap: wrap; gap: 8px;">
          @for (s of statuses; track s.value) {
            <button
              type="button"
              class="btn"
              [class.btn-primary]="filterStatus() === s.value"
              [class.btn-outline]="filterStatus() !== s.value"
              (click)="filterStatus.set(s.value)"
            >
              {{ s.label }}
            </button>
          }
        </div>

        <input
          class="input"
          style="max-width: 270px;"
          type="text"
          [ngModel]="search()"
          (ngModelChange)="search.set($event)"
          placeholder="Buscar por código, título o categoría..."
        />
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
            Prueba cambiando el filtro de estado o registra una nueva solicitud.
          </p>
          <a routerLink="/expenses/new" class="btn btn-primary">Crear nueva solicitud</a>
        </div>
      } @else {
        <div style="display: flex; flex-direction: column; gap: 12px;">
          @for (item of filteredExpenses(); track item.id) {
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

                <div style="display: flex; gap: 8px;">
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
      }
    </div>
  `,
})
export class ExpensesComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly expenseService = inject(ExpenseService);

  readonly allExpenses = signal<ExpenseRequest[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly filterStatus = signal('All');
  readonly search = signal('');

  readonly filteredExpenses = computed(() => {
    const status = this.filterStatus();
    const term = this.search().trim().toLowerCase();

    return this.allExpenses().filter((e) => {
      if (status !== 'All' && e.status !== status) return false;
      if (!term) return true;
      return (
        e.title.toLowerCase().includes(term) ||
        e.requestCode.toLowerCase().includes(term) ||
        e.category.toLowerCase().includes(term)
      );
    });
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
      },
      error: (err) => this.error.set(err?.error?.error || 'No se pudo enviar'),
    });
  }

  remove(item: ExpenseRequest) {
    const message =
      item.status === 'Pending'
        ? `La solicitud ${item.requestCode} está pendiente de revisión. ¿Deseas retirarla y eliminarla?`
        : `¿Eliminar la solicitud ${item.requestCode}?`;

    if (!window.confirm(message)) return;

    this.expenseService.deleteExpense(item.id).subscribe({
      next: () =>
        this.allExpenses.update((list) => list.filter((e) => e.id !== item.id)),
      error: (err) => this.error.set(err?.error?.error || 'No se pudo eliminar'),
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
