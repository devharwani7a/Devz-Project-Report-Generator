import ExcelJS from 'exceljs';
import type { AppSettings, ProjectReportData, ProjectionOutput } from '../types';
import { hexNoHash, resolveReportTheme } from '../formatting/themes';
import { CONSTITUTION_LABELS, PROPOSAL_NATURE_LABELS, SECTOR_TEMPLATES } from '../templates/sectors';

const INPUT_FILL: ExcelJS.Fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFBEB' } };
let HDR_FILL: ExcelJS.Fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF111B2B' } };
let SUB_FILL: ExcelJS.Fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEBF2EE' } };
let TOTAL_FILL: ExcelJS.Fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD9E5DE' } };
let TITLE_ARGB = 'FF1B4332';
const THIN_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
};
const INR_FMT = '₹#,##,##0.00';
const PCT_FMT = '0.00%';
const DSCR_FMT = '0.00"x"';

function colLetter(idx1Based: number): string {
  let n = idx1Based;
  let out = '';
  while (n > 0) {
    const r = (n - 1) % 26;
    out = String.fromCharCode(65 + r) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
}

function styleHeaderRow(row: ExcelJS.Row, colCount: number) {
  row.height = 24;
  for (let c = 1; c <= colCount; c++) {
    const cell = row.getCell(c);
    cell.fill = HDR_FILL;
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.alignment = { vertical: 'middle', horizontal: c === 1 ? 'left' : 'right', wrapText: true };
    cell.border = THIN_BORDER;
  }
}

function applyRowStyle(
  row: ExcelJS.Row,
  colCount: number,
  kind: 'normal' | 'input' | 'subtotal' | 'total',
  numFmt = INR_FMT
) {
  row.height = 19;
  for (let c = 1; c <= colCount; c++) {
    const cell = row.getCell(c);
    cell.border = THIN_BORDER;
    if (kind === 'total') {
      cell.fill = TOTAL_FILL;
      cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF111B2B' } };
    } else if (kind === 'subtotal') {
      cell.fill = SUB_FILL;
      cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF111B2B' } };
    } else if (kind === 'input' && c > 1) {
      cell.fill = INPUT_FILL;
      cell.font = { name: 'Calibri', size: 10, color: { argb: 'FF1D4ED8' } };
    } else {
      cell.font = { name: 'Calibri', size: 10, color: { argb: 'FF111B2B' } };
    }
    if (c > 1 && numFmt) cell.numFmt = numFmt;
    cell.alignment = { vertical: 'middle', horizontal: c === 1 ? 'left' : 'right' };
  }
}

function setupPrint(ws: ExcelJS.Worksheet, landscape = true) {
  ws.pageSetup = {
    paperSize: 9, // A4
    orientation: landscape ? 'landscape' : 'portrait',
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
  };
  ws.views = [{ state: 'frozen', ySplit: 3, xSplit: 1 }];
}

function addSheetTitle(ws: ExcelJS.Worksheet, title: string, subtitle: string, spanCols: number) {
  ws.mergeCells(1, 1, 1, spanCols);
  const t = ws.getCell(1, 1);
  t.value = title;
  t.font = { name: 'Calibri', size: 13, bold: true, color: { argb: TITLE_ARGB } };
  ws.mergeCells(2, 1, 2, spanCols);
  const s = ws.getCell(2, 1);
  s.value = subtitle;
  s.font = { name: 'Calibri', size: 9, italic: true, color: { argb: 'FF64748B' } };
  ws.getRow(1).height = 24;
  ws.getRow(2).height = 16;
}

export async function generateProjectExcel(
  project: ProjectReportData,
  output: ProjectionOutput,
  settings: AppSettings,
  themeId?: string
): Promise<Buffer> {
  const theme = resolveReportTheme(themeId);
  HDR_FILL = { type: 'pattern', pattern: 'solid', fgColor: { argb: `FF${hexNoHash(theme.headerBg)}` } };
  SUB_FILL = { type: 'pattern', pattern: 'solid', fgColor: { argb: `FF${hexNoHash(theme.subBg)}` } };
  TOTAL_FILL = { type: 'pattern', pattern: 'solid', fgColor: { argb: `FF${hexNoHash(theme.totalBg)}` } };
  TITLE_ARGB = `FF${hexNoHash(theme.accent)}`;

  const wb = new ExcelJS.Workbook();
  wb.creator = settings.consultantName || settings.firmName || 'ArthaReport';
  wb.created = new Date();

  const n = output.years.length;
  const fyHeaders = output.fyLabels.map((l) => `${l} (Proj.)`);

  // 1. Project Information
  const wsInfo = wb.addWorksheet('Project Information');
  addSheetTitle(wsInfo, project.title, 'Indian Business Project Report — Amounts stored in Exact INR', 2);
  wsInfo.columns = [{ width: 32 }, { width: 58 }];
  const infoPairs: Array<[string, string | number]> = [
    ['Enterprise Name', project.business.name],
    ['Trade Name', project.business.tradeName || ''],
    ['Constitution', CONSTITUTION_LABELS[project.constitution] || project.constitution],
    ['Business Category', SECTOR_TEMPLATES[project.businessCategory]?.label || project.businessCategory],
    ['Nature of Proposal', project.proposalNatures.map((p) => PROPOSAL_NATURE_LABELS[p] || p).join(', ')],
    ['Project Location', project.projectLocation],
    ['Registered Address', project.business.registeredAddress],
    ['PAN', project.business.pan],
    ['GSTIN', project.business.gstin],
    ['Udyam Registration', project.business.udyamNumber],
    ['First Projection FY', fyHeaders[0]],
    ['Projection Years', n],
    ['Report Status', project.status],
    ['Consultant / Firm', settings.firmName || settings.consultantName],
    ['Basis & Disclaimer', settings.disclaimerText],
  ];
  const rHdr = wsInfo.addRow(['Field', 'Value']);
  styleHeaderRow(rHdr, 2);
  infoPairs.forEach(([k, v]) => {
    const r = wsInfo.addRow([k, v]);
    applyRowStyle(r, 2, 'normal', '');
    r.getCell(2).alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
  });
  setupPrint(wsInfo, false);

  // 2. Promoter Details
  const wsProm = wb.addWorksheet('Promoter Details');
  addSheetTitle(wsProm, 'Promoter / Partner / Director Details', project.business.name, 7);
  wsProm.columns = [
    { width: 24 },
    { width: 18 },
    { width: 22 },
    { width: 24 },
    { width: 16 },
    { width: 18 },
    { width: 12 },
  ];
  styleHeaderRow(wsProm.addRow(['Name', 'Designation', 'Qualifications', 'Experience', 'Net Worth (₹)', 'Contribution (₹)', 'Share %']), 7);
  project.business.promoters.forEach((p) => {
    const r = wsProm.addRow([
      p.name,
      p.designation,
      [p.educationalQualification, p.professionalQualification].filter(Boolean).join(', '),
      p.relevantBusinessExperience || p.workExperience,
      p.netWorth || 0,
      p.capitalContribution || 0,
      (p.ownershipPercentage || 0) / 100,
    ]);
    applyRowStyle(r, 7, 'input', INR_FMT);
    r.getCell(7).numFmt = PCT_FMT;
    r.getCell(2).alignment = { horizontal: 'left' };
    r.getCell(3).alignment = { horizontal: 'left' };
    r.getCell(4).alignment = { horizontal: 'left' };
  });
  setupPrint(wsProm, true);

  // 3. Project Cost (with live SUM formula)
  const wsCost = wb.addWorksheet('Project Cost');
  addSheetTitle(wsCost, 'Project Cost Estimate', 'All figures in Exact INR (Yellow = Input cells, Tinted = Formula totals)', 4);
  wsCost.columns = [{ width: 26 }, { width: 20 }, { width: 34 }, { width: 20 }];
  styleHeaderRow(wsCost.addRow(['Category', 'Sub-Category', 'Description', 'Amount (₹)']), 4);
  const costStart = 4;
  project.projectCosts.forEach((c) => {
    const r = wsCost.addRow([c.category.replace(/_/g, ' '), c.subCategory, c.description, c.amount]);
    applyRowStyle(r, 4, 'input', INR_FMT);
    r.getCell(2).alignment = { horizontal: 'left' };
    r.getCell(3).alignment = { horizontal: 'left' };
  });
  const costEnd = Math.max(costStart, 3 + project.projectCosts.length);
  const totalCostRow = wsCost.addRow([
    'Total Project Cost',
    '',
    '',
    project.projectCosts.length > 0 ? { formula: `SUM(D${costStart}:D${costEnd})`, result: output.totalProjectCost } : 0,
  ]);
  applyRowStyle(totalCostRow, 4, 'total', INR_FMT);
  const totalCostRef = `'Project Cost'!D${totalCostRow.number}`;
  setupPrint(wsCost, false);

  // 4. Means of Finance (with live SUM & reconciliation check!)
  const wsFin = wb.addWorksheet('Means of Finance');
  addSheetTitle(wsFin, 'Means of Finance', 'Anticipated subsidies are excluded from assured sources', 4);
  wsFin.columns = [{ width: 28 }, { width: 32 }, { width: 16 }, { width: 20 }];
  styleHeaderRow(wsFin.addRow(['Source Type', 'Description', 'Status', 'Amount (₹)']), 4);
  const finStart = 4;
  project.financeSources.forEach((f) => {
    const r = wsFin.addRow([f.sourceType.replace(/_/g, ' '), f.description, f.status, f.amount]);
    applyRowStyle(r, 4, 'input', INR_FMT);
    r.getCell(2).alignment = { horizontal: 'left' };
    r.getCell(3).alignment = { horizontal: 'center' };
  });
  const finEnd = Math.max(finStart, 3 + project.financeSources.length);
  const totalFinRow = wsFin.addRow([
    'Total Means of Finance (All)',
    '',
    '',
    project.financeSources.length > 0 ? { formula: `SUM(D${finStart}:D${finEnd})`, result: output.totalMeansOfFinance } : 0,
  ]);
  applyRowStyle(totalFinRow, 4, 'subtotal', INR_FMT);
  const assuredRow = wsFin.addRow([
    'Total Assured Means of Finance',
    'Excludes ANTICIPATED subsidy',
    '',
    project.financeSources.length > 0
      ? {
          formula: `SUMIFS(D${finStart}:D${finEnd},A${finStart}:A${finEnd},"<>SUBSIDY")+SUMIFS(D${finStart}:D${finEnd},A${finStart}:A${finEnd},"SUBSIDY",C${finStart}:C${finEnd},"<>ANTICIPATED")`,
          result: output.totalAssuredMeansOfFinance,
        }
      : 0,
  ]);
  applyRowStyle(assuredRow, 4, 'total', INR_FMT);
  const diffRow = wsFin.addRow([
    'Difference (Project Cost − Assured Finance)',
    '',
    '',
    { formula: `${totalCostRef}-D${assuredRow.number}`, result: output.projectCostFinanceDifference },
  ]);
  applyRowStyle(diffRow, 4, 'subtotal', INR_FMT);
  setupPrint(wsFin, false);

  // 5. Historical P&L
  const wsHPL = wb.addWorksheet('Historical P&L');
  addSheetTitle(wsHPL, 'Historical Profit & Loss Account', 'Actual and Provisional historical statements (INR)', Math.max(2, 1 + output.historicalPL.length));
  wsHPL.columns = [{ width: 32 }, ...output.historicalPL.map(() => ({ width: 20 }))];
  styleHeaderRow(wsHPL.addRow(['Particulars', ...output.historicalPL.map((h) => `${h.fyLabel} (${h.status})`)]), Math.max(2, 1 + output.historicalPL.length));
  if (output.historicalPL.length > 0) {
    const hRows: Array<[string, number[], 'normal' | 'subtotal' | 'total']> = [
      ['Total Revenue', output.historicalPL.map((h) => h.data.totalRevenue), 'normal'],
      ['Other Income', output.historicalPL.map((h) => h.data.otherIncome), 'normal'],
      ['Direct Costs / COGS', output.historicalPL.map((h) => h.data.totalDirectCost), 'normal'],
      ['Gross Profit', output.historicalPL.map((h) => h.data.grossProfit), 'subtotal'],
      ['Operating Expenses', output.historicalPL.map((h) => h.data.totalOperatingExpenses), 'normal'],
      ['EBITDA', output.historicalPL.map((h) => h.data.ebitda), 'subtotal'],
      ['Depreciation', output.historicalPL.map((h) => h.data.depreciation), 'normal'],
      ['EBIT', output.historicalPL.map((h) => h.data.ebit), 'normal'],
      ['Interest', output.historicalPL.map((h) => h.data.interest), 'normal'],
      ['Profit Before Tax (PBT)', output.historicalPL.map((h) => h.data.pbt), 'subtotal'],
      ['Income Tax', output.historicalPL.map((h) => h.data.incomeTax), 'normal'],
      ['Profit After Tax (PAT)', output.historicalPL.map((h) => h.data.pat), 'total'],
    ];
    hRows.forEach(([lbl, vals, kind]) => applyRowStyle(wsHPL.addRow([lbl, ...vals]), 1 + vals.length, kind));
  } else {
    wsHPL.addRow(['No historical statements entered (New Business or blank).']);
  }
  setupPrint(wsHPL);

  // 6. Historical Balance Sheet
  const wsHBS = wb.addWorksheet('Historical Balance Sheet');
  addSheetTitle(wsHBS, 'Historical Balance Sheet', 'Actual and Provisional historical balances (INR)', Math.max(2, 1 + output.historicalBS.length));
  wsHBS.columns = [{ width: 32 }, ...output.historicalBS.map(() => ({ width: 20 }))];
  styleHeaderRow(wsHBS.addRow(['Particulars', ...output.historicalBS.map((h) => `${h.fyLabel} (${h.status})`)]), Math.max(2, 1 + output.historicalBS.length));
  if (output.historicalBS.length > 0) {
    const hRows: Array<[string, number[], 'normal' | 'subtotal' | 'total']> = [
      ['Capital', output.historicalBS.map((h) => h.data.capital), 'normal'],
      ['Reserves & Surplus', output.historicalBS.map((h) => h.data.reservesAndSurplus), 'normal'],
      ['Long-Term Borrowings', output.historicalBS.map((h) => h.data.longTermBorrowings), 'normal'],
      ['Short-Term Borrowings', output.historicalBS.map((h) => h.data.shortTermBorrowings), 'normal'],
      ['Trade Payables', output.historicalBS.map((h) => h.data.tradePayables), 'normal'],
      ['Total Equity & Liabilities', output.historicalBS.map((h) => h.data.totalEquityAndLiabilities), 'total'],
      ['Net Fixed Assets', output.historicalBS.map((h) => h.data.netFixedAssets), 'normal'],
      ['Inventory', output.historicalBS.map((h) => h.data.inventory), 'normal'],
      ['Trade Receivables', output.historicalBS.map((h) => h.data.tradeReceivables), 'normal'],
      ['Cash & Bank', output.historicalBS.map((h) => h.data.cashAndBank), 'normal'],
      ['Total Assets', output.historicalBS.map((h) => h.data.totalAssets), 'total'],
      ['Difference (Assets − E&L)', output.historicalBS.map((h) => h.data.difference), 'subtotal'],
    ];
    hRows.forEach(([lbl, vals, kind]) => applyRowStyle(wsHBS.addRow([lbl, ...vals]), 1 + vals.length, kind));
  } else {
    wsHBS.addRow(['No historical Balance Sheet entered.']);
  }
  setupPrint(wsHBS);

  // 7. Assumptions
  const wsAssump = wb.addWorksheet('Assumptions');
  addSheetTitle(wsAssump, 'Financial Assumptions & Conventions', 'Yellow cells represent key inputs. Formulas follow Indian April–March FYs.', 1 + n);
  wsAssump.columns = [{ width: 34 }, ...fyHeaders.map(() => ({ width: 17 }))];
  styleHeaderRow(wsAssump.addRow(['Assumption', ...fyHeaders]), 1 + n);
  applyRowStyle(wsAssump.addRow(['Revenue Method', project.assumptions.revenueMethod]), 1 + n, 'input', '');
  applyRowStyle(wsAssump.addRow(['Base-Year Revenue (₹)', project.assumptions.baseYearRevenue]), 1 + n, 'input', INR_FMT);
  applyRowStyle(wsAssump.addRow(['Revenue Growth (%)', ...project.assumptions.revenueGrowthByYear.map((v) => (v || 0) / 100)]), 1 + n, 'input', PCT_FMT);
  applyRowStyle(wsAssump.addRow(['Effective Income Tax Rate (%)', ...project.assumptions.taxRatePctByYear.map((v) => (v || 0) / 100)]), 1 + n, 'input', PCT_FMT);
  applyRowStyle(wsAssump.addRow(['Inventory Holding Days', project.assumptions.workingCapital.inventoryDays]), 1 + n, 'input', '0');
  applyRowStyle(wsAssump.addRow(['Debtor Days', project.assumptions.workingCapital.debtorDays]), 1 + n, 'input', '0');
  applyRowStyle(wsAssump.addRow(['Creditor Days', project.assumptions.workingCapital.creditorDays]), 1 + n, 'input', '0');
  applyRowStyle(wsAssump.addRow(['Working Capital Limit (₹)', project.assumptions.workingCapital.workingCapitalLoanLimit]), 1 + n, 'input', INR_FMT);
  applyRowStyle(wsAssump.addRow(['WC Interest Rate (%)', project.assumptions.workingCapital.workingCapitalInterestPct / 100]), 1 + n, 'input', PCT_FMT);
  wsAssump.addRow([]);
  const convHdr = wsAssump.addRow(['Formula Convention', 'Definition']);
  convHdr.font = { bold: true };
  wsAssump.addRow(['DSCR', '(PAT + Depreciation + Term Loan Interest) / (Principal Repayment + Term Loan Interest)']);
  wsAssump.addRow(['Working Capital', 'Inventory = Direct Costs × Days/365; Receivables = Revenue × Days/365; Creditors = Direct Costs × Days/365']);
  wsAssump.addRow(['Depreciation', 'Accounting SLM/WDV per asset schedule; separate from Income Tax Act depreciation.']);
  setupPrint(wsAssump);

  // 8. Depreciation Schedule
  const wsDep = wb.addWorksheet('Depreciation Schedule');
  addSheetTitle(wsDep, 'Fixed Assets & Depreciation Schedule', 'All amounts in Exact INR (Projected years)', 1 + n);
  wsDep.columns = [{ width: 30 }, ...fyHeaders.map(() => ({ width: 18 }))];
  styleHeaderRow(wsDep.addRow(['Particulars', ...fyHeaders]), 1 + n);
  const ds = output.depreciationSchedule;
  const rOpenG = wsDep.addRow(['Opening Gross Block', ...ds.map((d) => d.openingGrossBlock)]);
  applyRowStyle(rOpenG, 1 + n, 'normal');
  const rAdd = wsDep.addRow(['Additions', ...ds.map((d) => d.additions)]);
  applyRowStyle(rAdd, 1 + n, 'input');
  const rDisp = wsDep.addRow(['Disposals', ...ds.map((d) => d.disposals)]);
  applyRowStyle(rDisp, 1 + n, 'input');
  const rCloseG = wsDep.addRow([
    'Closing Gross Block',
    ...ds.map((d, i) => {
      const col = colLetter(i + 2);
      return { formula: `${col}${rOpenG.number}+${col}${rAdd.number}-${col}${rDisp.number}`, result: d.closingGrossBlock };
    }),
  ]);
  applyRowStyle(rCloseG, 1 + n, 'subtotal');
  const rDepYr = wsDep.addRow(['Depreciation for Year', ...ds.map((d) => d.totalDepreciation)]);
  applyRowStyle(rDepYr, 1 + n, 'input');
  const rAccum = wsDep.addRow(['Closing Accumulated Depreciation', ...ds.map((d) => d.closingAccumulatedDep)]);
  applyRowStyle(rAccum, 1 + n, 'normal');
  const rNet = wsDep.addRow([
    'Closing Net Block',
    ...ds.map((d, i) => {
      const col = colLetter(i + 2);
      return { formula: `${col}${rCloseG.number}-${col}${rAccum.number}`, result: d.closingNetBlock };
    }),
  ]);
  applyRowStyle(rNet, 1 + n, 'total');
  setupPrint(wsDep);

  // 9. Loan Repayment Schedule
  const wsLoan = wb.addWorksheet('Loan Repayment Schedule');
  addSheetTitle(wsLoan, 'Term Loan Repayment Schedule', 'Interest accrued only from disbursement date onward (INR)', 7);
  wsLoan.columns = [
    { width: 26 },
    { width: 14 },
    { width: 17 },
    { width: 17 },
    { width: 17 },
    { width: 17 },
    { width: 18 },
  ];
  styleHeaderRow(wsLoan.addRow(['Loan Facility', 'FY', 'Opening Bal.', 'Interest', 'Principal', 'Total Service', 'Closing Bal.']), 7);
  output.loanSchedulesByYear.forEach((row) => {
    const r = wsLoan.addRow([
      row.loanName,
      row.fyLabel,
      row.openingBalance,
      row.interest,
      row.principal,
      null,
      null,
    ]);
    r.getCell(6).value = { formula: `D${r.number}+E${r.number}`, result: row.totalDebtService };
    r.getCell(7).value = { formula: `C${r.number}+${row.disbursement}-E${r.number}`, result: row.closingBalance };
    applyRowStyle(r, 7, 'normal', INR_FMT);
    r.getCell(2).alignment = { horizontal: 'center' };
  });
  setupPrint(wsLoan);

  // 10. Projected P&L (with live Excel formulas!)
  const wsPL = wb.addWorksheet('Projected P&L');
  addSheetTitle(wsPL, 'Projected Profit & Loss Account', 'Linked live formulas reconciling with ArthaReport calculation engine (INR)', 1 + n);
  wsPL.columns = [{ width: 32 }, ...fyHeaders.map(() => ({ width: 18 }))];
  styleHeaderRow(wsPL.addRow(['Particulars', ...fyHeaders]), 1 + n);
  const pl = output.projectedPL;

  const plRev = wsPL.addRow(['Revenue from Operations', ...pl.map((y) => y.revenueFromOperations)]);
  applyRowStyle(plRev, 1 + n, 'input');
  const plOther = wsPL.addRow(['Other Income', ...pl.map((y) => y.otherIncome)]);
  applyRowStyle(plOther, 1 + n, 'input');
  const plTotInc = wsPL.addRow([
    'Total Income',
    ...pl.map((y, i) => {
      const c = colLetter(i + 2);
      return { formula: `${c}${plRev.number}+${c}${plOther.number}`, result: y.totalIncome };
    }),
  ]);
  applyRowStyle(plTotInc, 1 + n, 'subtotal');
  const plDir = wsPL.addRow(['Cost of Materials / Direct Costs', ...pl.map((y) => y.directCosts)]);
  applyRowStyle(plDir, 1 + n, 'input');
  const plGP = wsPL.addRow([
    'Gross Profit',
    ...pl.map((y, i) => {
      const c = colLetter(i + 2);
      return { formula: `${c}${plRev.number}-${c}${plDir.number}`, result: y.grossProfit };
    }),
  ]);
  applyRowStyle(plGP, 1 + n, 'subtotal');
  const plEmp = wsPL.addRow(['Employee Expenses', ...pl.map((y) => y.employeeExpenses)]);
  applyRowStyle(plEmp, 1 + n, 'input');
  const plOpEx = wsPL.addRow(['Other Operating Expenses', ...pl.map((y) => y.otherOperatingExpenses)]);
  applyRowStyle(plOpEx, 1 + n, 'input');
  const plEBITDA = wsPL.addRow([
    'EBITDA',
    ...pl.map((y, i) => {
      const c = colLetter(i + 2);
      return { formula: `${c}${plGP.number}+${c}${plOther.number}-${c}${plEmp.number}-${c}${plOpEx.number}`, result: y.ebitda };
    }),
  ]);
  applyRowStyle(plEBITDA, 1 + n, 'subtotal');
  const plDep = wsPL.addRow([
    'Depreciation',
    ...pl.map((y, i) => {
      const c = colLetter(i + 2);
      return { formula: `'Depreciation Schedule'!${c}${rDepYr.number}`, result: y.depreciation };
    }),
  ]);
  applyRowStyle(plDep, 1 + n, 'normal');
  const plPreAm = wsPL.addRow(['Preliminary Expense Amortisation', ...pl.map((y) => y.preliminaryAmortisation)]);
  applyRowStyle(plPreAm, 1 + n, 'normal');
  const plEBIT = wsPL.addRow([
    'EBIT',
    ...pl.map((y, i) => {
      const c = colLetter(i + 2);
      return { formula: `${c}${plEBITDA.number}-${c}${plDep.number}-${c}${plPreAm.number}`, result: y.ebit };
    }),
  ]);
  applyRowStyle(plEBIT, 1 + n, 'subtotal');
  const plIntTL = wsPL.addRow(['Interest on Term Loans', ...pl.map((y) => y.termLoanInterest)]);
  applyRowStyle(plIntTL, 1 + n, 'normal');
  const plIntWC = wsPL.addRow(['Interest on Working Capital', ...pl.map((y) => y.workingCapitalInterest)]);
  applyRowStyle(plIntWC, 1 + n, 'normal');
  const plFin = wsPL.addRow([
    'Total Finance Costs',
    ...pl.map((y, i) => {
      const c = colLetter(i + 2);
      return { formula: `${c}${plIntTL.number}+${c}${plIntWC.number}`, result: y.totalFinanceCosts };
    }),
  ]);
  applyRowStyle(plFin, 1 + n, 'normal');
  const plPBT = wsPL.addRow([
    'Profit Before Tax (PBT)',
    ...pl.map((y, i) => {
      const c = colLetter(i + 2);
      return { formula: `${c}${plEBIT.number}-${c}${plFin.number}`, result: y.pbt };
    }),
  ]);
  applyRowStyle(plPBT, 1 + n, 'subtotal');
  const plTax = wsPL.addRow(['Income Tax (Estimated)', ...pl.map((y) => y.incomeTax)]);
  applyRowStyle(plTax, 1 + n, 'input');
  const plPAT = wsPL.addRow([
    'Profit After Tax (PAT)',
    ...pl.map((y, i) => {
      const c = colLetter(i + 2);
      return { formula: `${c}${plPBT.number}-${c}${plTax.number}`, result: y.pat };
    }),
  ]);
  applyRowStyle(plPAT, 1 + n, 'total');
  setupPrint(wsPL);

  // 11. Projected Balance Sheet (live SUM & check formulas!)
  const wsBS = wb.addWorksheet('Projected Balance Sheet');
  addSheetTitle(wsBS, 'Projected Balance Sheet', 'Difference row MUST equal zero — no silent balancing plugs (INR)', 1 + n);
  wsBS.columns = [{ width: 32 }, ...fyHeaders.map(() => ({ width: 18 }))];
  styleHeaderRow(wsBS.addRow(['Particulars', ...fyHeaders]), 1 + n);
  const bs = output.projectedBS;

  const bCap = wsBS.addRow(['Share / Proprietor Capital', ...bs.map((y) => y.shareCapital + y.additionalCapitalCumulative)]);
  applyRowStyle(bCap, 1 + n, 'normal');
  const bRes = wsBS.addRow(['Reserves & Surplus', ...bs.map((y) => y.reservesAndSurplus)]);
  applyRowStyle(bRes, 1 + n, 'normal');
  const bEq = wsBS.addRow([
    'Total Equity',
    ...bs.map((y, i) => ({ formula: `${colLetter(i + 2)}${bCap.number}+${colLetter(i + 2)}${bRes.number}`, result: y.totalEquity })),
  ]);
  applyRowStyle(bEq, 1 + n, 'subtotal');
  const bTL = wsBS.addRow(['Term Loans', ...bs.map((y) => y.termLoansClosing)]);
  applyRowStyle(bTL, 1 + n, 'normal');
  const bUL = wsBS.addRow(['Unsecured Loans', ...bs.map((y) => y.unsecuredLoans)]);
  applyRowStyle(bUL, 1 + n, 'normal');
  const bSub = wsBS.addRow(['Subsidy Reserve', ...bs.map((y) => y.subsidyReserve)]);
  applyRowStyle(bSub, 1 + n, 'normal');
  const bONCL = wsBS.addRow(['Other Non-Current Liabilities', ...bs.map((y) => y.otherNonCurrentLiabilities)]);
  applyRowStyle(bONCL, 1 + n, 'normal');
  const bWC = wsBS.addRow(['Working Capital Borrowings', ...bs.map((y) => y.workingCapitalBorrowings)]);
  applyRowStyle(bWC, 1 + n, 'normal');
  const bCr = wsBS.addRow(['Trade Creditors', ...bs.map((y) => y.tradeCreditors)]);
  applyRowStyle(bCr, 1 + n, 'normal');
  const bOCL = wsBS.addRow(['Other Current Liabilities', ...bs.map((y) => y.otherCurrentLiabilities)]);
  applyRowStyle(bOCL, 1 + n, 'normal');
  const bEL = wsBS.addRow([
    'Total Equity & Liabilities',
    ...bs.map((y, i) => {
      const c = colLetter(i + 2);
      return {
        formula: `${c}${bEq.number}+SUM(${c}${bTL.number}:${c}${bOCL.number})`,
        result: y.totalEquityAndLiabilities,
      };
    }),
  ]);
  applyRowStyle(bEL, 1 + n, 'total');

  wsBS.addRow([]);
  const bNFA = wsBS.addRow(['Net Fixed Assets', ...bs.map((y) => y.netFixedAssets)]);
  applyRowStyle(bNFA, 1 + n, 'normal');
  const bInvst = wsBS.addRow(['Investments', ...bs.map((y) => y.investments)]);
  applyRowStyle(bInvst, 1 + n, 'normal');
  const bPre = wsBS.addRow(['Unamortised Preliminary Exp.', ...bs.map((y) => y.preliminaryExpensesClosing)]);
  applyRowStyle(bPre, 1 + n, 'normal');
  const bInv = wsBS.addRow(['Inventory', ...bs.map((y) => y.inventory)]);
  applyRowStyle(bInv, 1 + n, 'normal');
  const bRec = wsBS.addRow(['Trade Receivables', ...bs.map((y) => y.tradeReceivables)]);
  applyRowStyle(bRec, 1 + n, 'normal');
  const bCash = wsBS.addRow(['Cash & Bank Balances', ...bs.map((y) => y.cashAndBank)]);
  applyRowStyle(bCash, 1 + n, 'normal');
  const bLA = wsBS.addRow(['Loans & Advances', ...bs.map((y) => y.loansAndAdvances)]);
  applyRowStyle(bLA, 1 + n, 'normal');
  const bOCA = wsBS.addRow(['Other Current Assets', ...bs.map((y) => y.otherCurrentAssets)]);
  applyRowStyle(bOCA, 1 + n, 'normal');
  const bAdj = wsBS.addRow(['Manual Adjustment (Labelled)', ...bs.map((y) => y.manualAdjustment)]);
  applyRowStyle(bAdj, 1 + n, 'input');
  const bAssets = wsBS.addRow([
    'Total Assets',
    ...bs.map((y, i) => {
      const c = colLetter(i + 2);
      return { formula: `SUM(${c}${bNFA.number}:${c}${bAdj.number})`, result: y.totalAssets };
    }),
  ]);
  applyRowStyle(bAssets, 1 + n, 'total');
  const bDiff = wsBS.addRow([
    'Balance Check (Assets − E&L)',
    ...bs.map((y, i) => {
      const c = colLetter(i + 2);
      return { formula: `${c}${bAssets.number}-${c}${bEL.number}`, result: y.difference };
    }),
  ]);
  applyRowStyle(bDiff, 1 + n, 'subtotal');
  setupPrint(wsBS);

  // 12. DSCR Sheet (live Excel formulas!)
  const wsDSCR = wb.addWorksheet('DSCR');
  addSheetTitle(wsDSCR, 'Debt Service Coverage Ratio (DSCR)', output.dscrFormulaNote, 1 + n);
  wsDSCR.columns = [{ width: 32 }, ...fyHeaders.map(() => ({ width: 18 }))];
  styleHeaderRow(wsDSCR.addRow(['Particulars', ...fyHeaders]), 1 + n);
  const dRows = output.dscrSchedule;

  const dPAT = wsDSCR.addRow([
    'Profit After Tax (PAT)',
    ...dRows.map((d, i) => ({ formula: `'Projected P&L'!${colLetter(i + 2)}${plPAT.number}`, result: d.pat })),
  ]);
  applyRowStyle(dPAT, 1 + n, 'normal');
  const dDep = wsDSCR.addRow([
    'Add: Depreciation',
    ...dRows.map((d, i) => ({ formula: `'Projected P&L'!${colLetter(i + 2)}${plDep.number}`, result: d.depreciation })),
  ]);
  applyRowStyle(dDep, 1 + n, 'normal');
  const dInt = wsDSCR.addRow([
    'Add: Interest on Term Loans',
    ...dRows.map((d, i) => ({ formula: `'Projected P&L'!${colLetter(i + 2)}${plIntTL.number}`, result: d.interestOnTermLoans })),
  ]);
  applyRowStyle(dInt, 1 + n, 'normal');
  const dCash = wsDSCR.addRow([
    'Cash Accrual Available (A)',
    ...dRows.map((d, i) => {
      const c = colLetter(i + 2);
      return { formula: `SUM(${c}${dPAT.number}:${c}${dInt.number})`, result: d.cashAccrualAvailable };
    }),
  ]);
  applyRowStyle(dCash, 1 + n, 'subtotal');
  const dPrinc = wsDSCR.addRow(['Principal Repayment (Term Loans)', ...dRows.map((d) => d.principalRepayment)]);
  applyRowStyle(dPrinc, 1 + n, 'normal');
  const dIntB = wsDSCR.addRow([
    'Interest on Term Loans',
    ...dRows.map((d, i) => ({ formula: `${colLetter(i + 2)}${dInt.number}`, result: d.interestOnTermLoans })),
  ]);
  applyRowStyle(dIntB, 1 + n, 'normal');
  const dDS = wsDSCR.addRow([
    'Total Debt Service (B)',
    ...dRows.map((d, i) => {
      const c = colLetter(i + 2);
      return { formula: `${c}${dPrinc.number}+${c}${dIntB.number}`, result: d.totalDebtService };
    }),
  ]);
  applyRowStyle(dDS, 1 + n, 'subtotal');
  const dRatio = wsDSCR.addRow([
    'Annual DSCR (A ÷ B)',
    ...dRows.map((d, i) => {
      const c = colLetter(i + 2);
      return {
        formula: `IF(${c}${dDS.number}>0,${c}${dCash.number}/${c}${dDS.number},"N/A")`,
        result: d.dscr ?? 'N/A',
      };
    }),
  ]);
  applyRowStyle(dRatio, 1 + n, 'total', DSCR_FMT);
  wsDSCR.addRow([]);
  const avgRow = wsDSCR.addRow([
    'Average DSCR (Repayment Years Only)',
    {
      formula: `IF(SUM(B${dDS.number}:${colLetter(n + 1)}${dDS.number})>0,SUM(B${dCash.number}:${colLetter(n + 1)}${dCash.number})/SUM(B${dDS.number}:${colLetter(n + 1)}${dDS.number}),"N/A")`,
      result: output.averageDSCR ?? 'N/A',
    },
  ]);
  applyRowStyle(avgRow, 2, 'total', DSCR_FMT);
  setupPrint(wsDSCR);

  const buf = await wb.xlsx.writeBuffer();
  return Buffer.from(buf);
}
