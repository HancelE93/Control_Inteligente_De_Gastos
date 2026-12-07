import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ExpenseService } from '../../services/expense.service';

@Component({
  selector: 'app-expense-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="container" style="max-width: 620px;">
      <a routerLink="/expenses" style="display: inline-block; margin-bottom: 14px; font-size: 13px; color: var(--text-muted); text-decoration: none;">
        ← Volver a mis solicitudes
      </a>

      <div class="card">
        <h1 style="margin: 0 0 6px; font-size: 22px; font-weight: 800;">Nueva Solicitud de Gasto</h1>
        <p style="margin: 0 0 20px; font-size: 13px; color: var(--text-muted);">
          Completa los detalles del comprobante para enviarlo a revisión de gerencia.
        </p>

        @if (error()) {
          <div style="margin-bottom: 14px; padding: 10px 12px; border-radius: 10px; background: rgba(239,68,68,0.12); color: #ef4444; font-size: 12px;">
            {{ error() }}
          </div>
        }

        <form [formGroup]="form" (ngSubmit)="submit(false)" style="display: flex; flex-direction: column; gap: 14px;">
          <div>
            <label style="display: block; font-size: 12px; font-weight: 600; margin-bottom: 4px;">Título del gasto *</label>
            <input class="input" type="text" formControlName="title" placeholder="Ej. Pasajes reunión cliente" />
            @if (form.controls.title.touched && form.controls.title.invalid) {
              <small style="color: #ef4444; font-size: 11px;">Ingresa un título de al menos 3 caracteres.</small>
            }
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
            <div>
              <label style="display: block; font-size: 12px; font-weight: 600; margin-bottom: 4px;">Categoría *</label>
              <select class="input" formControlName="category">
                <option value="Viajes">Viajes</option>
                <option value="Software">Software</option>
                <option value="Alimentación">Alimentación</option>
                <option value="Equipamiento">Equipamiento</option>
                <option value="Transporte">Transporte</option>
              </select>
            </div>

            <div>
              <label style="display: block; font-size: 12px; font-weight: 600; margin-bottom: 4px;">Monto (USD) *</label>
              <input class="input" type="number" step="0.01" formControlName="amount" placeholder="125.00" />
              @if (form.controls.amount.touched && form.controls.amount.invalid) {
                <small style="color: #ef4444; font-size: 11px;">Debe ser mayor a 0.</small>
              }
            </div>
          </div>

          <div>
            <label style="display: block; font-size: 12px; font-weight: 600; margin-bottom: 4px;">Fecha del gasto *</label>
            <input class="input" type="date" formControlName="expenseDate" />
          </div>

          <div>
            <label style="display: block; font-size: 12px; font-weight: 600; margin-bottom: 4px;">Descripción / Justificación</label>
            <textarea class="input" rows="3" formControlName="description" placeholder="Detalle del motivo comercial..."></textarea>
          </div>

          <div style="display: flex; flex-wrap: wrap; gap: 10px; margin-top: 6px;">
            <button type="submit" class="btn btn-primary" style="flex: 1;" [disabled]="submitting()">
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
  private readonly router = inject(Router);

  readonly submitting = signal(false);
  readonly error = signal('');

  readonly form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(160)]],
    category: ['Viajes', [Validators.required]],
    amount: [0, [Validators.required, Validators.min(0.01)]],
    expenseDate: [new Date().toISOString().split('T')[0], [Validators.required]],
    description: ['', [Validators.maxLength(600)]],
  });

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
      })
      .subscribe({
        next: () => void this.router.navigate(['/expenses']),
        error: (err) => {
          this.error.set(err?.error?.error || 'Error guardando la solicitud');
          this.submitting.set(false);
        },
      });
  }
}
