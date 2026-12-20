import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  HeadingLevel,
  Packer,
  PageBreak,
  PageNumber,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import type { AppSettings, ProjectReportData, ProjectionOutput } from '../types';
import { formatDSCR, formatINR, formatPercent, getScaleLabel } from '../formatting/indian';
import { hexNoHash, resolveReportTheme } from '../formatting/themes';
import { CONSTITUTION_LABELS, PROPOSAL_NATURE_LABELS, SECTOR_TEMPLATES } from '../templates/sectors';

const MUTED = '526071';
const ALT_BG = 'F4F6F8';
const BORDER_COLOR = 'CBD5E1';

const CELL_BORDER = {
  top: { style: BorderStyle.SINGLE, size: 4, color: BORDER_COLOR },
  bottom: { style: BorderStyle.SINGLE, size: 4, color: BORDER_COLOR },
  left: { style: BorderStyle.SINGLE, size: 4, color: BORDER_COLOR },
  right: { style: BorderStyle.SINGLE, size: 4, color: BORDER_COLOR },
};

export async function generateProjectWord(
  project: ProjectReportData,
  output: ProjectionOutput,
  settings: AppSettings,
  themeId?: string
): Promise<Buffer> {
  const theme = resolveReportTheme(themeId);
  const NAVY = hexNoHash(theme.headerBg);
  const ACCENT = hexNoHash(theme.accent);
  const SUB_BG = hexNoHash(theme.subBg);
  const TOTAL_BG = hexNoHash(theme.totalBg);
  const HDR_BG = NAVY;

  function makeTable(
    headers: string[],
    rows: Array<{ cells: string[]; style?: 'normal' | 'subtotal' | 'total' }>,
    rightAlignFrom = 1
  ): Table {
    const headerRow = new TableRow({
      tableHeader: true,
      children: headers.map(
        (h, i) =>
          new TableCell({
            shading: { fill: HDR_BG, type: ShadingType.CLEAR },
            borders: CELL_BORDER,
            children: [
              new Paragraph({
                alignment: i >= rightAlignFrom ? AlignmentType.RIGHT : AlignmentType.LEFT,
                spacing: { before: 60, after: 60 },
                children: [new TextRun({ text: h, bold: true, color: 'FFFFFF', size: 16, font: 'Calibri' })],
              }),
            ],
          })
      ),
    });

    const bodyRows = rows.map(
      (r, rIdx) =>
        new TableRow({
          children: r.cells.map(
            (val, i) =>
              new TableCell({
                shading:
                  r.style === 'total'
                    ? { fill: TOTAL_BG, type: ShadingType.CLEAR }
                    : r.style === 'subtotal'
                      ? { fill: SUB_BG, type: ShadingType.CLEAR }
                      : rIdx % 2 === 1
                        ? { fill: ALT_BG, type: ShadingType.CLEAR }
                        : undefined,
                borders: CELL_BORDER,
                children: [
                  new Paragraph({
                    alignment: i >= rightAlignFrom ? AlignmentType.RIGHT : AlignmentType.LEFT,
                    spacing: { before: 45, after: 45 },
                    children: [
                      new TextRun({
                        text: val,
                        bold: r.style === 'total' || r.style === 'subtotal',
                        color: '111B2B',
                        size: 16,
                        font: 'Calibri',
                      }),
                    ],
                  }),
                ],
              })
          ),
        })
    );

    return new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [headerRow, ...bodyRows],
    });
  }

  function makeHeading(num: string, title: string): Paragraph {
    return new Paragraph({
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 280, after: 120 },
      border: { bottom: { color: ACCENT, size: 8, style: BorderStyle.SINGLE, space: 4 } },
      children: [new TextRun({ text: `${num} ${title}`, bold: true, color: ACCENT, size: 26, font: 'Georgia' })],
    });
  }

  function makeSubHeading(text: string): Paragraph {
    return new Paragraph({
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 180, after: 80 },
      children: [new TextRun({ text, bold: true, color: ACCENT, size: 20, font: 'Calibri' })],
    });
  }

  function makeBody(text: string): Paragraph[] {
    return text
      .split(/\n+/)
      .filter((p) => p.trim())
      .map(
        (p) =>
          new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            spacing: { before: 40, after: 80, line: 276 },
            children: [new TextRun({ text: p.trim(), color: '111B2B', size: 19, font: 'Calibri' })],
          })
      );
  }

  const scale = settings.defaultCurrencyScale || 'LAKHS';
  const scaleLabel = getScaleLabel(scale);
  const money = (v: number) => formatINR(v, { scale, symbol: '₹', showParensForNegative: true });
  const projYearCols = output.fyLabels.map((l) => `${l} (Projected)`);

  const activeChapters = [...project.narratives]
    .filter((c) => c.included)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const children: Array<Paragraph | Table> = [
    // Cover page
    new Paragraph({
      spacing: { before: 600, after: 200 },
      children: [
        new TextRun({
          text: (settings.coverSubtitle || 'BANK LOAN PROJECT REPORT').toUpperCase(),
          bold: true,
          color: ACCENT,
          size: 22,
          font: 'Calibri',
        }),
      ],
    }),
    new Paragraph({
      spacing: { before: 120, after: 160 },
      children: [new TextRun({ text: project.title, bold: true, color: NAVY, size: 46, font: 'Georgia' })],
    }),
    new Paragraph({
      spacing: { before: 80, after: 400 },
      border: { bottom: { color: BORDER_COLOR, size: 6, style: BorderStyle.SINGLE, space: 12 } },
      children: [new TextRun({ text: project.business.name, color: MUTED, size: 28, font: 'Georgia' })],
    }),
    makeTable(
      ['Particulars', 'Details'],
      [
        { cells: ['Constitution', CONSTITUTION_LABELS[project.constitution] || project.constitution] },
        { cells: ['Business Category', SECTOR_TEMPLATES[project.businessCategory]?.label || project.businessCategory] },
        { cells: ['Nature of Proposal', project.proposalNatures.map((n) => PROPOSAL_NATURE_LABELS[n] || n).join(', ')] },
        { cells: ['Project Location', project.projectLocation || 'Not specified'] },
        { cells: ['Projection Period', `${output.fyLabels[0]} to ${output.fyLabels[output.fyLabels.length - 1]}`] },
        { cells: ['Currency Scale', scaleLabel] },
        { cells: ['Total Project Cost', money(output.totalProjectCost)] },
        { cells: ['Proposed Term Loan', money(output.financeByType.TERM_LOAN || 0)] },
      ],
      99
    ),
    new Paragraph({ spacing: { before: 400, after: 60 }, children: [new TextRun({ text: 'PREPARED BY', bold: true, color: ACCENT, size: 16, font: 'Calibri' })] }),
    new Paragraph({ children: [new TextRun({ text: settings.firmName || settings.consultantName || '[Firm / Consultant Name]', bold: true, size: 22, color: NAVY, font: 'Calibri' })] }),
    new Paragraph({
      spacing: { after: 200 },
      children: [
        new TextRun({
          text: [settings.consultantName, settings.registrationDetails, settings.address, settings.phone, settings.email]
            .filter(Boolean)
            .join('  |  '),
          size: 17,
          color: MUTED,
          font: 'Calibri',
        }),
      ],
    }),
    new Paragraph({ children: [new PageBreak()] }),
    // Chapter Outline / Index
    makeHeading('', 'Contents'),
    ...activeChapters.map(
      (c, i) =>
        new Paragraph({
          spacing: { before: 40, after: 40 },
          children: [new TextRun({ text: `${i + 1}. ${c.title}`, size: 19, color: NAVY, font: 'Calibri' })],
        })
    ),
    new Paragraph({ children: [new PageBreak()] }),
  ];

  // Chapters & linked tables
  activeChapters.forEach((ch, idx) => {
    const num = `${idx + 1}.`;
    children.push(makeHeading(num, ch.title));
    children.push(...makeBody(ch.content));

    if (ch.customTable && ch.customTable.headers.length > 0) {
      children.push(
        makeTable(
          ch.customTable.headers,
          ch.customTable.rows.map((r) => ({ cells: r })),
          99
        )
      );
    }

    if (ch.sectionKey === 'promoter_background' && project.business.promoters.length > 0) {
      children.push(
        makeTable(
          ['Name & Designation', 'Qualifications', 'Experience', 'Contribution', 'Share %'],
          project.business.promoters
            .filter((p) => p.includeInReport !== false)
            .map((p) => ({
              cells: [
                `${p.name} (${p.designation})`,
                [p.educationalQualification, p.professionalQualification].filter(Boolean).join(', ') || '—',
                p.relevantBusinessExperience || p.workExperience || '—',
                money(p.capitalContribution || 0),
                formatPercent(p.ownershipPercentage || 0, 1),
              ],
            })),
          3
        )
      );
    }

    if (ch.sectionKey === 'project_cost') {
      const rows = project.projectCosts.map((c) => ({
        cells: [c.category.replace(/_/g, ' '), c.description || c.subCategory, money(c.amount)],
      }));
      rows.push({ cells: ['Total Project Cost', '', money(output.totalProjectCost)], ...({ style: 'total' } as const) });
      children.push(makeTable(['Category', 'Particulars', `Amount (${scaleLabel})`], rows, 2));
    }

    if (ch.sectionKey === 'means_of_finance') {
      const rows = project.financeSources.map((f) => ({
        cells: [f.sourceType.replace(/_/g, ' '), `${f.description || '—'} (${f.status})`, money(f.amount)],
      }));
      rows.push({ cells: ['Total Assured Means of Finance', 'Excludes anticipated subsidy', money(output.totalAssuredMeansOfFinance)], ...({ style: 'total' } as const) });
      children.push(makeTable(['Source', 'Details', `Amount (${scaleLabel})`], rows, 2));
    }

    if (ch.sectionKey === 'machinery_equipment' && output.depreciationSchedule.length > 0) {
      const dep = output.depreciationSchedule;
      children.push(makeSubHeading(`Fixed Assets & Depreciation Schedule (${scaleLabel})`));
      children.push(
        makeTable(
          ['Particulars', ...projYearCols],
          [
            { cells: ['Opening Gross Block', ...dep.map((d) => money(d.openingGrossBlock))] },
            { cells: ['Additions during Year', ...dep.map((d) => money(d.additions))] },
            { cells: ['Disposals', ...dep.map((d) => money(d.disposals))] },
            { cells: ['Closing Gross Block', ...dep.map((d) => money(d.closingGrossBlock))], style: 'subtotal' },
            { cells: ['Depreciation for Year', ...dep.map((d) => money(d.totalDepreciation))] },
            { cells: ['Closing Accumulated Dep.', ...dep.map((d) => money(d.closingAccumulatedDep))] },
            { cells: ['Closing Net Fixed Assets', ...dep.map((d) => money(d.closingNetBlock))], style: 'total' },
          ],
          1
        )
      );
    }

    if (ch.sectionKey === 'financial_performance') {
      if (output.historicalPL.length > 0) {
        const hCols = output.historicalPL.map((h) => `${h.fyLabel} (${h.status === 'PROVISIONAL' ? 'Provisional' : 'Actual'})`);
        children.push(makeSubHeading(`Historical Profit & Loss Account (${scaleLabel})`));
        children.push(
          makeTable(
            ['Particulars', ...hCols],
            [
              { cells: ['Total Revenue', ...output.historicalPL.map((h) => money(h.data.totalRevenue))] },
              { cells: ['Direct Costs / COGS', ...output.historicalPL.map((h) => money(h.data.totalDirectCost))] },
              { cells: ['Gross Profit', ...output.historicalPL.map((h) => money(h.data.grossProfit))], style: 'subtotal' },
              { cells: ['Operating Expenses', ...output.historicalPL.map((h) => money(h.data.totalOperatingExpenses))] },
              { cells: ['EBITDA', ...output.historicalPL.map((h) => money(h.data.ebitda))], style: 'subtotal' },
              { cells: ['Depreciation', ...output.historicalPL.map((h) => money(h.data.depreciation))] },
              { cells: ['Interest', ...output.historicalPL.map((h) => money(h.data.interest))] },
              { cells: ['Profit Before Tax', ...output.historicalPL.map((h) => money(h.data.pbt))] },
              { cells: ['Income Tax', ...output.historicalPL.map((h) => money(h.data.incomeTax))] },
              { cells: ['Profit After Tax (PAT)', ...output.historicalPL.map((h) => money(h.data.pat))], style: 'total' },
            ],
            1
          )
        );
      }
      if (output.historicalBS.length > 0) {
        const hCols = output.historicalBS.map((h) => `${h.fyLabel} (${h.status === 'PROVISIONAL' ? 'Provisional' : 'Actual'})`);
        children.push(makeSubHeading(`Historical Balance Sheet (${scaleLabel})`));
        children.push(
          makeTable(
            ['Particulars', ...hCols],
            [
              { cells: ['Total Equity', ...output.historicalBS.map((h) => money(h.data.totalEquity))] },
              { cells: ['Non-Current Liabilities', ...output.historicalBS.map((h) => money(h.data.totalEquityAndLiabilities - h.data.totalEquity - h.data.totalCurrentLiabilities))] },
              { cells: ['Current Liabilities', ...output.historicalBS.map((h) => money(h.data.totalCurrentLiabilities))] },
              { cells: ['Total Equity & Liabilities', ...output.historicalBS.map((h) => money(h.data.totalEquityAndLiabilities))], style: 'total' },
              { cells: ['Non-Current Assets', ...output.historicalBS.map((h) => money(h.data.totalAssets - h.data.totalCurrentAssets))] },
              { cells: ['Current Assets', ...output.historicalBS.map((h) => money(h.data.totalCurrentAssets))] },
              { cells: ['Total Assets', ...output.historicalBS.map((h) => money(h.data.totalAssets))], style: 'total' },
              { cells: ['Balance Check (A − E&L)', ...output.historicalBS.map((h) => money(h.data.difference))], style: 'subtotal' },
            ],
            1
          )
        );
      }
    }

    if (ch.sectionKey === 'financial_projections') {
      const pl = output.projectedPL;
      children.push(makeSubHeading(`Projected Profit & Loss Account (${scaleLabel})`));
      children.push(
        makeTable(
          ['Particulars', ...projYearCols],
          [
            { cells: ['Revenue from Operations', ...pl.map((y) => money(y.revenueFromOperations))] },
            { cells: ['Other Income', ...pl.map((y) => money(y.otherIncome))] },
            { cells: ['Total Income', ...pl.map((y) => money(y.totalIncome))], style: 'subtotal' },
            { cells: ['Direct Costs / Purchases', ...pl.map((y) => money(y.directCosts))] },
            { cells: ['Gross Profit', ...pl.map((y) => money(y.grossProfit))], style: 'subtotal' },
            { cells: ['Employee Expenses', ...pl.map((y) => money(y.employeeExpenses))] },
            { cells: ['Other Operating Expenses', ...pl.map((y) => money(y.otherOperatingExpenses))] },
            { cells: ['EBITDA', ...pl.map((y) => money(y.ebitda))], style: 'subtotal' },
            { cells: ['Depreciation', ...pl.map((y) => money(y.depreciation))] },
            { cells: ['Pre-operative Amortisation', ...pl.map((y) => money(y.preliminaryAmortisation))] },
            { cells: ['EBIT', ...pl.map((y) => money(y.ebit))] },
            { cells: ['Finance Costs (TL + WC)', ...pl.map((y) => money(y.totalFinanceCosts))] },
            { cells: ['Profit Before Tax', ...pl.map((y) => money(y.pbt))] },
            { cells: ['Income Tax', ...pl.map((y) => money(y.incomeTax))] },
            { cells: ['Profit After Tax (PAT)', ...pl.map((y) => money(y.pat))], style: 'total' },
          ],
          1
        )
      );

      const bs = output.projectedBS;
      children.push(makeSubHeading(`Projected Balance Sheet (${scaleLabel})`));
      children.push(
        makeTable(
          ['Equity & Liabilities', ...projYearCols],
          [
            { cells: ['Share / Proprietor Capital', ...bs.map((y) => money(y.shareCapital + y.additionalCapitalCumulative))] },
            { cells: ['Reserves & Surplus', ...bs.map((y) => money(y.reservesAndSurplus))] },
            { cells: ['Total Equity', ...bs.map((y) => money(y.totalEquity))], style: 'subtotal' },
            { cells: ['Term Loans', ...bs.map((y) => money(y.termLoansClosing))] },
            { cells: ['Unsecured Loans & Subsidy', ...bs.map((y) => money(y.unsecuredLoans + y.subsidyReserve))] },
            { cells: ['Other Non-Current Liab.', ...bs.map((y) => money(y.otherNonCurrentLiabilities))] },
            { cells: ['Working Capital Borrowings', ...bs.map((y) => money(y.workingCapitalBorrowings))] },
            { cells: ['Trade Creditors', ...bs.map((y) => money(y.tradeCreditors))] },
            { cells: ['Other Current Liabilities', ...bs.map((y) => money(y.otherCurrentLiabilities))] },
            { cells: ['Total Equity & Liabilities', ...bs.map((y) => money(y.totalEquityAndLiabilities))], style: 'total' },
          ],
          1
        )
      );
      children.push(
        makeTable(
          ['Assets', ...projYearCols],
          [
            { cells: ['Gross Fixed Assets', ...bs.map((y) => money(y.grossFixedAssets))] },
            { cells: ['Less: Accum. Depreciation', ...bs.map((y) => money(y.accumulatedDepreciation))] },
            { cells: ['Net Fixed Assets', ...bs.map((y) => money(y.netFixedAssets))], style: 'subtotal' },
            { cells: ['Investments', ...bs.map((y) => money(y.investments))] },
            { cells: ['Unamortised Pre-op Expenses', ...bs.map((y) => money(y.preliminaryExpensesClosing))] },
            { cells: ['Inventory', ...bs.map((y) => money(y.inventory))] },
            { cells: ['Trade Receivables', ...bs.map((y) => money(y.tradeReceivables))] },
            { cells: ['Cash & Bank Balances', ...bs.map((y) => money(y.cashAndBank))] },
            { cells: ['Loans, Adv. & Other CA', ...bs.map((y) => money(y.loansAndAdvances + y.otherCurrentAssets))] },
            { cells: ['Total Assets', ...bs.map((y) => money(y.totalAssets))], style: 'total' },
            { cells: ['Balance Check (A − E&L)', ...bs.map((y) => money(y.difference))], style: 'subtotal' },
          ],
          1
        )
      );
    }

    if (ch.sectionKey === 'loan_repayment' && output.loanSchedulesByYear.length > 0) {
      children.push(
        makeTable(
          ['Facility', 'FY (Projected)', 'Opening', 'Interest', 'Principal', 'Total Service', 'Closing'],
          output.loanSchedulesByYear.map((r) => ({
            cells: [
              r.loanName,
              r.fyLabel,
              money(r.openingBalance),
              money(r.interest),
              money(r.principal),
              money(r.totalDebtService),
              money(r.closingBalance),
            ],
          })),
          2
        )
      );
    }

    if (ch.sectionKey === 'dscr_analysis') {
      children.push(
        makeTable(
          ['Particulars', ...projYearCols],
          [
            { cells: ['Profit After Tax', ...output.dscrSchedule.map((d) => money(d.pat))] },
            { cells: ['Add: Depreciation', ...output.dscrSchedule.map((d) => money(d.depreciation))] },
            { cells: ['Add: Term Loan Interest', ...output.dscrSchedule.map((d) => money(d.interestOnTermLoans))] },
            { cells: ['Cash Accrual Available (A)', ...output.dscrSchedule.map((d) => money(d.cashAccrualAvailable))], style: 'subtotal' },
            { cells: ['Total Debt Service (B)', ...output.dscrSchedule.map((d) => money(d.totalDebtService))], style: 'subtotal' },
            { cells: ['Annual DSCR (A ÷ B)', ...output.dscrSchedule.map((d) => formatDSCR(d.dscr))], style: 'total' },
          ],
          1
        )
      );
      children.push(...makeBody(`Average DSCR (${output.dscrRepaymentYearsCount} repayment year(s)): ${formatDSCR(output.averageDSCR)}. ${output.dscrFormulaNote}`));
    }
  });

  // Disclaimer & Signature block
  children.push(makeSubHeading('Disclaimer & Basis of Preparation'));
  children.push(...makeBody(settings.disclaimerText || ''));
  children.push(
    new Paragraph({
      spacing: { before: 400, after: 120 },
      children: [new TextRun({ text: `For ${settings.firmName || settings.consultantName || 'Preparing Professional'}`, size: 19, color: NAVY, font: 'Calibri' })],
    }),
    new Paragraph({
      spacing: { before: 300 },
      children: [new TextRun({ text: 'Signature: __________________________', bold: true, size: 19, color: NAVY, font: 'Calibri' })],
    })
  );

  const doc = new Document({
    sections: [
      {
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({
                    text: `${project.business.name} — ${project.title} (${scaleLabel})`,
                    size: 15,
                    color: MUTED,
                    font: 'Calibri',
                  }),
                ],
              }),
            ],
          }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({ text: `${settings.footerText || 'Project Report'}  |  Page `, size: 15, color: MUTED, font: 'Calibri' }),
                  new TextRun({ children: [PageNumber.CURRENT], size: 15, color: MUTED, font: 'Calibri' }),
                  new TextRun({ text: ' of ', size: 15, color: MUTED, font: 'Calibri' }),
                  new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 15, color: MUTED, font: 'Calibri' }),
                ],
              }),
            ],
          }),
        },
        children,
      },
    ],
  });

  return Packer.toBuffer(doc);
}
