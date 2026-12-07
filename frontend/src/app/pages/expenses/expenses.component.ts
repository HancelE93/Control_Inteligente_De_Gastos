import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ExpenseRequest } from '../../models/expense.model';
import { AuthService } from '../../services/auth.service';
import { ExpenseService } from '../../services/expense.service';

@Component({
  selector: 'app-expenses',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="container">
      <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 20px;">
        <div>
          <h1 style="margin: 0; font-size: 24px; font-weight: 800;">Mis Solicitudes de Gasto</h1>
          <p style="margin: 4px 0 0; font-size: 13px; color: var(--text-muted);">
            Registra viáticos, software o compras y sigue su aprobación en tiempo real.
          </p>
        </div>
        <a routerLink="/expenses/new" class="btn btn-primary">+ Nueva Solicitud</a>
      </div>

      <div style="display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 18px;">
        @for (s of statuses; track s.value) {
          <button
            type="button"
            class="btn"
            [class.btn-primary]="filterStatus() === s.value"
            [class.btn-outline]="filterStatus() !== s.value"
            (click)="changeFilter(s.value)"
          >
            {{ s.label }}
          </button>
        }
      </div>

      @if (error()) {
        <div class="card" style="border-color: rgba(239,68,68,0.4); color: #ef4444; margin-bottom: 16px;">
          {{ error() }}
        </div>
      }

      @if (loading()) {
        <div class="card" style="text-align: center; color: var(--text-muted); padding: 40px;">
          Cargando solicitudes...
        </div>
      } @else if (expenses().length === 0) {
        <div class="card" style="text-align: center; padding: 48px;">
          <p style="margin: 0 0 12px; font-weight: 700;">No hay solicitudes en esta categoría</p>
          <a routerLink="/expenses/new" class="btn btn-primary">Crear primera solicitud</a>
        </div>
      } @else {
        <div style="display: flex; flex-direction: column; gap: 12px;">
          @for (item of expenses(); track item.id) {
            <div class="card" style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 14px;">
              <div style="flex: 1; min-width: 240px;">
                <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-bottom: 6px;">
                  <span style="font-family: monospace; font-size: 12px; font-weight: 700; color: var(--primary);">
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
                @if (item.reviewComment) {
                  <p style="margin: 8px 0 0; font-size: 12px; color: var(--text-muted); background: var(--surface-muted); padding: 6px 10px; border-radius: 8px;">
                    <strong>Revisión ({{ item.reviewedByName }}):</strong> {{ item.reviewComment }}
                  </p>
                }
              </div>

              <div style="display: flex; flex-direction: column; align-items: flex-end; gap: 8px;">
                <div style="font-size: 20px; font-weight: 800;">
                  {{ item.amount | currency:'USD':'symbol':'1.2-2' }}
                </div>
                <div style="font-size: 11px; color: var(--text-muted);">
                  Fecha gasto: {{ item.expenseDate | date:'dd/MM/yyyy' }}
                </div>

                <div style="display: flex; gap: 8px;">
                  @if (item.status === 'Draft') {
                    <button type="button" class="btn btn-primary" (click)="submitDraft(item.id)">
                      Enviar a aprobación
                    </button>
                  }
                  @if (item.status !== 'Approved' && item.employeeId === auth.currentUser()?.id) {
                    <button type="button" class="btn btn-danger" (click)="remove(item.id)">
                      Eliminar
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

  readonly expenses = signal<ExpenseRequest[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly filterStatus = signal('All');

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

  changeFilter(status: string) {
    this.filterStatus.set(status);
    this.load();
  }

  load() {
    this.loading.set(true);
    this.error.set('');
    this.expenseService.getExpenses(this.filterStatus()).subscribe({
      next: (data) => {
        this.expenses.set(data);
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
      next: () => this.load(),
      error: (err) => this.error.set(err?.error?.error || 'No se pudo enviar'),
    });
  }

  remove(id: string) {
    this.expenseService.deleteExpense(id).subscribe({
      next: () => this.expenses.update((list) => list.filter((e) => e.id !== id)),
      error: (err) => this.error.set(err?.error?.error || 'No se pudo eliminar'),
    });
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
