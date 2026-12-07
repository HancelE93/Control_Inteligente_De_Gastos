import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      style="position: fixed; bottom: 20px; right: 20px; z-index: 60; display: flex; flex-direction: column; gap: 10px; max-width: 360px; width: calc(100% - 40px); pointer-events: none;"
    >
      @for (toast of toastService.toasts(); track toast.id) {
        <div
          role="status"
          style="pointer-events: auto; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 16px; border-radius: 12px; border: 1px solid var(--border); background: var(--surface); color: var(--text); box-shadow: 0 12px 28px rgba(0,0,0,0.22); font-size: 13px; font-weight: 600; animation: toastSlide 0.2s ease;"
          [style.borderLeftWidth]="'4px'"
          [style.borderLeftColor]="
            toast.type === 'success'
              ? '#10b981'
              : toast.type === 'error'
                ? '#ef4444'
                : '#3b82f6'
          "
        >
          <span>{{ toast.message }}</span>
          <button
            type="button"
            (click)="toastService.dismiss(toast.id)"
            aria-label="Cerrar notificación"
            style="background: none; border: none; color: var(--text-muted); cursor: pointer; font-size: 14px; font-weight: 700;"
          >
            ✕
          </button>
        </div>
      }
    </div>
  `,
  styles: [
    `
      @keyframes toastSlide {
        from {
          opacity: 0;
          transform: translateY(10px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }
    `,
  ],
})
export class ToastContainerComponent {
  readonly toastService = inject(ToastService);
}
