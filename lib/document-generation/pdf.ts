import PDFDocument from 'pdfkit';
import fs from 'node:fs';
import path from 'node:path';
import type { AppSettings, ProjectReportData, ProjectionOutput } from '../types';
import { formatDSCR, formatINR, formatPercent, getScaleLabel } from '../formatting/indian';
import { resolveReportTheme } from '../formatting/themes';
import { CONSTITUTION_LABELS, PROPOSAL_NATURE_LABELS, SECTOR_TEMPLATES } from '../templates/sectors';
import { safeUploadPath } from '../db/sqlite';

const MUTED = '#526071';
const LINE = '#CBD5E1';
const ALT_BG = '#F4F6F8';
const ERR_COLOR = '#B91C1C';

function resolveFontPaths(): { regular: string; bold: string; serif: string; serifBold: string } {
  const localDir = path.resolve(process.cwd(), 'public', 'assets', 'fonts');
  const reg = path.join(localDir, 'DejaVuSans.ttf');
  const bold = path.join(localDir, 'DejaVuSans-Bold.ttf');
  const serif = path.join(localDir, 'DejaVuSerif.ttf');
  const serifBold = path.join(localDir, 'DejaVuSerif-Bold.ttf');
  return {
    regular: fs.existsSync(reg) ? reg : 'Helvetica',
    bold: fs.existsSync(bold) ? bold : 'Helvetica-Bold',
    serif: fs.existsSync(serif) ? serif : 'Times-Roman',
    serifBold: fs.existsSync(serifBold) ? serifBold : 'Times-Bold',
  };
}

