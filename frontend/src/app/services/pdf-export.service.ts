import { Injectable } from '@angular/core';
import type { jsPDF as JsPdfType } from 'jspdf';
import { formatUsd, statusLabel } from '../core/format';
import { DepartmentSummary, ExpenseRequest } from '../models/expense.model';

@Injectable({ providedIn: 'root' })
export class PdfExportService {
  async exportExpenses(
    expenses: ExpenseRequest[],
    reportSubtitle: string,
    exportedBy: string,
    filePrefix: string
  ): Promise<void> {
    const { jsPDF } = await import('jspdf');
    const autoTable = (await import('jspdf-autotable')).default;

    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    this.drawHeader(doc, reportSubtitle, exportedBy);

    const approvedSum = expenses
      .filter((e) => e.status === 'Approved')
      .reduce((acc, e) => acc + e.amount, 0);
    const pendingSum = expenses
      .filter((e) => e.status === 'Pending')
      .reduce((acc, e) => acc + e.amount, 0);
    const rejectedSum = expenses
      .filter((e) => e.status === 'Rejected')
      .reduce((acc, e) => acc + e.amount, 0);

    this.drawKpiRow(doc, [
      { label: 'TOTAL REGISTROS', value: String(expenses.length) },
      { label: 'MONTO APROBADO', value: formatUsd(approvedSum) },
      { label: 'MONTO PENDIENTE', value: formatUsd(pendingSum) },
      { label: 'MONTO RECHAZADO', value: formatUsd(rejectedSum) },
    ]);

    this.drawExpensesTable(doc, autoTable, expenses, 60);
    this.addFooters(doc);

    const dateStr = new Date().toISOString().split('T')[0];
    doc.save(`${filePrefix}_${dateStr}.pdf`);
  }

