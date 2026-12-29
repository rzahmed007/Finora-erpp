import { format } from 'date-fns';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type {
  CategoryBreakdown,
  ModuleType,
  Transaction,
} from '../types/finance';

export interface MonthlyPdfReportInput {
  moduleType: ModuleType;
  periodLabel: string;
  fileMonthLabel: string;
  transactions: Transaction[];
  expenseBreakdown: CategoryBreakdown[];
  incomeBreakdown: CategoryBreakdown[];
  totalIncome: number;
  totalExpenses: number;
  getCategoryName: (categoryId: string) => string;
  currency?: string;
}

function formatInr(amount: number, currency = 'INR'): string {
  const prefix = currency === 'INR' ? 'Rs. ' : `${currency} `;
  return `${prefix}${Number(amount || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function generateMonthlyFinancialReportPdf(
  input: MonthlyPdfReportInput
): void {
  const {
    moduleType,
    periodLabel,
    fileMonthLabel,
    transactions,
    expenseBreakdown,
    incomeBreakdown,
    totalIncome,
    totalExpenses,
    getCategoryName,
    currency = 'INR',
  } = input;

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  const moduleName =
    moduleType === 'home' ? 'Home Finance' : 'Personal Finance';
  const moduleShort = moduleType === 'home' ? 'Home' : 'Personal';
  const netBalance = totalIncome - totalExpenses;
  const generatedAt = format(new Date(), 'dd MMM yyyy, hh:mm a');

  // 1. Header Banner
  doc.setFillColor(37, 35, 35); // #252323
  doc.roundedRect(margin, 12, 10, 10, 2, 2, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('F', margin + 3.4, 19);

  doc.setTextColor(17, 17, 17);
  doc.setFontSize(16);
  doc.text('FINORA', margin + 13, 17.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text('Monthly Financial Report', margin + 13, 22);

  doc.setFontSize(9);
  doc.setTextColor(51, 51, 51);
  doc.text(`Module: ${moduleName}`, pageWidth - margin, 16, { align: 'right' });
  doc.text(`Period: ${periodLabel}`, pageWidth - margin, 20.5, {
    align: 'right',
  });
  doc.setTextColor(119, 119, 119);
  doc.setFontSize(8);
  doc.text(`Generated: ${generatedAt}`, pageWidth - margin, 25, {
    align: 'right',
  });

  doc.setDrawColor(229, 231, 229);
  doc.line(margin, 29, pageWidth - margin, 29);

  // 2. Financial Summary Cards (4 cards)
  let y = 34;
  const cardGap = 3;
  const cardW = (contentWidth - cardGap * 3) / 4;
  const cardH = 18;

  const summaryCards = [
    {
      label: 'Total Income',
      value: formatInr(totalIncome, currency),
      color: [37, 35, 35] as [number, number, number],
    },
    {
      label: 'Total Expenses',
      value: formatInr(totalExpenses, currency),
      color: [209, 67, 67] as [number, number, number],
    },
    {
      label: 'Net Balance',
      value: formatInr(netBalance, currency),
      color:
        netBalance >= 0
          ? ([37, 35, 35] as [number, number, number])
          : ([209, 67, 67] as [number, number, number]),
    },
    {
      label: 'Total Transactions',
      value: String(transactions.length),
      color: [17, 17, 17] as [number, number, number],
    },
  ];

  summaryCards.forEach((card, idx) => {
    const x = margin + idx * (cardW + cardGap);
    doc.setFillColor(247, 248, 247);
    doc.setDrawColor(229, 231, 229);
    doc.roundedRect(x, y, cardW, cardH, 2, 2, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(119, 119, 119);
    doc.text(card.label, x + 3, y + 6);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...card.color);
    doc.text(card.value, x + 3, y + 13.5);
  });

  y += cardH + 8;

  // 3. Category-wise Expense Breakdown
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(17, 17, 17);
  doc.text('Category-wise Expense Breakdown', margin, y);
  y += 3;

  const sortedExpenses = [...expenseBreakdown].sort(
    (a, b) => b.amount - a.amount
  );

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Category Name', 'Transactions', 'Total Amount', '% of Expenses']],
    body:
      sortedExpenses.length > 0
        ? sortedExpenses.map((c) => [
            c.categoryName,
            String(c.count),
            formatInr(c.amount, currency),
            `${c.percentage.toFixed(1)}%`,
          ])
        : [['No expense records for this period', '0', formatInr(0, currency), '0.0%']],
    headStyles: {
      fillColor: [209, 67, 67],
      textColor: 255,
      fontSize: 8.5,
      fontStyle: 'bold',
    },
    bodyStyles: { fontSize: 8, textColor: [34, 34, 34] },
    alternateRowStyles: { fillColor: [250, 250, 250] },
    showHead: 'everyPage',
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;

  // 4. Category-wise Income Breakdown
  if (y > 245) {
    doc.addPage();
    y = 18;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(17, 17, 17);
  doc.text('Category-wise Income Breakdown', margin, y);
  y += 3;

  const sortedIncome = [...incomeBreakdown].sort((a, b) => b.amount - a.amount);

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Category Name', 'Transactions', 'Total Amount', '% of Income']],
    body:
      sortedIncome.length > 0
        ? sortedIncome.map((c) => [
            c.categoryName,
            String(c.count),
            formatInr(c.amount, currency),
            `${c.percentage.toFixed(1)}%`,
          ])
        : [['No income records for this period', '0', formatInr(0, currency), '0.0%']],
    headStyles: {
      fillColor: [37, 35, 35],
      textColor: 255,
      fontSize: 8.5,
      fontStyle: 'bold',
    },
    bodyStyles: { fontSize: 8, textColor: [34, 34, 34] },
    alternateRowStyles: { fillColor: [250, 250, 250] },
    showHead: 'everyPage',
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;

  // 5. Transaction Summary
  if (y > 235) {
    doc.addPage();
    y = 18;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(17, 17, 17);
  doc.text('Transaction Summary', margin, y);
  y += 3;

  const sortedTransactions = [...transactions].sort((a, b) =>
    a.transactionDate.localeCompare(b.transactionDate)
  );

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Date', 'Description', 'Category', 'Type', 'Amount']],
    body:
      sortedTransactions.length > 0
        ? sortedTransactions.map((t) => [
            t.transactionDate,
            t.description || '-',
            getCategoryName(t.categoryId),
            t.transactionType === 'income' ? 'Income' : 'Expense',
            formatInr(t.amount, currency),
          ])
        : [['-', 'No transactions recorded for this period', '-', '-', formatInr(0, currency)]],
    headStyles: {
      fillColor: [30, 41, 59],
      textColor: 255,
      fontSize: 8.5,
      fontStyle: 'bold',
    },
    bodyStyles: { fontSize: 8, textColor: [34, 34, 34] },
    alternateRowStyles: { fillColor: [250, 250, 250] },
    showHead: 'everyPage',
    didParseCell: (hookData) => {
      if (hookData.section === 'body' && hookData.column.index === 4) {
        const rawRow = hookData.row.raw as unknown[];
        const typeVal = Array.isArray(rawRow) ? rawRow[3] : undefined;
        if (typeVal === 'Income') {
          hookData.cell.styles.textColor = [37, 35, 35];
          hookData.cell.styles.fontStyle = 'bold';
        } else if (typeVal === 'Expense') {
          hookData.cell.styles.textColor = [209, 67, 67];
          hookData.cell.styles.fontStyle = 'bold';
        }
      }
    },
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;

  // 6. Monthly Financial Analysis
  if (y > 245) {
    doc.addPage();
    y = 18;
  }
  doc.setFillColor(247, 248, 247);
  doc.setDrawColor(229, 231, 229);
  doc.roundedRect(margin, y, contentWidth, 34, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(17, 17, 17);
  doc.text('Monthly Financial Analysis', margin + 4, y + 7);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(51, 51, 51);
  const topExpense = sortedExpenses[0]?.categoryName || 'N/A';
  const topIncome = sortedIncome[0]?.categoryName || 'N/A';
  const statusLabel =
    netBalance >= 0
      ? `Net Savings: ${formatInr(netBalance, currency)}`
      : `Net Deficit: ${formatInr(Math.abs(netBalance), currency)}`;

  doc.text(`• Total Income: ${formatInr(totalIncome, currency)}`, margin + 4, y + 14);
  doc.text(`• Total Expenses: ${formatInr(totalExpenses, currency)}`, margin + 4, y + 19.5);
  doc.text(`• ${statusLabel}`, margin + 4, y + 25);
  doc.text(
    `• Highest Expense Category: ${topExpense}   |   Highest Income Category: ${topIncome}`,
    margin + 4,
    y + 30.5
  );

  // 7. Page numbers & footer
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `FINORA • ${moduleName} • Confidential Financial Statement`,
      margin,
      289
    );
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - margin, 289, {
      align: 'right',
    });
  }

  const safeMonth = fileMonthLabel.replace(/[^a-zA-Z0-9_]/g, '_');
  doc.save(`FINORA_${moduleShort}_Report_${safeMonth}.pdf`);
}