export function generateProjectPDF(
  project: ProjectReportData,
  output: ProjectionOutput,
  settings: AppSettings,
  themeId?: string
): Promise<Buffer> {
  const theme = resolveReportTheme(themeId);
  const NAVY = theme.headerBg;
  const ACCENT = theme.accent;
  const SUB_BG = theme.subBg;
  const TOTAL_BG = theme.totalBg;
  return new Promise((resolve, reject) => {
    try {
      const fonts = resolveFontPaths();
      const scale = settings.defaultCurrencyScale || 'LAKHS';
      const scaleLabel = getScaleLabel(scale);
      const useRupeeSymbol = fonts.regular !== 'Helvetica';
      const money = (v: number) =>
        formatINR(v, {
          scale,
          symbol: useRupeeSymbol ? '₹' : 'Rs. ',
          showParensForNegative: true,
        });

      const doc = new PDFDocument({
        size: 'A4',
        margins: { top: 58, bottom: 56, left: 46, right: 46 },
        bufferPages: true,
        info: {
          Title: project.title,
          Author: settings.consultantName || settings.firmName || 'ArthaReport',
          Subject: `${project.business.name} — Bank Loan Project Report`,
        },
      });

      const chunks: Buffer[] = [];
      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      doc.registerFont('Body', fonts.regular);
      doc.registerFont('BodyBold', fonts.bold);
      doc.registerFont('Serif', fonts.serif);
      doc.registerFont('SerifBold', fonts.serifBold);

      const pageW = doc.page.width;
      const pageH = doc.page.height;
      const contentW = pageW - doc.page.margins.left - doc.page.margins.right;
      const leftX = doc.page.margins.left;
      const bottomLimit = pageH - doc.page.margins.bottom - 10;

      const tocEntries: Array<{ title: string; page: number }> = [];

      const recordTOC = (title: string) => {
        const range = doc.bufferedPageRange();
        tocEntries.push({ title, page: range.count });
      };

      const ensureSpace = (needed: number) => {
        if (doc.y + needed > bottomLimit) {
          doc.addPage();
        }
      };

      const drawSectionHeading = (numLabel: string, title: string, addToToc = true) => {
        ensureSpace(48);
        if (addToToc) recordTOC(`${numLabel} ${title}`);
        doc.moveDown(0.6);
        doc
          .font('SerifBold')
          .fontSize(13)
          .fillColor(ACCENT)
          .text(`${numLabel} ${title}`, leftX, doc.y, { width: contentW });
        doc
          .moveTo(leftX, doc.y + 3)
          .lineTo(leftX + contentW, doc.y + 3)
          .lineWidth(0.9)
          .strokeColor(ACCENT)
          .stroke();
        doc.y += 10;
        doc.font('Body').fontSize(8.5).fillColor(NAVY);
      };

      const drawParagraph = (text: string) => {
        if (!text || !text.trim()) return;
        const paras = text.split(/\n+/);
        for (const p of paras) {
          if (!p.trim()) continue;
          ensureSpace(22);
          doc
            .font('Body')
            .fontSize(8.5)
            .fillColor(NAVY)
            .text(p.trim(), leftX, doc.y, { width: contentW, lineGap: 2.5, align: 'justify' });
          doc.moveDown(0.4);
        }
      };

      const drawTable = (
        headers: string[],
        rows: Array<{ cells: string[]; style?: 'normal' | 'subtotal' | 'total' | 'error' }>,
        colWidths: number[],
        rightAlignFrom = 1
      ) => {
        const rowPadY = 4;
        const rowPadX = 4;
        const fontSize = headers.length > 6 ? 6.9 : 7.5;

        const hasMultiLineHeader = headers.some((h) => h.includes('\n'));
        const renderHeaderRow = () => {
          const y = doc.y;
          const h = hasMultiLineHeader ? 26 : 19;
          doc.rect(leftX, y, contentW, h).fill(NAVY);
          let cx = leftX;
          headers.forEach((hdr, i) => {
            doc
              .font('BodyBold')
              .fontSize(fontSize)
              .fillColor('#FFFFFF')
              .text(hdr, cx + rowPadX, y + 4, {
                width: colWidths[i] - rowPadX * 2,
                align: i >= rightAlignFrom ? 'right' : 'left',
                lineBreak: hasMultiLineHeader,
                lineGap: 1,
              });
            cx += colWidths[i];
          });
          doc.y = y + h;
        };

        ensureSpace(40);
        renderHeaderRow();

        rows.forEach((row, rIdx) => {
          // Compute max cell height
          let maxH = 15;
          row.cells.forEach((cell, i) => {
            const h = doc
              .font(row.style && row.style !== 'normal' ? 'BodyBold' : 'Body')
              .fontSize(fontSize)
              .heightOfString(cell, { width: colWidths[i] - rowPadX * 2 });
            if (h + rowPadY * 2 > maxH) maxH = h + rowPadY * 2;
          });

          if (doc.y + maxH > bottomLimit) {
            doc.addPage();
            renderHeaderRow();
          }

          const y = doc.y;
          if (row.style === 'total') {
            doc.rect(leftX, y, contentW, maxH).fill(TOTAL_BG);
          } else if (row.style === 'subtotal') {
            doc.rect(leftX, y, contentW, maxH).fill(SUB_BG);
          } else if (rIdx % 2 === 1) {
            doc.rect(leftX, y, contentW, maxH).fill(ALT_BG);
          }

          let cx = leftX;
          row.cells.forEach((cell, i) => {
            doc
              .font(row.style && row.style !== 'normal' ? 'BodyBold' : 'Body')
              .fontSize(fontSize)
              .fillColor(row.style === 'error' ? ERR_COLOR : NAVY)
              .text(cell, cx + rowPadX, y + rowPadY, {
                width: colWidths[i] - rowPadX * 2,
                align: i >= rightAlignFrom ? 'right' : 'left',
              });
            cx += colWidths[i];
          });

          doc
            .moveTo(leftX, y + maxH)
            .lineTo(leftX + contentW, y + maxH)
            .lineWidth(row.style === 'total' ? 0.9 : 0.35)
            .strokeColor(row.style === 'total' ? NAVY : LINE)
            .stroke();
          doc.y = y + maxH;
        });

        doc.moveDown(0.6);
      };

      // ==================== COVER PAGE ====================
      doc.rect(leftX, 42, contentW, 4).fill(ACCENT);

      // Optional logo
      if (settings.logoFilename) {
        const logoPath = safeUploadPath(settings.logoFilename);
        if (logoPath && fs.existsSync(logoPath)) {
          try {
            doc.image(logoPath, leftX, 64, { fit: [120, 56] });
          } catch {
            // Skip unreadable image silently
          }
        }
      }

      doc
        .font('BodyBold')
        .fontSize(9)
        .fillColor(ACCENT)
        .text((settings.coverSubtitle || 'BANK LOAN PROJECT REPORT').toUpperCase(), leftX, 155, {
          width: contentW,
          characterSpacing: 1.4,
        });

      doc
        .font('SerifBold')
        .fontSize(26)
        .fillColor(NAVY)
        .text(project.title, leftX, 182, { width: contentW, lineGap: 4 });

      doc.moveDown(0.8);
      doc
        .font('Serif')
        .fontSize(15)
        .fillColor(MUTED)
        .text(project.business.name || 'Enterprise Name', { width: contentW });

      doc
        .moveTo(leftX, doc.y + 18)
        .lineTo(leftX + contentW, doc.y + 18)
        .lineWidth(0.75)
        .strokeColor(LINE)
        .stroke();

      const metaY = doc.y + 36;
      const metaRows: Array<[string, string]> = [
        ['Constitution', CONSTITUTION_LABELS[project.constitution] || project.constitution],
        ['Sector Category', SECTOR_TEMPLATES[project.businessCategory]?.label || project.businessCategory],
        [
          'Nature of Proposal',
          project.proposalNatures.map((n) => PROPOSAL_NATURE_LABELS[n] || n).join(', '),
        ],
        ['Project Location', project.projectLocation || 'Not specified'],
        [
          'Projection Period',
          `${output.fyLabels[0]} to ${output.fyLabels[output.fyLabels.length - 1]} (${project.projectionYears} Financial Years)`,
        ],
        ['Currency Scale', scaleLabel],
        ['Total Project Cost', money(output.totalProjectCost)],
        ['Proposed Term Loan', money(output.financeByType.TERM_LOAN || 0)],
        ['Report Status', project.status.replace('_', ' ')],
      ];

      let curY = metaY;
      metaRows.forEach(([k, v]) => {
        doc.font('BodyBold').fontSize(8.5).fillColor(MUTED).text(k, leftX, curY, { width: 155 });
        doc.font('Body').fontSize(8.8).fillColor(NAVY).text(v, leftX + 160, curY, { width: contentW - 160 });
        curY += 20;
      });

      // Consultant details footer block on Cover Page
      const footY = pageH - 170;
      doc.rect(leftX, footY, contentW, 100).fill('#F8FAFC');
      doc.rect(leftX, footY, contentW, 100).lineWidth(0.5).strokeColor(LINE).stroke();
      doc.font('BodyBold').fontSize(7.5).fillColor(ACCENT).text('PREPARED BY', leftX + 14, footY + 12);
      doc
        .font('BodyBold')
        .fontSize(11)
        .fillColor(NAVY)
        .text(settings.firmName || settings.consultantName || '[Enter Firm / Consultant Name in Settings]', leftX + 14, footY + 26);
      const consultLines = [
        settings.consultantName && settings.firmName ? settings.consultantName : '',
        settings.registrationDetails,
        settings.address,
        [settings.phone, settings.email].filter(Boolean).join('  |  '),
      ].filter(Boolean);
      doc
        .font('Body')
        .fontSize(8)
        .fillColor(MUTED)
        .text(consultLines.join('\n') || 'Complete firm profile in Settings to print consultant contact details.', leftX + 14, footY + 44, {
          width: contentW - 28,
          lineGap: 2,
        });

      doc
        .font('Body')
        .fontSize(7)
        .fillColor(MUTED)
        .text(
          'Notice: Projections are compiled from user-supplied assumptions. This report is not audited, certified, or bank-approved.',
          leftX,
          pageH - 58,
          { width: contentW, align: 'center' }
        );

      // ==================== TABLE OF CONTENTS PLACEHOLDER PAGE ====================
      doc.addPage();
      const tocPageIndex = doc.bufferedPageRange().count - 1;
      doc.font('SerifBold').fontSize(15).fillColor(ACCENT).text('Table of Contents', leftX, 68);
      doc.moveTo(leftX, doc.y + 4).lineTo(leftX + contentW, doc.y + 4).lineWidth(0.9).strokeColor(ACCENT).stroke();

      // Start body on page 3
      doc.addPage();

      // ==================== CHAPTERS & LINKED SCHEDULES ====================
      const activeChapters = [...project.narratives]
        .filter((c) => c.included)
        .sort((a, b) => a.sortOrder - b.sortOrder);

      let secNum = 0;
      const yearCols = output.fyLabels.map((l) => `${l}\n(Projected)`);
      const makeYearWidths = (labelW: number, count: number): number[] => {
        const rem = contentW - labelW;
        const per = count > 0 ? rem / count : rem;
        return [labelW, ...Array(count).fill(per)];
      };

      for (const ch of activeChapters) {
        secNum++;
        drawSectionHeading(`${secNum}.`, ch.title);
        drawParagraph(ch.content);

        if (ch.customTable && ch.customTable.headers.length > 0) {
          const w = contentW / ch.customTable.headers.length;
          drawTable(
            ch.customTable.headers,
            ch.customTable.rows.map((r) => ({ cells: r })),
            Array(ch.customTable.headers.length).fill(w),
            99
          );
        }

        // Attach dynamic linked financial tables to matching sections
        if (ch.sectionKey === 'introduction') {
          drawTable(
            ['Particulars', 'Details'],
            [
              { cells: ['Enterprise Name', project.business.name] },
              { cells: ['Trade Name', project.business.tradeName || '—'] },
              { cells: ['Constitution', CONSTITUTION_LABELS[project.constitution] || project.constitution] },
              { cells: ['Category / Activity', `${SECTOR_TEMPLATES[project.businessCategory]?.label} — ${project.business.natureOfActivity || ''}`] },
              { cells: ['Registered Address', project.business.registeredAddress || '—'] },
              { cells: ['Premises Address', project.business.premisesAddress || '—'] },
              { cells: ['District / State / PIN', [project.business.district, project.business.state, project.business.pinCode].filter(Boolean).join(', ') || '—'] },
              { cells: ['Contact', [project.business.phone, project.business.email].filter(Boolean).join(' / ') || '—'] },
              { cells: ['PAN / GSTIN / Udyam', [project.business.pan, project.business.gstin, project.business.udyamNumber].filter(Boolean).join(' / ') || '—'] },
            ],
            [165, contentW - 165],
            99
          );
        }

        if (ch.sectionKey === 'promoter_background' && project.business.promoters.length > 0) {
          const includedPromoters = project.business.promoters.filter((p) => p.includeInReport !== false);
          if (includedPromoters.length > 0) {
            drawTable(
              ['Name & Designation', 'Qualifications', 'Experience', 'Contribution', 'Share %'],
              includedPromoters.map((p) => ({
                cells: [
                  `${p.name}\n${p.designation}`,
                  [p.educationalQualification, p.professionalQualification].filter(Boolean).join(', ') || '—',
                  p.relevantBusinessExperience || p.workExperience || '—',
                  money(p.capitalContribution || 0),
                  formatPercent(p.ownershipPercentage || 0, 1),
                ],
              })),
              [125, 100, 125, 95, contentW - 445],
              3
            );
          }
        }

        if (ch.sectionKey === 'implementation_schedule') {
          const ms = project.technical.implementationMilestones.filter((m) => m.milestone.trim());
          if (ms.length > 0) {
            drawTable(
              ['Milestone', 'Target Date', 'Status', 'Remarks'],
              ms.map((m) => ({
                cells: [m.milestone, m.targetDate || 'TBD', m.status.replace('_', ' '), m.remarks || '—'],
              })),
              [185, 90, 80, contentW - 355],
              99
            );
          }
        }

        if (ch.sectionKey === 'project_cost') {
          const costRows = project.projectCosts.map((c) => ({
            cells: [c.category.replace(/_/g, ' '), c.description || c.subCategory, money(c.amount)],
          }));
          costRows.push({ cells: ['Total Project Cost', '', money(output.totalProjectCost)], ...({ style: 'total' } as const) });
          drawTable(['Category', 'Particulars', `Amount (${scaleLabel})`], costRows, [145, 225, contentW - 370], 2);
        }

        if (ch.sectionKey === 'means_of_finance') {
          const finRows = project.financeSources.map((f) => ({
            cells: [
              f.sourceType.replace(/_/g, ' '),
              `${f.description || '—'}${f.sourceType === 'SUBSIDY' ? ` (${f.status})` : ''}`,
              money(f.amount),
            ],
          }));
          finRows.push({ cells: ['Total Assured Means of Finance', 'Excludes anticipated subsidy', money(output.totalAssuredMeansOfFinance)], ...({ style: 'total' } as const) });
          if (Math.abs(output.projectCostFinanceDifference) > 1) {
            finRows.push({
              cells: ['Difference (Cost − Assured Finance)', 'Requires balancing', money(output.projectCostFinanceDifference)],
              ...({ style: 'error' } as const),
            });
          }
          drawTable(['Source', 'Details', `Amount (${scaleLabel})`], finRows, [160, 210, contentW - 370], 2);
        }

        if (ch.sectionKey === 'financial_performance' && (output.historicalPL.length > 0 || output.historicalBS.length > 0)) {
          if (output.historicalPL.length > 0) {
            const hLabels = output.historicalPL.map((h) => `${h.fyLabel}\n(${h.status === 'PROVISIONAL' ? 'Provisional' : 'Actual'})`);
            doc.font('BodyBold').fontSize(9).fillColor(NAVY).text(`Historical Profit & Loss Account (${scaleLabel})`, leftX, doc.y);
            doc.moveDown(0.25);
            drawTable(
              ['Particulars', ...hLabels],
              [
                { cells: ['Total Revenue', ...output.historicalPL.map((h) => money(h.data.totalRevenue))] },
                { cells: ['Direct Costs / COGS', ...output.historicalPL.map((h) => money(h.data.totalDirectCost))] },
                { cells: ['Gross Profit', ...output.historicalPL.map((h) => money(h.data.grossProfit))], style: 'subtotal' },
                { cells: ['Operating Expenses', ...output.historicalPL.map((h) => money(h.data.totalOperatingExpenses))] },
                { cells: ['EBITDA', ...output.historicalPL.map((h) => money(h.data.ebitda))], style: 'subtotal' },
                { cells: ['Depreciation', ...output.historicalPL.map((h) => money(h.data.depreciation))] },
                { cells: ['Interest', ...output.historicalPL.map((h) => money(h.data.interest))] },
                { cells: ['Profit Before Tax (PBT)', ...output.historicalPL.map((h) => money(h.data.pbt))] },
                { cells: ['Income Tax', ...output.historicalPL.map((h) => money(h.data.incomeTax))] },
                { cells: ['Profit After Tax (PAT)', ...output.historicalPL.map((h) => money(h.data.pat))], style: 'total' },
              ],
              makeYearWidths(190, hLabels.length),
              1
            );
          }
          if (output.historicalBS.length > 0) {
            const hLabels = output.historicalBS.map((h) => `${h.fyLabel}\n(${h.status === 'PROVISIONAL' ? 'Provisional' : 'Actual'})`);
            ensureSpace(100);
            doc.font('BodyBold').fontSize(9).fillColor(NAVY).text(`Historical Balance Sheet (${scaleLabel})`, leftX, doc.y);
            doc.moveDown(0.25);
            drawTable(
              ['Particulars', ...hLabels],
              [
                { cells: ['Total Equity', ...output.historicalBS.map((h) => money(h.data.totalEquity))] },
                { cells: ['Non-Current Liabilities', ...output.historicalBS.map((h) => money(h.data.totalEquityAndLiabilities - h.data.totalEquity - h.data.totalCurrentLiabilities))] },
                { cells: ['Current Liabilities', ...output.historicalBS.map((h) => money(h.data.totalCurrentLiabilities))] },
                { cells: ['Total Equity & Liabilities', ...output.historicalBS.map((h) => money(h.data.totalEquityAndLiabilities))], style: 'total' },
                { cells: ['Non-Current Assets', ...output.historicalBS.map((h) => money(h.data.totalAssets - h.data.totalCurrentAssets))] },
                { cells: ['Current Assets', ...output.historicalBS.map((h) => money(h.data.totalCurrentAssets))] },
                { cells: ['Total Assets', ...output.historicalBS.map((h) => money(h.data.totalAssets))], style: 'total' },
                {
                  cells: ['Balance Check (A − E&L)', ...output.historicalBS.map((h) => money(h.data.difference))],
                  style: output.historicalBS.some((h) => Math.abs(h.data.difference) > 1) ? 'error' : 'subtotal',
                },
              ],
              makeYearWidths(190, hLabels.length),
              1
            );
          }
        }

        if (ch.sectionKey === 'financial_projections') {
          doc.font('BodyBold').fontSize(9).fillColor(NAVY).text(`Projected Profit & Loss Account (${scaleLabel})`, leftX, doc.y);
          doc.moveDown(0.3);
          const pl = output.projectedPL;
          drawTable(
            ['Particulars', ...yearCols],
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
              { cells: ['Pre-op Amortisation', ...pl.map((y) => money(y.preliminaryAmortisation))] },
              { cells: ['EBIT', ...pl.map((y) => money(y.ebit))] },
              { cells: ['Finance Costs (TL + WC)', ...pl.map((y) => money(y.totalFinanceCosts))] },
              { cells: ['Profit Before Tax (PBT)', ...pl.map((y) => money(y.pbt))] },
              { cells: ['Income Tax (Estimated)', ...pl.map((y) => money(y.incomeTax))] },
              { cells: ['Profit After Tax (PAT)', ...pl.map((y) => money(y.pat))], style: 'total' },
            ],
            makeYearWidths(155, yearCols.length),
            1
          );

          ensureSpace(120);
          doc.font('BodyBold').fontSize(9).fillColor(NAVY).text(`Projected Balance Sheet (${scaleLabel})`, leftX, doc.y);
          doc.moveDown(0.3);
          const bs = output.projectedBS;
          drawTable(
            ['Equity & Liabilities', ...yearCols],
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
            makeYearWidths(155, yearCols.length),
            1
          );
          drawTable(
            ['Assets', ...yearCols],
            [
              { cells: ['Gross Fixed Assets', ...bs.map((y) => money(y.grossFixedAssets))] },
              { cells: ['Less: Accum. Depreciation', ...bs.map((y) => money(y.accumulatedDepreciation))] },
              { cells: ['Net Fixed Assets', ...bs.map((y) => money(y.netFixedAssets))], style: 'subtotal' },
              { cells: ['Investments', ...bs.map((y) => money(y.investments))] },
              { cells: ['Unamortised Pre-op Exp.', ...bs.map((y) => money(y.preliminaryExpensesClosing))] },
              { cells: ['Inventory', ...bs.map((y) => money(y.inventory))] },
              { cells: ['Trade Receivables', ...bs.map((y) => money(y.tradeReceivables))] },
              { cells: ['Cash & Bank Balances', ...bs.map((y) => money(y.cashAndBank))] },
              { cells: ['Loans, Adv. & Other CA', ...bs.map((y) => money(y.loansAndAdvances + y.otherCurrentAssets))] },
              { cells: ['Total Assets', ...bs.map((y) => money(y.totalAssets))], style: 'total' },
              {
                cells: ['Balance Check (A − E&L)', ...bs.map((y) => money(y.difference))],
                style: bs.some((y) => !y.isBalanced) ? 'error' : 'subtotal',
              },
            ],
            makeYearWidths(155, yearCols.length),
            1
          );
        }

        if (ch.sectionKey === 'machinery_equipment' && output.depreciationSchedule.length > 0) {
          const dep = output.depreciationSchedule;
          drawTable(
            ['Depreciation Summary', ...yearCols],
            [
              { cells: ['Opening Gross Block', ...dep.map((d) => money(d.openingGrossBlock))] },
              { cells: ['Additions', ...dep.map((d) => money(d.additions))] },
              { cells: ['Disposals', ...dep.map((d) => money(d.disposals))] },
              { cells: ['Closing Gross Block', ...dep.map((d) => money(d.closingGrossBlock))], style: 'subtotal' },
              { cells: ['Depreciation for Year', ...dep.map((d) => money(d.totalDepreciation))] },
              { cells: ['Closing Accum. Dep.', ...dep.map((d) => money(d.closingAccumulatedDep))] },
              { cells: ['Closing Net Block', ...dep.map((d) => money(d.closingNetBlock))], style: 'total' },
            ],
            makeYearWidths(155, yearCols.length),
            1
          );
        }

        if (ch.sectionKey === 'loan_repayment' && output.loanSchedulesByYear.length > 0) {
          const groupedByLoan = new Map<string, typeof output.loanSchedulesByYear>();
          for (const row of output.loanSchedulesByYear) {
            const arr = groupedByLoan.get(row.loanId) || [];
            arr.push(row);
            groupedByLoan.set(row.loanId, arr);
          }
          for (const [, rows] of groupedByLoan.entries()) {
            doc.font('BodyBold').fontSize(8.5).fillColor(NAVY).text(rows[0].loanName, leftX, doc.y);
            doc.moveDown(0.2);
            drawTable(
              ['FY', 'Opening Bal.', 'Disbursement', 'Interest', 'Principal', 'Total Service', 'Closing Bal.'],
              rows.map((r) => ({
                cells: [
                  r.fyLabel,
                  money(r.openingBalance),
                  money(r.disbursement),
                  money(r.interest),
                  money(r.principal),
                  money(r.totalDebtService),
                  money(r.closingBalance),
                ],
              })),
              [70, 74, 72, 70, 70, 74, contentW - 430],
              1
            );
          }
        }

        if (ch.sectionKey === 'dscr_analysis') {
          const dRows = output.dscrSchedule;
          drawTable(
            ['Particulars', ...yearCols],
            [
              { cells: ['Profit After Tax (PAT)', ...dRows.map((d) => money(d.pat))] },
              { cells: ['Add: Depreciation', ...dRows.map((d) => money(d.depreciation))] },
              { cells: ['Add: Term Loan Interest', ...dRows.map((d) => money(d.interestOnTermLoans))] },
              { cells: ['Cash Accrual Available (A)', ...dRows.map((d) => money(d.cashAccrualAvailable))], style: 'subtotal' },
              { cells: ['Principal Repayment', ...dRows.map((d) => money(d.principalRepayment))] },
              { cells: ['Interest on Term Loans', ...dRows.map((d) => money(d.interestOnTermLoans))] },
              { cells: ['Total Debt Service (B)', ...dRows.map((d) => money(d.totalDebtService))], style: 'subtotal' },
              { cells: ['Annual DSCR (A ÷ B)', ...dRows.map((d) => formatDSCR(d.dscr))], style: 'total' },
            ],
            makeYearWidths(155, yearCols.length),
            1
          );
          drawParagraph(
            `Average DSCR (${output.dscrRepaymentYearsCount} repayment year(s)): ${formatDSCR(output.averageDSCR)}. ${output.dscrFormulaNote}`
          );
        }
      }

      // Disclaimer & Signature Block
      ensureSpace(120);
      doc.moveDown(1);
      doc.rect(leftX, doc.y, contentW, 56).fill('#F8FAFC');
      doc.rect(leftX, doc.y, contentW, 56).lineWidth(0.5).strokeColor(LINE).stroke();
      const dTop = doc.y;
      doc.font('BodyBold').fontSize(8).fillColor(NAVY).text('Disclaimer & Basis of Preparation', leftX + 10, dTop + 8);
      doc
        .font('Body')
        .fontSize(7.2)
        .fillColor(MUTED)
        .text(settings.disclaimerText || '', leftX + 10, dTop + 20, { width: contentW - 20, lineGap: 1.5 });
      doc.y = dTop + 74;

      doc.font('Body').fontSize(8.5).fillColor(NAVY).text('For ' + (settings.firmName || settings.consultantName || 'Preparing Professional'), leftX, doc.y);
      doc.moveDown(2.2);
      doc.font('BodyBold').fontSize(8.5).fillColor(NAVY).text('Signature: __________________________', leftX, doc.y);
      if (settings.consultantName) {
        doc.font('Body').fontSize(8).fillColor(MUTED).text(settings.consultantName, leftX, doc.y + 4);
      }

      // Populate Table of Contents page
      const totalPages = doc.bufferedPageRange().count;
      doc.switchToPage(tocPageIndex);
      let tocY = 104;
      tocEntries.forEach((entry) => {
        if (tocY > pageH - 80) return;
        doc.font('Body').fontSize(8.8).fillColor(NAVY).text(entry.title, leftX, tocY, { width: contentW - 50, lineBreak: false });
        doc.font('BodyBold').fontSize(8.8).fillColor(MUTED).text(String(entry.page), leftX + contentW - 45, tocY, { width: 45, align: 'right', lineBreak: false });
        tocY += 16;
      });

      // Add running headers and footers on pages 2..N
      for (let i = 1; i < totalPages; i++) {
        doc.switchToPage(i);
        doc
          .font('Body')
          .fontSize(7)
          .fillColor(MUTED)
          .text(`${project.business.name}  —  ${project.title}`, leftX, 28, { width: contentW - 100, lineBreak: false });
        doc
          .font('Body')
          .fontSize(7)
          .fillColor(MUTED)
          .text(scaleLabel, leftX + contentW - 100, 28, { width: 100, align: 'right', lineBreak: false });
        doc.moveTo(leftX, 40).lineTo(leftX + contentW, 40).lineWidth(0.4).strokeColor(LINE).stroke();

        doc.moveTo(leftX, pageH - 42).lineTo(leftX + contentW, pageH - 42).lineWidth(0.4).strokeColor(LINE).stroke();
        doc
          .font('Body')
          .fontSize(7)
          .fillColor(MUTED)
          .text(settings.footerText || settings.firmName || 'Project Report', leftX, pageH - 35, { width: contentW - 90, lineBreak: false });
        doc
          .font('Body')
          .fontSize(7)
          .fillColor(MUTED)
          .text(`Page ${i + 1} of ${totalPages}`, leftX + contentW - 90, pageH - 35, { width: 90, align: 'right', lineBreak: false });
      }

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}
