import { Injectable } from '@angular/core';
import type * as ExcelJS from 'exceljs';
import { statusLabel } from '../core/format';
import { DepartmentSummary, ExpenseRequest } from '../models/expense.model';

const CURRENCY_FMT = '$#,##0.00';
const PERCENT_FMT = '0.0%';

const THIN_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
};

@Injectable({ providedIn: 'root' })
export class ExcelExportService {
  async exportExpenses(
    expenses: ExpenseRequest[],
    reportSubtitle: string,
    exportedBy: string,
    filePrefix: string
  ): Promise<void> {
    const ExcelModule = await import('exceljs');
    const Workbook = ExcelModule.Workbook ?? ExcelModule.default.Workbook;
    const workbook = new Workbook();
    workbook.creator = 'ExpenseFlow ERP';
    workbook.created = new Date();

    const sheet = workbook.addWorksheet('Reporte de Gastos');
    this.buildExpensesSheet(sheet, expenses, reportSubtitle, exportedBy);

    const dateStr = new Date().toISOString().split('T')[0];
    await this.downloadWorkbook(workbook, `${filePrefix}_${dateStr}.xlsx`);
  }

  async exportAdminConsolidated(
    summary: DepartmentSummary[],
    auditExpenses: ExpenseRequest[],
    exportedBy: string
  ): Promise<void> {
    const ExcelModule = await import('exceljs');
    const Workbook = ExcelModule.Workbook ?? ExcelModule.default.Workbook;
    const workbook = new Workbook();
    workbook.creator = 'ExpenseFlow ERP';
    workbook.created = new Date();

    // Hoja 1: Presupuestos por Departamento
    const budgetSheet = workbook.addWorksheet('Presupuestos');
    this.buildBudgetSheet(budgetSheet, summary, exportedBy);

    // Hoja 2: Auditoría Global de Solicitudes
    const auditSheet = workbook.addWorksheet('Auditoría Global');
    this.buildExpensesSheet(
      auditSheet,
      auditExpenses,
      'Auditoría Global de Solicitudes',
      exportedBy
    );

    const dateStr = new Date().toISOString().split('T')[0];
    await this.downloadWorkbook(workbook, `ExpenseFlow_Presupuestos_${dateStr}.xlsx`);
  }

  private buildExpensesSheet(
    sheet: ExcelJS.Worksheet,
    expenses: ExpenseRequest[],
    subtitle: string,
    exportedBy: string
  ) {
    const colCount = 9;
    this.addCorporateHeader(sheet, colCount, subtitle, exportedBy);

    const approvedSum = expenses
      .filter((e) => e.status === 'Approved')
      .reduce((acc, e) => acc + e.amount, 0);
    const pendingSum = expenses
      .filter((e) => e.status === 'Pending')
      .reduce((acc, e) => acc + e.amount, 0);
    const rejectedSum = expenses
      .filter((e) => e.status === 'Rejected')
      .reduce((acc, e) => acc + e.amount, 0);

    // Bloque de Resumen Ejecutivo (Filas 4 y 5)
    this.addSummaryBlock(sheet, [
      { label: 'Total Registros', value: expenses.length, isCurrency: false },
      { label: 'Monto Aprobado', value: approvedSum, isCurrency: true },
      { label: 'Monto Pendiente', value: pendingSum, isCurrency: true },
      { label: 'Monto Rechazado', value: rejectedSum, isCurrency: true },
    ]);

    // Fila 6: espaciador, Fila 7: Encabezado tabla
    const headers = [
      'Código',
      'Solicitante',
      'Departamento',
      'Categoría',
      'Concepto',
      'Fecha',
      'Monto (USD)',
      'Estado',
      'Revisor / Comentario',
    ];
    const headerRow = sheet.getRow(7);
    headerRow.values = headers;
    this.styleTableHeader(headerRow);

    const startDataRow = 8;
    expenses.forEach((e, idx) => {
      const row = sheet.getRow(startDataRow + idx);
      const reviewInfo = e.reviewedByName
        ? `${e.reviewedByName}: ${e.reviewComment || 'Sin comentario'}`
        : '—';

      row.values = [
        e.requestCode,
        e.employeeName,
        e.departmentName,
        e.category,
        e.title,
        e.expenseDate.split('T')[0],
        Number(e.amount),
        statusLabel(e.status),
        reviewInfo,
      ];

      row.height = 22;
      const zebraFill = idx % 2 === 1 ? 'FFF8FAFC' : 'FFFFFFFF';

      row.eachCell({ includeEmpty: true }, (cell, colNum) => {
        cell.border = THIN_BORDER;
        cell.alignment = { vertical: 'middle', horizontal: colNum === 7 ? 'right' : 'left' };
        cell.font = { size: 10, color: { argb: 'FF0F172A' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: zebraFill } };

        if (colNum === 7) {
          cell.numFmt = CURRENCY_FMT;
          cell.font = { size: 10, bold: true, color: { argb: 'FF0F172A' } };
        }
        if (colNum === 8) {
          cell.alignment = { vertical: 'middle', horizontal: 'center' };
          this.applyStatusStyle(cell, e.status);
        }
      });
    });

    // Fila TOTAL con fórmula =SUM(...)
    const totalRowIndex = startDataRow + expenses.length;
    const totalRow = sheet.getRow(totalRowIndex);
    totalRow.height = 24;
    totalRow.getCell(1).value = 'TOTAL';
    totalRow.getCell(7).value =
      expenses.length > 0
        ? { formula: `SUM(G${startDataRow}:G${totalRowIndex - 1})` }
        : 0;
    totalRow.getCell(7).numFmt = CURRENCY_FMT;

    for (let c = 1; c <= colCount; c++) {
      const cell = totalRow.getCell(c);
      cell.border = THIN_BORDER;
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
      cell.font = { size: 11, bold: true, color: { argb: 'FF0F172A' } };
      cell.alignment = { vertical: 'middle', horizontal: c === 7 ? 'right' : 'left' };
    }

    this.autoFitColumns(sheet, colCount);
  }

