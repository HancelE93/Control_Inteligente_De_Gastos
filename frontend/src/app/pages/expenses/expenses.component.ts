import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ReceiptModalComponent } from '../../components/receipt-modal/receipt-modal.component';
import { formatUsd, statusLabel } from '../../core/format';
import { ExpenseCategoryPolicy, ExpenseRequest } from '../../models/expense.model';
import { AuthService } from '../../services/auth.service';
import { ExcelExportService } from '../../services/excel-export.service';
import { ExpenseService } from '../../services/expense.service';
import { PdfExportService } from '../../services/pdf-export.service';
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
  imports: [CommonModule, FormsModule, ReactiveFormsModule, ReceiptModalComponent],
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
            <button type="button" class="btn btn-outline" (click)="exportExcel()">
              ↓ Exportar Excel
            </button>
            <button type="button" class="btn btn-outline" (click)="exportPdf()">
              ↓ Exportar PDF
            </button>
          }
          <button type="button" class="btn btn-primary" (click)="openNewModal()">
            + Nueva Solicitud
          </button>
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
              {{ formatUsd(approvedTotal()) }}
            </div>
          </div>
          <div class="card">
            <div class="kpi-label">Pendiente de Revisión</div>
            <div class="kpi-value" style="color: var(--badge-pending-fg);">
              {{ formatUsd(pendingTotal()) }}
            </div>
          </div>
        </div>

        <div style="margin-bottom: 18px;">
          <button
            type="button"
            class="btn btn-outline"
            style="font-size: 12px; padding: 7px 12px;"
            (click)="showChart.set(!showChart())"
          >
            {{ showChart() ? '▲ Ocultar distribución por categoría' : '▼ Ver distribución por categoría' }}
          </button>

          @if (showChart()) {
            <div class="card" style="margin-top: 10px;">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px;">
                <h2 style="margin: 0; font-size: 14px; font-weight: 700;">
                  Distribución de Gastos por Categoría
                </h2>
                <span class="tabular-nums" style="font-size: 12px; color: var(--text-muted);">
                  Total registrado: <strong>{{ formatUsd(grandTotal()) }}</strong>
                </span>
              </div>

              <div style="display: flex; flex-direction: column; gap: 10px;">
                @for (cat of categoryBreakdown(); track cat.category) {
                  <div>
                    <div style="display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 4px;">
                      <span style="font-weight: 600;">{{ cat.category }}</span>
                      <span class="tabular-nums" style="color: var(--text-muted);">
                        {{ formatUsd(cat.amount) }} ({{ cat.percent }}%)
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
                  {{ formatUsd(item.amount) }}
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
          } @empty {
            <div class="card" style="text-align: center; padding: 48px;">
              <p style="margin: 0 0 6px; font-weight: 700;">No hay solicitudes con ese criterio</p>
              <p style="margin: 0 0 16px; font-size: 13px; color: var(--text-muted);">
                Prueba cambiando los filtros de fecha o estado, o registra una nueva solicitud.
              </p>
              <button type="button" class="btn btn-primary" (click)="openNewModal()">
                + Crear nueva solicitud
              </button>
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

      @if (showNewModal()) {
        <div
          (click)="showNewModal.set(false)"
          style="position: fixed; inset: 0; z-index: 50; background: rgba(0,0,0,0.65); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; padding: 16px;"
        >
          <div
            class="card"
            (click)="$event.stopPropagation()"
            style="max-width: 580px; width: 100%; max-height: 92vh; overflow-y: auto; padding: 24px;"
          >
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
              <div>
                <h2 style="margin: 0; font-size: 20px; font-weight: 800;">Nueva Solicitud de Gasto</h2>
                <p style="margin: 2px 0 0; font-size: 12px; color: var(--text-muted);">
                  Adjunta tu factura o recibo para agilizar la aprobación.
                </p>
              </div>
              <button type="button" class="btn btn-outline" style="padding: 6px 10px;" (click)="showNewModal.set(false)">
                ✕
              </button>
            </div>

            @if (formError()) {
              <div class="alert-error" role="alert" style="margin-bottom: 14px;">
                {{ formError() }}
              </div>
            }

            <form [formGroup]="form" (ngSubmit)="submitNew(false)" style="display: flex; flex-direction: column; gap: 12px;">
              <div>
                <label style="display: block; font-size: 12px; font-weight: 600; margin-bottom: 4px;">Título del gasto *</label>
                <input class="input" type="text" formControlName="title" placeholder="Ej. Pasajes reunión cliente" />
              </div>

              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
                <div>
                  <label style="display: block; font-size: 12px; font-weight: 600; margin-bottom: 4px;">Categoría *</label>
                  <select class="input" formControlName="category">
                    @for (cat of categories(); track cat.id) {
                      <option [value]="cat.name">{{ cat.name }}</option>
                    }
                  </select>
                </div>

                <div>
                  <label style="display: block; font-size: 12px; font-weight: 600; margin-bottom: 4px;">Monto (USD) *</label>
                  <input class="input tabular-nums" type="number" step="0.01" formControlName="amount" placeholder="125.00" />
                </div>
              </div>

              <div>
                <label style="display: block; font-size: 12px; font-weight: 600; margin-bottom: 4px;">Fecha del gasto *</label>
                <input class="input" type="date" formControlName="expenseDate" />
              </div>

              <div>
                <label style="display: block; font-size: 12px; font-weight: 600; margin-bottom: 4px;">Descripción / Justificación</label>
                <textarea class="input" rows="2" formControlName="description" placeholder="Detalle del motivo comercial..."></textarea>
              </div>

              <div>
                <label style="display: block; font-size: 12px; font-weight: 600; margin-bottom: 4px;">
                  Comprobante (Imagen o PDF)
                </label>
                <div
                  (dragover)="$event.preventDefault()"
                  (drop)="onDrop($event)"
                  style="border: 1.5px dashed var(--border); border-radius: 12px; padding: 14px; background: var(--surface-muted); text-align: center;"
                >
                  <input #modalFileInput type="file" accept="image/*,application/pdf" (change)="onFileSelected($event)" style="display: none;" />
                  @if (!receiptDataUrl()) {
                    <p style="margin: 0 0 8px; font-size: 12px; color: var(--text-muted);">
                      Arrastra tu factura aquí o selecciona un archivo (máx. 2 MB)
                    </p>
                    <button type="button" class="btn btn-outline" (click)="modalFileInput.click()">
                      Adjuntar comprobante
                    </button>
                  } @else {
                    <div style="display: flex; flex-direction: column; align-items: center; gap: 8px;">
                      @if (receiptDataUrl()!.startsWith('data:image/')) {
                        <img [src]="receiptDataUrl()" alt="Vista previa" style="max-height: 120px; border-radius: 8px;" />
                      }
                      <span style="font-size: 12px; font-weight: 600;">📎 {{ receiptFileName() }}</span>
                      <button type="button" class="btn btn-danger" style="padding: 4px 10px; font-size: 11px;" (click)="clearReceipt()">
                        Quitar
                      </button>
                    </div>
                  }
                </div>
              </div>

              <div style="display: flex; gap: 10px; margin-top: 6px; flex-wrap: wrap;">
                <button type="submit" class="btn btn-primary" style="flex: 1;" [disabled]="submitting()">
                  {{ submitting() ? 'Guardando...' : 'Enviar a aprobación' }}
                </button>
                <button type="button" class="btn btn-outline" [disabled]="submitting()" (click)="submitNew(true)">
                  Guardar borrador
                </button>
              </div>
            </form>
          </div>
        </div>
      }
    </div>
  `,
})
export class ExpensesComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);
  private readonly expenseService = inject(ExpenseService);
  private readonly excelExport = inject(ExcelExportService);
  private readonly pdfExport = inject(PdfExportService);
  private readonly toast = inject(ToastService);

  readonly formatUsd = formatUsd;
  readonly statusLabel = statusLabel;

  readonly allExpenses = signal<ExpenseRequest[]>([]);
  readonly categories = signal<ExpenseCategoryPolicy[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly filterStatus = signal('All');
  readonly dateRange = signal<'all' | 'thisMonth' | 'lastMonth'>('all');
  readonly search = signal('');
  readonly currentPage = signal(1);
  readonly pageSize = 5;
  readonly showChart = signal(false);
  readonly selectedReceipt = signal<ExpenseRequest | null>(null);

  // Modal Nueva Solicitud
  readonly showNewModal = signal(false);
  readonly submitting = signal(false);
  readonly formError = signal('');
  readonly receiptFileName = signal<string | null>(null);
  readonly receiptDataUrl = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(160)]],
    category: ['Viajes', [Validators.required]],
    amount: [0, [Validators.required, Validators.min(0.01)]],
    expenseDate: [new Date().toISOString().split('T')[0], [Validators.required]],
    description: ['', [Validators.maxLength(600)]],
  });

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
    this.expenseService.getCategories().subscribe({
      next: (cats) => this.categories.set(cats.filter((c) => c.isActive)),
    });
  }

  openNewModal() {
    this.form.reset({
      title: '',
      category: this.categories()[0]?.name || 'Viajes',
      amount: 0,
      expenseDate: new Date().toISOString().split('T')[0],
      description: '',
    });
    this.clearReceipt();
    this.formError.set('');
    this.showNewModal.set(true);
  }

  onDrop(e: DragEvent) {
    e.preventDefault();
    const file = e.dataTransfer?.files?.[0];
    if (file) this.readFile(file);
  }

  onFileSelected(e: Event) {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) this.readFile(file);
  }

  clearReceipt() {
    this.receiptFileName.set(null);
    this.receiptDataUrl.set(null);
  }

  private readFile(file: File) {
    if (file.size > 2 * 1024 * 1024) {
      this.formError.set('El comprobante no debe superar los 2 MB.');
      return;
    }
    this.formError.set('');
    const reader = new FileReader();
    reader.onload = () => {
      this.receiptFileName.set(file.name);
      this.receiptDataUrl.set(String(reader.result));
    };
    reader.readAsDataURL(file);
  }

  submitNew(saveAsDraft: boolean) {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.formError.set('Completa título, categoría y un monto mayor a 0.');
      return;
    }

    const val = this.form.getRawValue();
    this.submitting.set(true);
    this.formError.set('');

    this.expenseService
      .createExpense({
        ...val,
        amount: Number(val.amount),
        saveAsDraft,
        receiptFileName: this.receiptFileName(),
        receiptDataUrl: this.receiptDataUrl(),
      })
      .subscribe({
        next: (created) => {
          this.allExpenses.update((list) => [created, ...list]);
          this.submitting.set(false);
          this.showNewModal.set(false);
          this.currentPage.set(1);
          this.toast.success(
            saveAsDraft ? 'Borrador guardado.' : 'Solicitud enviada a aprobación.'
          );
        },
        error: (err) => {
          this.formError.set(err?.error?.error || 'Error guardando la solicitud');
          this.submitting.set(false);
        },
      });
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

  async exportExcel() {
    await this.excelExport.exportExpenses(
      this.filteredExpenses(),
      'Mis Solicitudes de Gasto',
      this.auth.currentUser()?.fullName || 'Empleado',
      'ExpenseFlow_Mis_Gastos'
    );
    this.toast.success('Reporte Excel (.xlsx) descargado.');
  }

  async exportPdf() {
    await this.pdfExport.exportExpenses(
      this.filteredExpenses(),
      'Mis Solicitudes de Gasto',
      this.auth.currentUser()?.fullName || 'Empleado',
      'ExpenseFlow_Mis_Gastos'
    );
    this.toast.success('Reporte PDF (.pdf) descargado.');
  }
}