  async exportAdminConsolidated(
    summary: DepartmentSummary[],
    auditExpenses: ExpenseRequest[],
    exportedBy: string
  ): Promise<void> {
    const { jsPDF } = await import('jspdf');
    const autoTable = (await import('jspdf-autotable')).default;

    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

    // Página 1: Consolidado de Presupuestos por Departamento
    this.drawHeader(doc, 'Consolidado de Presupuestos por Departamento', exportedBy);

    const totalBudget = summary.reduce((acc, d) => acc + d.monthlyBudget, 0);
    const totalApproved = summary.reduce((acc, d) => acc + d.approvedAmount, 0);
    const totalPending = summary.reduce((acc, d) => acc + d.pendingAmount, 0);
    const totalAvail = Math.max(0, totalBudget - totalApproved);

    this.drawKpiRow(doc, [
      { label: 'PRESUPUESTO GLOBAL', value: formatUsd(totalBudget) },
      { label: 'EJECUTADO (APROBADO)', value: formatUsd(totalApproved) },
      { label: 'PENDIENTE REVISIÓN', value: formatUsd(totalPending) },
      { label: 'SALDO DISPONIBLE', value: formatUsd(totalAvail) },
    ]);

    const bodyRows = summary.map((d) => {
      const avail = Math.max(0, d.monthlyBudget - d.approvedAmount);
      const pct = d.monthlyBudget > 0 ? Math.round((d.approvedAmount / d.monthlyBudget) * 100) : 0;
      return [
        d.departmentName,
        formatUsd(d.monthlyBudget),
        formatUsd(d.approvedAmount),
        formatUsd(d.pendingAmount),
        formatUsd(avail),
        `${pct}%`,
        String(d.totalRequests),
      ];
    });

    bodyRows.push([
      'TOTAL',
      formatUsd(totalBudget),
      formatUsd(totalApproved),
      formatUsd(totalPending),
      formatUsd(totalAvail),
      totalBudget > 0 ? `${Math.round((totalApproved / totalBudget) * 100)}%` : '0%',
      String(summary.reduce((acc, d) => acc + d.totalRequests, 0)),
    ]);

    autoTable(doc, {
      startY: 60,
      margin: { left: 14, right: 14, bottom: 18 },
      head: [
        [
          'Departamento',
          'Presupuesto Asignado',
          'Ejecutado (Aprobado)',
          'Pendiente',
          'Saldo Disponible',
          '% Uso',
          'Solicitudes',
        ],
      ],
      body: bodyRows,
      theme: 'grid',
      headStyles: {
        fillColor: [15, 23, 42],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 9,
        halign: 'center',
      },
      styles: {
        fontSize: 9,
        cellPadding: 3,
        lineColor: [203, 213, 225],
        lineWidth: 0.2,
        textColor: [15, 23, 42],
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
      columnStyles: {
        0: { halign: 'left', fontStyle: 'bold' },
        1: { halign: 'right' },
        2: { halign: 'right' },
        3: { halign: 'right' },
        4: { halign: 'right' },
        5: { halign: 'center' },
        6: { halign: 'center' },
      },
      didParseCell: (data) => {
        if (data.section === 'body' && data.row.index === bodyRows.length - 1) {
          data.cell.styles.fillColor = [226, 232, 240];
          data.cell.styles.fontStyle = 'bold';
        }
      },
    });

    // Página 2: Auditoría Global de Solicitudes
    doc.addPage();
    this.drawHeader(doc, 'Auditoría Global de Solicitudes', exportedBy);
    this.drawExpensesTable(doc, autoTable, auditExpenses, 42);

    this.addFooters(doc);

    const dateStr = new Date().toISOString().split('T')[0];
    doc.save(`ExpenseFlow_Consolidado_Admin_${dateStr}.pdf`);
  }

  private drawHeader(doc: JsPdfType, subtitle: string, exportedBy: string) {
    const pageW = doc.internal.pageSize.getWidth();

    // Banner principal azul marino (#1E3A8A)
    doc.setFillColor(30, 58, 138);
    doc.rect(14, 10, pageW - 28, 14, 'F');

    // Distintivo EF
    doc.setFillColor(59, 130, 246);
    doc.roundedRect(17, 12.5, 9, 9, 1.5, 1.5, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text('EF', 21.5, 18.2, { align: 'center' });

    doc.setFontSize(12);
    doc.text('EXPENSEFLOW ERP — REPORTE CORPORATIVO DE GASTOS', 30, 18.5);

    // Banda secundaria suave (#EFF6FF)
    doc.setFillColor(239, 246, 255);
    doc.rect(14, 24, pageW - 28, 9, 'F');
    doc.setDrawColor(203, 213, 225);
    doc.rect(14, 24, pageW - 28, 9, 'S');

    doc.setTextColor(30, 41, 59);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text(subtitle, 17, 29.8);

    const nowText = new Date().toLocaleString('es-EC');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(`Exportado por: ${exportedBy}  |  ${nowText}`, pageW - 17, 29.8, {
      align: 'right',
    });
  }

  private drawKpiRow(doc: JsPdfType, items: { label: string; value: string }[]) {
    const pageW = doc.internal.pageSize.getWidth();
    const usableW = pageW - 28;
    const gap = 4;
    const cardW = (usableW - gap * (items.length - 1)) / items.length;
    const y = 37;

    items.forEach((item, idx) => {
      const x = 14 + idx * (cardW + gap);
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(203, 213, 225);
      doc.roundedRect(x, y, cardW, 17, 2, 2, 'FD');

      doc.setTextColor(100, 116, 139);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.text(item.label, x + 4, y + 5.5);

      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.text(item.value, x + 4, y + 13);
    });
  }

  private drawExpensesTable(
    doc: JsPdfType,
    autoTable: typeof import('jspdf-autotable').default,
    expenses: ExpenseRequest[],
    startY: number
  ) {
    const totalAmount = expenses.reduce((acc, e) => acc + e.amount, 0);

    const rows = expenses.map((e) => [
      e.requestCode,
      e.employeeName,
      e.departmentName,
      e.category,
      e.title,
      e.expenseDate.split('T')[0],
      formatUsd(e.amount),
      statusLabel(e.status),
      e.reviewedByName ? `${e.reviewedByName}: ${e.reviewComment || 'Sin comentario'}` : '—',
    ]);

    rows.push(['TOTAL', '', '', '', '', '', formatUsd(totalAmount), '', '']);

    autoTable(doc, {
      startY,
      margin: { left: 14, right: 14, bottom: 18 },
      head: [
        [
          'Código',
          'Solicitante',
          'Departamento',
          'Categoría',
          'Concepto',
          'Fecha',
          'Monto',
          'Estado',
          'Revisor / Comentario',
        ],
      ],
      body: rows,
      theme: 'grid',
      headStyles: {
        fillColor: [15, 23, 42],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 8.5,
        halign: 'center',
      },
      styles: {
        fontSize: 8,
        cellPadding: 2.5,
        lineColor: [203, 213, 225],
        lineWidth: 0.2,
        textColor: [15, 23, 42],
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
      columnStyles: {
        0: { halign: 'left', fontStyle: 'bold', cellWidth: 24 },
        5: { halign: 'center', cellWidth: 21 },
        6: { halign: 'right', fontStyle: 'bold', cellWidth: 23 },
        7: { halign: 'center', cellWidth: 22 },
      },
      didParseCell: (data) => {
        if (data.section !== 'body') return;

        if (data.row.index === rows.length - 1) {
          data.cell.styles.fillColor = [226, 232, 240];
          data.cell.styles.fontStyle = 'bold';
          return;
        }

        if (data.column.index === 7) {
          const val = String(data.cell.raw ?? '');
          data.cell.styles.fontStyle = 'bold';
          if (val === 'Aprobada') {
            data.cell.styles.fillColor = [220, 252, 231];
            data.cell.styles.textColor = [22, 101, 52];
          } else if (val === 'Pendiente') {
            data.cell.styles.fillColor = [254, 243, 199];
            data.cell.styles.textColor = [146, 64, 14];
          } else if (val === 'Rechazada') {
            data.cell.styles.fillColor = [254, 226, 226];
            data.cell.styles.textColor = [153, 27, 27];
          }
        }
      },
    });
  }

  private addFooters(doc: JsPdfType) {
    const totalPages = doc.getNumberOfPages();
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();

    for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i);
      doc.setDrawColor(203, 213, 225);
      doc.line(14, pageH - 13, pageW - 14, pageH - 13);

      doc.setTextColor(100, 116, 139);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.text(
        'ExpenseFlow ERP • Documento Confidencial de Control Interno',
        14,
        pageH - 8
      );
      doc.text(`Página ${i} de ${totalPages}`, pageW - 14, pageH - 8, {
        align: 'right',
      });
    }
  }
}
