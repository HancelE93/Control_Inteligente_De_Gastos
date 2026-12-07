const USD_FORMATTER = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatUsd(amount: number | null | undefined): string {
  return USD_FORMATTER.format(Number(amount ?? 0));
}

export function roleLabel(role: string | null | undefined): string {
  switch (role) {
    case 'Employee':
      return 'Empleado';
    case 'Manager':
      return 'Gerente';
    case 'Admin':
      return 'Administrador';
    default:
      return role || '';
  }
}

export function statusLabel(status: string): string {
  switch (status) {
    case 'Pending':
      return 'Pendiente';
    case 'Approved':
      return 'Aprobada';
    case 'Rejected':
      return 'Rechazada';
    case 'Draft':
      return 'Borrador';
    default:
      return status;
  }
}
