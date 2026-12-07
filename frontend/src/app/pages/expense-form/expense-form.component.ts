import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ExpenseService } from '../../services/expense.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-expense-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="container" style="max-width: 640px;">
      <a routerLink="/expenses" style="display: inline-block; margin-bottom: 14px; font-size: 13px; color: var(--text-muted); text-decoration: none;">
        ← Volver a mis solicitudes
      </a>

      <div class="card">
        <h1 style="margin: 0 0 6px; font-size: 22px; font-weight: 800;">Nueva Solicitud de Gasto</h1>
        <p style="margin: 0 0 20px; font-size: 13px; color: var(--text-muted);">
          Completa los detalles del comprobante para enviarlo a revisión de gerencia.
        </p>

        @if (error()) {
          <div class="alert-error" role="alert" style="margin-bottom: 14px;">
            {{ error() }}
          </div>
        }

        <form [formGroup]="form" (ngSubmit)="submit(false)" style="display: flex; flex-direction: column; gap: 14px;">
          <div>
            <label for="title" style="display: block; font-size: 12px; font-weight: 600; margin-bottom: 4px;">Título del gasto *</label>
            <input id="title" class="input" type="text" formControlName="title" placeholder="Ej. Pasajes reunión cliente" />
            @if (form.controls.title.touched && form.controls.title.invalid) {
              <small style="color: var(--badge-rejected-fg); font-size: 11px;">Ingresa un título de al menos 3 caracteres.</small>
            }
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
            <div>
              <label for="category" style="display: block; font-size: 12px; font-weight: 600; margin-bottom: 4px;">Categoría *</label>
              <select id="category" class="input" formControlName="category">
                <option value="Viajes">Viajes</option>
                <option value="Software">Software</option>
                <option value="Alimentación">Alimentación</option>
                <option value="Equipamiento">Equipamiento</option>
                <option value="Transporte">Transporte</option>
              </select>
            </div>

            <div>
              <label for="amount" style="display: block; font-size: 12px; font-weight: 600; margin-bottom: 4px;">Monto (USD) *</label>
              <input id="amount" class="input tabular-nums" type="number" step="0.01" formControlName="amount" placeholder="125.00" />
              @if (form.controls.amount.touched && form.controls.amount.invalid) {
                <small style="color: var(--badge-rejected-fg); font-size: 11px;">Debe ser mayor a 0.</small>
              }
            </div>
          </div>

          <div>
            <label for="expenseDate" style="display: block; font-size: 12px; font-weight: 600; margin-bottom: 4px;">Fecha del gasto *</label>
            <input id="expenseDate" class="input" type="date" formControlName="expenseDate" />
          </div>

          <div>
            <label for="description" style="display: block; font-size: 12px; font-weight: 600; margin-bottom: 4px;">Descripción / Justificación</label>
            <textarea id="description" class="input" rows="3" formControlName="description" placeholder="Detalle del motivo comercial..."></textarea>
          </div>

          <div>
            <label style="display: block; font-size: 12px; font-weight: 600; margin-bottom: 6px;">
              Comprobante / Factura (Imagen o PDF)
            </label>
            <div
              (dragover)="onDragOver($event)"
              (drop)="onDrop($event)"
              style="border: 1.5px dashed var(--border); border-radius: 12px; padding: 16px; background: var(--surface-muted); text-align: center;"
            >
              <input
                #fileInput
                type="file"
                accept="image/*,application/pdf"
                (change)="onFileSelected($event)"
                style="display: none;"
              />
              @if (!receiptDataUrl()) {
                <p style="margin: 0 0 8px; font-size: 13px; color: var(--text-muted);">
                  Arrastra tu factura aquí o selecciona un archivo (máx. 2 MB)
                </p>
                <button type="button" class="btn btn-outline" (click)="fileInput.click()">
                  Adjuntar comprobante
                </button>
              } @else {
                <div style="display: flex; flex-direction: column; align-items: center; gap: 10px;">
                  @if (receiptDataUrl()!.startsWith('data:image/')) {
                    <img
                      [src]="receiptDataUrl()"
                      alt="Vista previa comprobante"
                      style="max-height: 150px; border-radius: 8px; border: 1px solid var(--border-subtle);"
                    />
                  }
                  <div style="font-size: 12px; font-weight: 600;">
                    📎 {{ receiptFileName() }}
                  </div>
                  <button type="button" class="btn btn-danger" style="padding: 5px 10px; font-size: 11px;" (click)="clearReceipt()">
                    Quitar archivo
                  </button>
                </div>
              }
            </div>
          </div>

          <div style="display: flex; flex-wrap: wrap; gap: 10px; margin-top: 6px;">
            <button type="submit" class="btn btn-primary" style="flex: 1;" [disabled]="submitting()">
              @if (submitting()) {
                <span class="spinner"></span>
              }
              {{ submitting() ? 'Guardando...' : 'Enviar a aprobación' }}
            </button>
            <button type="button" class="btn btn-outline" [disabled]="submitting()" (click)="submit(true)">
              Guardar como borrador
            </button>
          </div>
        </form>
      </div>
    </div>
  `,
})
export class ExpenseFormComponent {
  private readonly fb = inject(FormBuilder);
  private readonly expenseService = inject(ExpenseService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  readonly submitting = signal(false);
  readonly error = signal('');
  readonly receiptFileName = signal<string | null>(null);
  readonly receiptDataUrl = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(160)]],
    category: ['Viajes', [Validators.required]],
    amount: [0, [Validators.required, Validators.min(0.01)]],
    expenseDate: [new Date().toISOString().split('T')[0], [Validators.required]],
    description: ['', [Validators.maxLength(600)]],
  });

  onDragOver(e: DragEvent) {
    e.preventDefault();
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
      this.error.set('El comprobante no debe superar los 2 MB.');
      return;
    }
    this.error.set('');
    const reader = new FileReader();
    reader.onload = () => {
      this.receiptFileName.set(file.name);
      this.receiptDataUrl.set(String(reader.result));
    };
    reader.readAsDataURL(file);
  }

  submit(saveAsDraft: boolean) {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const val = this.form.getRawValue();
    this.submitting.set(true);
    this.error.set('');

    this.expenseService
      .createExpense({
        ...val,
        amount: Number(val.amount),
        saveAsDraft,
        receiptFileName: this.receiptFileName(),
        receiptDataUrl: this.receiptDataUrl(),
      })
      .subscribe({
        next: () => {
          this.toast.success(
            saveAsDraft
              ? 'Borrador guardado correctamente.'
              : 'Solicitud enviada a aprobación.'
          );
          void this.router.navigate(['/expenses']);
        },
        error: (err) => {
          this.error.set(err?.error?.error || 'Error guardando la solicitud');
          this.submitting.set(false);
        },
      });
  }
}