  private buildBudgetSheet(
    sheet: ExcelJS.Worksheet,
    summary: DepartmentSummary[],
    exportedBy: string
  ) {
    const colCount = 7;
    this.addCorporateHeader(
      sheet,
      colCount,
      'Consolidado de Presupuestos por Departamento',
      exportedBy
    );

    const totalBudget = summary.reduce((acc, d) => acc + d.monthlyBudget, 0);
    const totalApproved = summary.reduce((acc, d) => acc + d.approvedAmount, 0);
    const totalPending = summary.reduce((acc, d) => acc + d.pendingAmount, 0);
    const totalAvail = Math.max(0, totalBudget - totalApproved);

    this.addSummaryBlock(sheet, [
      { label: 'Presupuesto Global', value: totalBudget, isCurrency: true },
      { label: 'Ejecutado (Aprobado)', value: totalApproved, isCurrency: true },
      { label: 'Pendiente Revisión', value: totalPending, isCurrency: true },
      { label: 'Saldo Disponible', value: totalAvail, isCurrency: true },
    ]);

    const headers = [
      'Departamento',
      'Presupuesto Asignado',
      'Ejecutado (Aprobado)',
      'Pendiente',
      'Saldo Disponible',
      '% Uso',
      'Total Solicitudes',
    ];
    const headerRow = sheet.getRow(7);
    headerRow.values = headers;
    this.styleTableHeader(headerRow);

    const startDataRow = 8;
    summary.forEach((d, idx) => {
      const rowNum = startDataRow + idx;
      const row = sheet.getRow(rowNum);
      const avail = Math.max(0, d.monthlyBudget - d.approvedAmount);
      const usageRatio = d.monthlyBudget > 0 ? d.approvedAmount / d.monthlyBudget : 0;

      row.values = [
        d.departmentName,
        Number(d.monthlyBudget),
        Number(d.approvedAmount),
        Number(d.pendingAmount),
        Number(avail),
        usageRatio,
        d.totalRequests,
      ];

      row.height = 22;
      const zebraFill = idx % 2 === 1 ? 'FFF8FAFC' : 'FFFFFFFF';

      row.eachCell({ includeEmpty: true }, (cell, colNum) => {
        cell.border = THIN_BORDER;
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: zebraFill } };
        cell.font = { size: 10, color: { argb: 'FF0F172A' } };

        if (colNum >= 2 && colNum <= 5) {
          cell.numFmt = CURRENCY_FMT;
          cell.alignment = { vertical: 'middle', horizontal: 'right' };
        } else if (colNum === 6) {
          cell.numFmt = PERCENT_FMT;
          cell.alignment = { vertical: 'middle', horizontal: 'center' };
        } else if (colNum === 7) {
          cell.alignment = { vertical: 'middle', horizontal: 'center' };
        } else {
          cell.font = { size: 10, bold: true, color: { argb: 'FF0F172A' } };
          cell.alignment = { vertical: 'middle', horizontal: 'left' };
        }
      });
    });

    const totalRowIndex = startDataRow + summary.length;
    const totalRow = sheet.getRow(totalRowIndex);
    totalRow.height = 24;
    totalRow.getCell(1).value = 'TOTAL';
    if (summary.length > 0) {
      totalRow.getCell(2).value = { formula: `SUM(B${startDataRow}:B${totalRowIndex - 1})` };
      totalRow.getCell(3).value = { formula: `SUM(C${startDataRow}:C${totalRowIndex - 1})` };
      totalRow.getCell(4).value = { formula: `SUM(D${startDataRow}:D${totalRowIndex - 1})` };
      totalRow.getCell(5).value = { formula: `SUM(E${startDataRow}:E${totalRowIndex - 1})` };
      totalRow.getCell(7).value = { formula: `SUM(G${startDataRow}:G${totalRowIndex - 1})` };
    }

    for (let c = 1; c <= colCount; c++) {
      const cell = totalRow.getCell(c);
      cell.border = THIN_BORDER;
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
      cell.font = { size: 11, bold: true, color: { argb: 'FF0F172A' } };
      if (c >= 2 && c <= 5) {
        cell.numFmt = CURRENCY_FMT;
        cell.alignment = { vertical: 'middle', horizontal: 'right' };
      } else if (c === 7) {
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
      } else {
        cell.alignment = { vertical: 'middle', horizontal: 'left' };
      }
    }

    this.autoFitColumns(sheet, colCount);
  }

  private addCorporateHeader(
    sheet: ExcelJS.Worksheet,
    colCount: number,
    subtitle: string,
    exportedBy: string
  ) {
    const lastCol = this.colLetter(colCount);

    sheet.mergeCells(`A1:${lastCol}1`);
    const r1 = sheet.getRow(1);
    r1.height = 30;
    const c1 = r1.getCell(1);
    c1.value = 'EXPENSEFLOW ERP — REPORTE CORPORATIVO DE GASTOS';
    c1.font = { size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
    c1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } };
    c1.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };

    sheet.mergeCells(`A2:${lastCol}2`);
    const r2 = sheet.getRow(2);
    r2.height = 22;
    const c2 = r2.getCell(1);
    const nowText = new Date().toLocaleString('es-EC');
    c2.value = `${subtitle}  |  Exportado por: ${exportedBy}  |  Generado: ${nowText}`;
    c2.font = { size: 10, italic: true, color: { argb: 'FF1E293B' } };
    c2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEFF6FF' } };
    c2.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };

    sheet.getRow(3).height = 10;
  }

  private addSummaryBlock(
    sheet: ExcelJS.Worksheet,
    items: { label: string; value: number; isCurrency: boolean }[]
  ) {
    const labelRow = sheet.getRow(4);
    const valueRow = sheet.getRow(5);
    labelRow.height = 18;
    valueRow.height = 24;

    items.forEach((item, idx) => {
      const col = idx + 1;
      const lCell = labelRow.getCell(col);
      lCell.value = item.label;
      lCell.font = { size: 9, bold: true, color: { argb: 'FF475569' } };
      lCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
      lCell.border = THIN_BORDER;
      lCell.alignment = { vertical: 'middle', horizontal: 'center' };

      const vCell = valueRow.getCell(col);
      vCell.value = item.value;
      vCell.font = { size: 12, bold: true, color: { argb: 'FF0F172A' } };
      vCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };
      vCell.border = THIN_BORDER;
      vCell.alignment = { vertical: 'middle', horizontal: 'center' };
      if (item.isCurrency) {
        vCell.numFmt = CURRENCY_FMT;
      }
    });

    sheet.getRow(6).height = 12;
  }

  private styleTableHeader(row: ExcelJS.Row) {
    row.height = 26;
    row.eachCell({ includeEmpty: true }, (cell) => {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
      cell.font = { size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
      cell.border = THIN_BORDER;
    });
  }

  private applyStatusStyle(cell: ExcelJS.Cell, status: string) {
    switch (status) {
      case 'Approved':
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDCFCE7' } };
        cell.font = { size: 10, bold: true, color: { argb: 'FF166534' } };
        break;
      case 'Pending':
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } };
        cell.font = { size: 10, bold: true, color: { argb: 'FF92400E' } };
        break;
      case 'Rejected':
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEE2E2' } };
        cell.font = { size: 10, bold: true, color: { argb: 'FF991B1B' } };
        break;
      default:
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
        cell.font = { size: 10, bold: true, color: { argb: 'FF475569' } };
        break;
    }
  }

  private autoFitColumns(sheet: ExcelJS.Worksheet, colCount: number) {
    for (let c = 1; c <= colCount; c++) {
      let maxLen = 12;
      sheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
        if (rowNumber <= 2) return;
        const val = row.getCell(c).value;
        const str =
          val && typeof val === 'object' && 'formula' in val
            ? '$999,999.00'
            : String(val ?? '');
        maxLen = Math.max(maxLen, str.length + 4);
      });
      sheet.getColumn(c).width = Math.min(44, maxLen);
    }
  }

  private colLetter(colNumber: number): string {
    return String.fromCharCode(64 + colNumber);
  }

  private async downloadWorkbook(workbook: ExcelJS.Workbook, fileName: string) {
    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
  }
}
