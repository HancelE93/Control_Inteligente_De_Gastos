import { CommonModule } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { formatUsd } from '../../core/format';
import { ExpenseRequest } from '../../models/expense.model';

@Component({
  selector: 'app-receipt-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (expense(); as item) {
      <div
        (click)="closed.emit()"
        style="position: fixed; inset: 0; z-index: 50; background: rgba(0,0,0,0.65); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; padding: 16px;"
      >
        <div
          class="card"
          (click)="$event.stopPropagation()"
          style="max-width: 540px; width: 100%; max-height: 90vh; overflow-y: auto; padding: 24px;"
        >
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
            <div>
              <span style="font-family: monospace; font-size: 12px; font-weight: 700; color: var(--badge-role-fg);">
                {{ item.requestCode }}
              </span>
              <h2 style="margin: 2px 0 0; font-size: 18px; font-weight: 800;">
                Comprobante de Gasto
              </h2>
            </div>
            <button
              type="button"
              class="btn btn-outline"
              style="padding: 6px 10px;"
              (click)="closed.emit()"
            >
              ✕
            </button>
          </div>

          @if (item.receiptDataUrl) {
            <div style="border: 1px solid var(--border-subtle); border-radius: 12px; overflow: hidden; background: var(--surface-muted); margin-bottom: 16px;">
              @if (item.receiptDataUrl.startsWith('data:application/pdf')) {
                <div style="padding: 28px; text-align: center;">
                  <p style="margin: 0 0 12px; font-weight: 700;">Documento PDF adjunto</p>
                  <p style="margin: 0 0 16px; font-size: 12px; color: var(--text-muted);">
                    {{ item.receiptFileName || 'comprobante.pdf' }}
                  </p>
                  <a
                    [href]="item.receiptDataUrl"
                    [download]="item.receiptFileName || 'comprobante.pdf'"
                    class="btn btn-primary"
                  >
                    Descargar PDF
                  </a>
                </div>
              } @else {
                <img
                  [src]="item.receiptDataUrl"
                  [alt]="item.receiptFileName || 'Comprobante'"
                  style="width: 100%; max-height: 360px; object-fit: contain; display: block;"
                />
              }
            </div>
          } @else {
            <div style="border: 1px dashed var(--border); border-radius: 14px; padding: 20px; background: var(--surface-muted); margin-bottom: 16px;">
              <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px dashed var(--border); padding-bottom: 10px; margin-bottom: 12px;">
                <strong style="font-size: 13px;">Comprobante Digital Generado</strong>
                <span class="badge badge-draft">Referencia Demo</span>
              </div>
              <div style="display: grid; gap: 8px; font-size: 13px;">
                <div style="display: flex; justify-content: space-between;">
                  <span style="color: var(--text-muted);">Concepto</span>
                  <strong>{{ item.title }}</strong>
                </div>
                <div style="display: flex; justify-content: space-between;">
                  <span style="color: var(--text-muted);">Categoría</span>
                  <span>{{ item.category }}</span>
                </div>
                <div style="display: flex; justify-content: space-between;">
                  <span style="color: var(--text-muted);">Fecha</span>
                  <span>{{ item.expenseDate | date:'dd/MM/yyyy' }}</span>
                </div>
                <div style="display: flex; justify-content: space-between; border-top: 1px solid var(--border-subtle); padding-top: 8px; font-size: 15px;">
                  <strong>Total</strong>
                  <strong class="tabular-nums">{{ formatUsd(item.amount) }}</strong>
                </div>
              </div>
            </div>
          }

          <div style="display: flex; justify-content: flex-end;">
            <button type="button" class="btn btn-primary" (click)="closed.emit()">Cerrar</button>
          </div>
        </div>
      </div>
    }
  `,
})
export class ReceiptModalComponent {
  readonly expense = input<ExpenseRequest | null>(null);
  readonly closed = output<void>();
  readonly formatUsd = formatUsd;
}
