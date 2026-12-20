import React, { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { CurrencyScale, ProjectReportData, ProjectionOutput } from '../../../lib/types';
import { formatDSCR, formatINR, formatPercent, getScaleDivisor, getScaleLabel } from '../../../lib/formatting/indian';
import { Field, InlineNotice, Panel, compactNumCls, inputCls, parseNum } from '../ui/Controls';

interface Props {
  project: ProjectReportData;
  output: ProjectionOutput;
  scale: CurrencyScale;
  onChange: (next: ProjectReportData) => void;
}

type ProjTab = 'PL' | 'BS' | 'DEPRECIATION' | 'LOANS' | 'DSCR';

export function ProjectionsStep({ project, output, scale, onChange }: Props) {
  const [tab, setTab] = useState<ProjTab>('PL');
  const [expandedLoanId, setExpandedLoanId] = useState<string | null>(null);
  const scaleLabel = getScaleLabel(scale);
  const divisor = getScaleDivisor(scale);
  const money = (v: number) => formatINR(v, { scale, showParensForNegative: true });

  const isCompany = ['PRIVATE_LIMITED', 'PUBLIC_LIMITED', 'OPC'].includes(project.constitution);
  const equityLabel = isCompany ? 'Share Capital' : 'Capital Account';

  const plChartData = output.projectedPL.map((y) => ({
    name: y.fyLabel.replace('FY ', ''),
    Revenue: Number((y.revenueFromOperations / divisor).toFixed(2)),
    EBITDA: Number((y.ebitda / divisor).toFixed(2)),
    PAT: Number((y.pat / divisor).toFixed(2)),
  }));

  const dscrChartData = output.dscrSchedule.map((d) => ({
    name: d.fyLabel.replace('FY ', ''),
    CashAccrual: Number((d.cashAccrualAvailable / divisor).toFixed(2)),
    DebtService: Number((d.totalDebtService / divisor).toFixed(2)),
  }));

  const updateBSAdjustment = (yi: number, amount: number, note?: string) => {
    const nextAdj = [...project.assumptions.manualAdjustmentByYear];
    const nextNotes = [...project.assumptions.manualAdjustmentNotesByYear];
    while (nextAdj.length < output.years.length) nextAdj.push(0);
    while (nextNotes.length < output.years.length) nextNotes.push('');
    nextAdj[yi] = amount;
    if (note !== undefined) nextNotes[yi] = note;
    onChange({
      ...project,
      assumptions: {
        ...project.assumptions,
        manualAdjustmentByYear: nextAdj,
        manualAdjustmentNotesByYear: nextNotes,
      },
    });
  };

  const tabs: Array<{ id: ProjTab; label: string }> = [
    { id: 'PL', label: 'Projected P&L' },
    { id: 'BS', label: 'Projected Balance Sheet' },
    { id: 'DEPRECIATION', label: 'Depreciation Schedule' },
    { id: 'LOANS', label: 'Loan Repayment' },
    { id: 'DSCR', label: 'DSCR Analysis' },
  ];

  const groupedLoans = new Map<string, typeof output.loanSchedulesByYear>();
  for (const r of output.loanSchedulesByYear) {
    const list = groupedLoans.get(r.loanId) || [];
    list.push(r);
    groupedLoans.set(r.loanId, list);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#E2E6EC] bg-white p-1.5">
        <div className="flex flex-wrap items-center gap-1">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                tab === t.id ? 'bg-[#1B4332] text-white' : 'text-[#475569] hover:bg-[#F1F5F9]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <span className="px-2 text-xs text-[#64748B]">Display unit: {scaleLabel}</span>
      </div>

      {tab === 'PL' && (
        <div className="space-y-5">
          <Panel title={`Projected Profit & Loss Account (${scaleLabel})`}>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-xs">
                <thead className="border-b-2 border-[#111B2B] bg-[#F8FAFC]">
                  <tr>
                    <th className="w-64 py-2.5 pl-2 pr-3 font-semibold">Particulars</th>
                    {output.fyLabels.map((lbl) => (
                      <th key={lbl} className="py-2.5 px-2 text-right font-semibold">
                        <span>{lbl}</span>
                        <span className="block text-[9px] font-medium uppercase tracking-wide text-[#1B4332]">Projected</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E6EC]">
                  <tr>
                    <td className="py-2 pl-2 pr-3 font-medium">Revenue from Operations</td>
                    {output.projectedPL.map((y) => (
                      <td key={y.financialYear} className="py-2 px-2 text-right font-mono tabular-nums">
                        {money(y.revenueFromOperations)}
                        {y.isRevenueOverridden && <span className="block text-[9px] font-sans text-[#B45309]">Override</span>}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2 pl-2 pr-3">Other Income</td>
                    {output.projectedPL.map((y) => (
                      <td key={y.financialYear} className="py-2 px-2 text-right font-mono tabular-nums">{money(y.otherIncome)}</td>
                    ))}
                  </tr>
                  <tr className="bg-[#ECF3EF] font-semibold">
                    <td className="py-2 pl-2 pr-3">Total Income</td>
                    {output.projectedPL.map((y) => (
                      <td key={y.financialYear} className="py-2 px-2 text-right font-mono tabular-nums">{money(y.totalIncome)}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2 pl-2 pr-3">Direct Costs / Materials / Purchases</td>
                    {output.projectedPL.map((y) => (
                      <td key={y.financialYear} className="py-2 px-2 text-right font-mono tabular-nums">{money(y.directCosts)}</td>
                    ))}
                  </tr>
                  <tr className="bg-[#F8FAFC] font-semibold">
                    <td className="py-2 pl-2 pr-3">Gross Profit (Margin %)</td>
                    {output.projectedPL.map((y) => (
                      <td key={y.financialYear} className="py-2 px-2 text-right font-mono tabular-nums">
                        {money(y.grossProfit)}
                        <span className="block text-[10px] font-normal text-[#64748B]">{formatPercent(y.grossProfitMarginPct, 1)}</span>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2 pl-2 pr-3">Employee Expenses</td>
                    {output.projectedPL.map((y) => (
                      <td key={y.financialYear} className="py-2 px-2 text-right font-mono tabular-nums">{money(y.employeeExpenses)}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2 pl-2 pr-3">Other Operating Expenses</td>
                    {output.projectedPL.map((y) => (
                      <td key={y.financialYear} className="py-2 px-2 text-right font-mono tabular-nums">{money(y.otherOperatingExpenses)}</td>
                    ))}
                  </tr>
                  <tr className="bg-[#ECF3EF] font-semibold">
                    <td className="py-2 pl-2 pr-3">EBITDA (Margin %)</td>
                    {output.projectedPL.map((y) => (
                      <td key={y.financialYear} className="py-2 px-2 text-right font-mono tabular-nums">
                        {money(y.ebitda)}
                        <span className="block text-[10px] font-normal text-[#64748B]">{formatPercent(y.ebitdaMarginPct, 1)}</span>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2 pl-2 pr-3">Depreciation</td>
                    {output.projectedPL.map((y) => (
                      <td key={y.financialYear} className="py-2 px-2 text-right font-mono tabular-nums">{money(y.depreciation)}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2 pl-2 pr-3">Pre-operative Amortisation</td>
                    {output.projectedPL.map((y) => (
                      <td key={y.financialYear} className="py-2 px-2 text-right font-mono tabular-nums">{money(y.preliminaryAmortisation)}</td>
                    ))}
                  </tr>
                  <tr className="bg-[#F8FAFC] font-semibold">
                    <td className="py-2 pl-2 pr-3">EBIT</td>
                    {output.projectedPL.map((y) => (
                      <td key={y.financialYear} className="py-2 px-2 text-right font-mono tabular-nums">{money(y.ebit)}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2 pl-2 pr-3">Finance Costs — Term Loan</td>
                    {output.projectedPL.map((y) => (
                      <td key={y.financialYear} className="py-2 px-2 text-right font-mono tabular-nums">{money(y.termLoanInterest)}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2 pl-2 pr-3">Finance Costs — Working Capital</td>
                    {output.projectedPL.map((y) => (
                      <td key={y.financialYear} className="py-2 px-2 text-right font-mono tabular-nums">{money(y.workingCapitalInterest)}</td>
                    ))}
                  </tr>
                  <tr className="bg-[#F8FAFC] font-semibold">
                    <td className="py-2 pl-2 pr-3">Profit Before Tax (PBT)</td>
                    {output.projectedPL.map((y) => (
                      <td key={y.financialYear} className="py-2 px-2 text-right font-mono tabular-nums">{money(y.pbt)}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2 pl-2 pr-3">Estimated Income Tax</td>
                    {output.projectedPL.map((y) => (
                      <td key={y.financialYear} className="py-2 px-2 text-right font-mono tabular-nums">
                        {money(y.incomeTax)}
                        <span className="block text-[10px] text-[#64748B]">
                          {y.isTaxOverridden ? 'Manual Override' : `${y.taxRatePct}% est.`}
                        </span>
                      </td>
                    ))}
                  </tr>
                  <tr className="border-t-2 border-[#111B2B] bg-[#D9E5DE] font-bold">
                    <td className="py-2.5 pl-2 pr-3">Profit After Tax (PAT)</td>
                    {output.projectedPL.map((y) => (
                      <td key={y.financialYear} className={`py-2.5 px-2 text-right font-mono tabular-nums ${y.pat < 0 ? 'text-[#B91C1C]' : 'text-[#111B2B]'}`}>
                        {money(y.pat)}
                        <span className="block text-[10px] font-normal text-[#334155]">{formatPercent(y.netProfitMarginPct, 1)}</span>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </Panel>

          <Panel title={`Revenue, EBITDA & PAT Trend (${scaleLabel})`}>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={plChartData} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E6EC" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="Revenue" fill="#111B2B" radius={[2, 2, 0, 0]} />
                  <Bar dataKey="EBITDA" fill="#1B4332" radius={[2, 2, 0, 0]} />
                  <Bar dataKey="PAT" fill="#64748B" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Panel>
        </div>
      )}

      {tab === 'BS' && (
        <div className="space-y-4">
          {output.projectedBS.some((b) => !b.isBalanced) ? (
            <InlineNotice kind="error" title="Balance Sheet Reconciliation Error — Total Assets ≠ Total Equity & Liabilities">
              <ul className="mt-1 list-disc space-y-1 pl-4">
                {output.projectedBS
                  .filter((b) => !b.isBalanced)
                  .map((b) => (
                    <li key={b.financialYear}>
                      <strong>{b.fyLabel}</strong>: Difference{' '}
                      <span className="font-mono">{formatINR(b.difference, { scale: 'RUPEES' })}</span>.{' '}
                      {b.unbalancedCauses.join(' ')}
                    </li>
                  ))}
              </ul>
            </InlineNotice>
          ) : (
            <InlineNotice kind="ok" title="All Projected Balance Sheets Reconcile (Assets = Equity & Liabilities, Diff = ₹0)">
              Derived via exact double-entry roll-forward without silent balancing figures.
            </InlineNotice>
          )}

          <Panel title={`Projected Balance Sheet (${scaleLabel})`}>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-xs">
                <thead className="border-b-2 border-[#111B2B] bg-[#F8FAFC]">
                  <tr>
                    <th className="w-64 py-2.5 pl-2 pr-3 font-semibold">Equity &amp; Liabilities</th>
                    {output.fyLabels.map((lbl) => (
                      <th key={lbl} className="py-2.5 px-2 text-right font-semibold">
                        <span>{lbl}</span>
                        <span className="block text-[9px] font-medium uppercase tracking-wide text-[#1B4332]">Projected</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E6EC]">
                  <tr>
                    <td className="py-1.5 pl-2 pr-3">{equityLabel}</td>
                    {output.projectedBS.map((y) => (
                      <td key={y.financialYear} className="py-1.5 px-2 text-right font-mono tabular-nums">{money(y.shareCapital + y.additionalCapitalCumulative)}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-1.5 pl-2 pr-3">Reserves &amp; Surplus (Retained Earnings)</td>
                    {output.projectedBS.map((y) => (
                      <td key={y.financialYear} className="py-1.5 px-2 text-right font-mono tabular-nums">{money(y.reservesAndSurplus)}</td>
                    ))}
                  </tr>
                  <tr className="bg-[#ECF3EF] font-semibold">
                    <td className="py-2 pl-2 pr-3">Total Equity</td>
                    {output.projectedBS.map((y) => (
                      <td key={y.financialYear} className="py-2 px-2 text-right font-mono tabular-nums">{money(y.totalEquity)}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-1.5 pl-2 pr-3">Term Loans</td>
                    {output.projectedBS.map((y) => (
                      <td key={y.financialYear} className="py-1.5 px-2 text-right font-mono tabular-nums">{money(y.termLoansClosing)}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-1.5 pl-2 pr-3">Unsecured Loans</td>
                    {output.projectedBS.map((y) => (
                      <td key={y.financialYear} className="py-1.5 px-2 text-right font-mono tabular-nums">{money(y.unsecuredLoans)}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-1.5 pl-2 pr-3">Subsidy Reserve (Assured)</td>
                    {output.projectedBS.map((y) => (
                      <td key={y.financialYear} className="py-1.5 px-2 text-right font-mono tabular-nums">{money(y.subsidyReserve)}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-1.5 pl-2 pr-3">Other Non-Current Liabilities</td>
                    {output.projectedBS.map((y) => (
                      <td key={y.financialYear} className="py-1.5 px-2 text-right font-mono tabular-nums">{money(y.otherNonCurrentLiabilities)}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-1.5 pl-2 pr-3">Working Capital Borrowings</td>
                    {output.projectedBS.map((y) => (
                      <td key={y.financialYear} className="py-1.5 px-2 text-right font-mono tabular-nums">{money(y.workingCapitalBorrowings)}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-1.5 pl-2 pr-3">Trade Creditors</td>
                    {output.projectedBS.map((y) => (
                      <td key={y.financialYear} className="py-1.5 px-2 text-right font-mono tabular-nums">{money(y.tradeCreditors)}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-1.5 pl-2 pr-3">Other Current Liabilities</td>
                    {output.projectedBS.map((y) => (
                      <td key={y.financialYear} className="py-1.5 px-2 text-right font-mono tabular-nums">{money(y.otherCurrentLiabilities)}</td>
                    ))}
                  </tr>
                  <tr className="border-t-2 border-[#111B2B] bg-[#D9E5DE] font-bold">
                    <td className="py-2.5 pl-2 pr-3">Total Equity &amp; Liabilities</td>
                    {output.projectedBS.map((y) => (
                      <td key={y.financialYear} className="py-2.5 px-2 text-right font-mono tabular-nums">{money(y.totalEquityAndLiabilities)}</td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="mt-6 overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-xs">
                <thead className="border-b-2 border-[#111B2B] bg-[#F8FAFC]">
                  <tr>
                    <th className="w-64 py-2.5 pl-2 pr-3 font-semibold">Assets</th>
                    {output.fyLabels.map((lbl) => (
                      <th key={lbl} className="py-2.5 px-2 text-right font-semibold">
                        <span>{lbl}</span>
                        <span className="block text-[9px] font-medium uppercase tracking-wide text-[#1B4332]">Projected</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E6EC]">
                  <tr>
                    <td className="py-1.5 pl-2 pr-3">Gross Fixed Assets</td>
                    {output.projectedBS.map((y) => (
                      <td key={y.financialYear} className="py-1.5 px-2 text-right font-mono tabular-nums">{money(y.grossFixedAssets)}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-1.5 pl-2 pr-3">Less: Accumulated Depreciation</td>
                    {output.projectedBS.map((y) => (
                      <td key={y.financialYear} className="py-1.5 px-2 text-right font-mono tabular-nums">{money(y.accumulatedDepreciation)}</td>
                    ))}
                  </tr>
                  <tr className="bg-[#ECF3EF] font-semibold">
                    <td className="py-2 pl-2 pr-3">Net Fixed Assets</td>
                    {output.projectedBS.map((y) => (
                      <td key={y.financialYear} className="py-2 px-2 text-right font-mono tabular-nums">{money(y.netFixedAssets)}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-1.5 pl-2 pr-3">Investments</td>
                    {output.projectedBS.map((y) => (
                      <td key={y.financialYear} className="py-1.5 px-2 text-right font-mono tabular-nums">{money(y.investments)}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-1.5 pl-2 pr-3">Unamortised Pre-op Expenses</td>
                    {output.projectedBS.map((y) => (
                      <td key={y.financialYear} className="py-1.5 px-2 text-right font-mono tabular-nums">{money(y.preliminaryExpensesClosing)}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-1.5 pl-2 pr-3">Inventory</td>
                    {output.projectedBS.map((y) => (
                      <td key={y.financialYear} className="py-1.5 px-2 text-right font-mono tabular-nums">{money(y.inventory)}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-1.5 pl-2 pr-3">Trade Receivables</td>
                    {output.projectedBS.map((y) => (
                      <td key={y.financialYear} className="py-1.5 px-2 text-right font-mono tabular-nums">{money(y.tradeReceivables)}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-1.5 pl-2 pr-3">Cash &amp; Bank Balances</td>
                    {output.projectedBS.map((y) => (
                      <td key={y.financialYear} className={`py-1.5 px-2 text-right font-mono tabular-nums ${y.cashAndBank < 0 ? 'font-semibold text-[#B91C1C]' : ''}`}>
                        {money(y.cashAndBank)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-1.5 pl-2 pr-3">Loans &amp; Advances + Other CA</td>
                    {output.projectedBS.map((y) => (
                      <td key={y.financialYear} className="py-1.5 px-2 text-right font-mono tabular-nums">{money(y.loansAndAdvances + y.otherCurrentAssets)}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-1.5 pl-2 pr-3">Labelled Manual Adjustment (Exact ₹)</td>
                    {output.projectedBS.map((y, yi) => (
                      <td key={y.financialYear} className="py-1 px-1">
                        <input
                          type="number"
                          className={compactNumCls}
                          value={project.assumptions.manualAdjustmentByYear[yi] ?? 0}
                          onChange={(e) => updateBSAdjustment(yi, parseNum(e.target.value))}
                        />
                      </td>
                    ))}
                  </tr>
                  <tr className="border-t-2 border-[#111B2B] bg-[#D9E5DE] font-bold">
                    <td className="py-2.5 pl-2 pr-3">Total Assets</td>
                    {output.projectedBS.map((y) => (
                      <td key={y.financialYear} className="py-2.5 px-2 text-right font-mono tabular-nums">{money(y.totalAssets)}</td>
                    ))}
                  </tr>
                  <tr className="font-semibold">
                    <td className="py-2 pl-2 pr-3">Reconciliation Check (Assets − E&amp;L)</td>
                    {output.projectedBS.map((y) => (
                      <td
                        key={y.financialYear}
                        className={`py-2 px-2 text-right font-mono tabular-nums ${y.isBalanced ? 'text-[#15803D]' : 'text-[#B91C1C]'}`}
                      >
                        {money(y.difference)}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>

            {project.assumptions.manualAdjustmentByYear.some((v) => v !== 0) && (
              <div className="mt-4 grid grid-cols-1 gap-3 border-t border-[#E2E6EC] pt-4 md:grid-cols-2">
                {output.projectedBS.map((y, yi) =>
                  (project.assumptions.manualAdjustmentByYear[yi] ?? 0) !== 0 ? (
                    <Field key={y.financialYear} label={`Adjustment Audit Note (${y.fyLabel})`}>
                      <input
                        className={inputCls}
                        placeholder="Mandatory explanatory note for manual adjustment"
                        value={project.assumptions.manualAdjustmentNotesByYear[yi] ?? ''}
                        onChange={(e) =>
                          updateBSAdjustment(yi, project.assumptions.manualAdjustmentByYear[yi] ?? 0, e.target.value)
                        }
                      />
                    </Field>
                  ) : null
                )}
              </div>
            )}
          </Panel>
        </div>
      )}

      {tab === 'DEPRECIATION' && (
        <Panel
          title={`Depreciation Schedule (${scaleLabel})`}
          description="Accounting SLM/WDV depreciation flowing into Projected P&L and Fixed Asset Net Block. Distinct from Income Tax Act depreciation."
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-xs">
              <thead className="border-b-2 border-[#111B2B] bg-[#F8FAFC]">
                <tr>
                  <th className="w-60 py-2.5 pl-2 pr-3 font-semibold">Particulars</th>
                  {output.fyLabels.map((lbl) => (
                    <th key={lbl} className="py-2.5 px-2 text-right font-semibold">
                      <span>{lbl}</span>
                      <span className="block text-[9px] font-medium uppercase tracking-wide text-[#1B4332]">Projected</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E6EC]">
                <tr>
                  <td className="py-2 pl-2 pr-3">Opening Gross Block</td>
                  {output.depreciationSchedule.map((d) => <td key={d.financialYear} className="py-2 px-2 text-right font-mono tabular-nums">{money(d.openingGrossBlock)}</td>)}
                </tr>
                <tr>
                  <td className="py-2 pl-2 pr-3">Additions during Year</td>
                  {output.depreciationSchedule.map((d) => <td key={d.financialYear} className="py-2 px-2 text-right font-mono tabular-nums">{money(d.additions)}</td>)}
                </tr>
                <tr>
                  <td className="py-2 pl-2 pr-3">Disposals</td>
                  {output.depreciationSchedule.map((d) => <td key={d.financialYear} className="py-2 px-2 text-right font-mono tabular-nums">{money(d.disposals)}</td>)}
                </tr>
                <tr className="bg-[#ECF3EF] font-semibold">
                  <td className="py-2 pl-2 pr-3">Closing Gross Block</td>
                  {output.depreciationSchedule.map((d) => <td key={d.financialYear} className="py-2 px-2 text-right font-mono tabular-nums">{money(d.closingGrossBlock)}</td>)}
                </tr>
                <tr>
                  <td className="py-2 pl-2 pr-3">Depreciation for Year</td>
                  {output.depreciationSchedule.map((d) => <td key={d.financialYear} className="py-2 px-2 text-right font-mono tabular-nums">{money(d.totalDepreciation)}</td>)}
                </tr>
                <tr>
                  <td className="py-2 pl-2 pr-3">Closing Accumulated Depreciation</td>
                  {output.depreciationSchedule.map((d) => <td key={d.financialYear} className="py-2 px-2 text-right font-mono tabular-nums">{money(d.closingAccumulatedDep)}</td>)}
                </tr>
                <tr className="border-t-2 border-[#111B2B] bg-[#D9E5DE] font-bold">
                  <td className="py-2.5 pl-2 pr-3">Closing Net Fixed Assets</td>
                  {output.depreciationSchedule.map((d) => <td key={d.financialYear} className="py-2.5 px-2 text-right font-mono tabular-nums">{money(d.closingNetBlock)}</td>)}
                </tr>
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      {tab === 'LOANS' && (
        <Panel title={`Term Loan Repayment Schedule (${scaleLabel})`} description="Interest is calculated strictly from assumed disbursement date onward.">
          {groupedLoans.size === 0 ? (
            <p className="py-6 text-center text-xs text-[#64748B]">No term loans configured under Financial Assumptions → Loans &amp; Interest.</p>
          ) : (
            <div className="space-y-6">
              {Array.from(groupedLoans.entries()).map(([loanId, rows]) => (
                <div key={loanId} className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-semibold text-[#111B2B]">{rows[0].loanName}</h4>
                    <button
                      type="button"
                      onClick={() => setExpandedLoanId(expandedLoanId === loanId ? null : loanId)}
                      className="text-xs font-semibold text-[#1B4332] hover:underline"
                    >
                      {expandedLoanId === loanId ? 'Hide Monthly Breakup' : 'View Monthly Breakup'}
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[700px] text-left text-xs">
                      <thead className="border-b-2 border-[#111B2B] bg-[#F8FAFC]">
                        <tr>
                          <th className="py-2 pl-2 pr-2 font-semibold">FY</th>
                          <th className="py-2 px-2 text-right font-semibold">Opening</th>
                          <th className="py-2 px-2 text-right font-semibold">Disbursement</th>
                          <th className="py-2 px-2 text-right font-semibold">Interest</th>
                          <th className="py-2 px-2 text-right font-semibold">Principal</th>
                          <th className="py-2 px-2 text-right font-semibold">Total Service</th>
                          <th className="py-2 px-2 text-right font-semibold">Closing</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2E6EC]">
                        {rows.map((r) => (
                          <tr key={r.financialYear}>
                            <td className="py-2 pl-2 pr-2 font-medium">{r.fyLabel}</td>
                            <td className="py-2 px-2 text-right font-mono tabular-nums">{money(r.openingBalance)}</td>
                            <td className="py-2 px-2 text-right font-mono tabular-nums">{money(r.disbursement)}</td>
                            <td className="py-2 px-2 text-right font-mono tabular-nums">{money(r.interest)}</td>
                            <td className="py-2 px-2 text-right font-mono tabular-nums">{money(r.principal)}</td>
                            <td className="py-2 px-2 text-right font-mono font-semibold tabular-nums">{money(r.totalDebtService)}</td>
                            <td className="py-2 px-2 text-right font-mono tabular-nums">{money(r.closingBalance)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {expandedLoanId === loanId && (
                    <div className="max-h-72 overflow-auto rounded border border-[#E2E6EC]">
                      <table className="w-full min-w-[640px] text-left text-[11px]">
                        <thead className="sticky top-0 border-b border-[#E2E6EC] bg-[#F8FAFC]">
                          <tr>
                            <th className="py-1.5 pl-2">Month</th>
                            <th className="py-1.5 px-2 text-right">Opening</th>
                            <th className="py-1.5 px-2 text-right">Interest</th>
                            <th className="py-1.5 px-2 text-right">Principal</th>
                            <th className="py-1.5 px-2 text-right">Closing</th>
                            <th className="py-1.5 px-2 text-center">Phase</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F1F5F9]">
                          {(output.allLoanPeriodRows[loanId] || []).map((p) => (
                            <tr key={p.periodIndex}>
                              <td className="py-1 pl-2">{p.dateLabel}</td>
                              <td className="py-1 px-2 text-right font-mono tabular-nums">{formatINR(p.openingBalance, { scale: 'RUPEES' })}</td>
                              <td className="py-1 px-2 text-right font-mono tabular-nums">{formatINR(p.interest, { scale: 'RUPEES' })}</td>
                              <td className="py-1 px-2 text-right font-mono tabular-nums">{formatINR(p.principal, { scale: 'RUPEES' })}</td>
                              <td className="py-1 px-2 text-right font-mono tabular-nums">{formatINR(p.closingBalance, { scale: 'RUPEES' })}</td>
                              <td className="py-1 px-2 text-center text-[#64748B]">{p.isMoratorium ? 'Moratorium' : 'Repayment'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </Panel>
      )}

      {tab === 'DSCR' && (
        <div className="space-y-5">
          <Panel
            title={`Debt Service Coverage Ratio (DSCR) — ${scaleLabel}`}
            description={output.dscrFormulaNote}
          >
            <div className="mb-4 grid grid-cols-1 gap-4 border-b border-[#E2E6EC] pb-4 sm:grid-cols-3">
              <div>
                <p className="text-xs text-[#64748B]">Weighted Average DSCR</p>
                <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#1B4332]">
                  {formatDSCR(output.averageDSCR)}
                </p>
                <p className="text-[11px] text-[#64748B]">Sum(Cash Accrual) ÷ Sum(Debt Service)</p>
              </div>
              <div>
                <p className="text-xs text-[#64748B]">Simple Average DSCR</p>
                <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#111B2B]">
                  {formatDSCR(output.simpleAverageDSCR)}
                </p>
                <p className="text-[11px] text-[#64748B]">Mean across repayment years</p>
              </div>
              <div>
                <p className="text-xs text-[#64748B]">Repayment Years Included</p>
                <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#111B2B]">
                  {output.dscrRepaymentYearsCount} / {output.years.length}
                </p>
                <p className="text-[11px] text-[#64748B]">Excludes years with zero debt service</p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[740px] text-left text-xs">
                <thead className="border-b-2 border-[#111B2B] bg-[#F8FAFC]">
                  <tr>
                    <th className="w-64 py-2.5 pl-2 pr-3 font-semibold">Workings</th>
                    {output.fyLabels.map((lbl) => (
                      <th key={lbl} className="py-2.5 px-2 text-right font-semibold">
                        <span>{lbl}</span>
                        <span className="block text-[9px] font-medium uppercase tracking-wide text-[#1B4332]">Projected</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E6EC]">
                  <tr>
                    <td className="py-2 pl-2 pr-3">Profit After Tax (PAT)</td>
                    {output.dscrSchedule.map((d) => <td key={d.financialYear} className="py-2 px-2 text-right font-mono tabular-nums">{money(d.pat)}</td>)}
                  </tr>
                  <tr>
                    <td className="py-2 pl-2 pr-3">Add: Depreciation</td>
                    {output.dscrSchedule.map((d) => <td key={d.financialYear} className="py-2 px-2 text-right font-mono tabular-nums">{money(d.depreciation)}</td>)}
                  </tr>
                  <tr>
                    <td className="py-2 pl-2 pr-3">Add: Interest on Term Loans</td>
                    {output.dscrSchedule.map((d) => <td key={d.financialYear} className="py-2 px-2 text-right font-mono tabular-nums">{money(d.interestOnTermLoans)}</td>)}
                  </tr>
                  <tr className="bg-[#ECF3EF] font-semibold">
                    <td className="py-2 pl-2 pr-3">Cash Accrual Available (A)</td>
                    {output.dscrSchedule.map((d) => <td key={d.financialYear} className="py-2 px-2 text-right font-mono tabular-nums">{money(d.cashAccrualAvailable)}</td>)}
                  </tr>
                  <tr>
                    <td className="py-2 pl-2 pr-3">Principal Repayment</td>
                    {output.dscrSchedule.map((d) => <td key={d.financialYear} className="py-2 px-2 text-right font-mono tabular-nums">{money(d.principalRepayment)}</td>)}
                  </tr>
                  <tr>
                    <td className="py-2 pl-2 pr-3">Interest on Term Loans</td>
                    {output.dscrSchedule.map((d) => <td key={d.financialYear} className="py-2 px-2 text-right font-mono tabular-nums">{money(d.interestOnTermLoans)}</td>)}
                  </tr>
                  <tr className="bg-[#F8FAFC] font-semibold">
                    <td className="py-2 pl-2 pr-3">Total Debt Service (B)</td>
                    {output.dscrSchedule.map((d) => <td key={d.financialYear} className="py-2 px-2 text-right font-mono tabular-nums">{money(d.totalDebtService)}</td>)}
                  </tr>
                  <tr className="border-t-2 border-[#111B2B] bg-[#D9E5DE] font-bold">
                    <td className="py-2.5 pl-2 pr-3">Annual DSCR (A ÷ B)</td>
                    {output.dscrSchedule.map((d) => (
                      <td key={d.financialYear} className={`py-2.5 px-2 text-right font-mono tabular-nums ${d.dscr !== null && d.dscr < 0 ? 'text-[#B91C1C]' : ''}`}>
                        {formatDSCR(d.dscr)}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </Panel>

          <Panel title={`Cash Accrual vs Debt Service (${scaleLabel})`}>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dscrChartData} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E6EC" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="CashAccrual" name="Cash Accrual Available" fill="#1B4332" radius={[2, 2, 0, 0]} />
                  <Bar dataKey="DebtService" name="Total Debt Service" fill="#B45309" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Panel>
        </div>
      )}
    </div>
  );
}
