import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type {
  CurrencyScale,
  HistoricalBS,
  HistoricalFinancialYear,
  HistoricalPL,
  HistoricalStatementStatus,
  ProjectReportData,
} from '../../../lib/types';
import { computeHistoricalBS, computeHistoricalPL } from '../../../lib/financial-model/engine';
import { formatFYLabel, formatINR } from '../../../lib/formatting/indian';
import { Field, InlineNotice, Panel, btnDanger, btnPrimary, btnSecondary, compactNumCls, inputCls, parseNum } from '../ui/Controls';

interface Props {
  project: ProjectReportData;
  scale: CurrencyScale;
  onChange: (next: ProjectReportData) => void;
}

function emptyPL(): HistoricalPL {
  return {
    sales: 0,
    serviceIncome: 0,
    otherOperatingIncome: 0,
    otherIncome: 0,
    openingStock: 0,
    purchases: 0,
    directMaterialConsumption: 0,
    directLabour: 0,
    manufacturingExpenses: 0,
    closingStock: 0,
    salaries: 0,
    rent: 0,
    electricity: 0,
    repairsMaintenance: 0,
    adminExpenses: 0,
    sellingExpenses: 0,
    transportation: 0,
    insurance: 0,
    otherOperatingExpenses: 0,
    interest: 0,
    depreciation: 0,
    otherNonOperatingExpenses: 0,
    incomeTax: 0,
    useDirectTotals: false,
    directTotalRevenue: 0,
    directTotalDirectCost: 0,
    directTotalOperatingExp: 0,
    source: 'MANUAL',
  };
}

function emptyBS(): HistoricalBS {
  return {
    capital: 0,
    reservesAndSurplus: 0,
    longTermBorrowings: 0,
    shortTermBorrowings: 0,
    tradePayables: 0,
    otherCurrentLiabilities: 0,
    otherLiabilities: 0,
    grossFixedAssets: 0,
    accumulatedDepreciation: 0,
    investments: 0,
    inventory: 0,
    tradeReceivables: 0,
    cashAndBank: 0,
    loansAndAdvances: 0,
    otherCurrentAssets: 0,
    otherAssets: 0,
    adjustmentAmount: 0,
    adjustmentNote: '',
    source: 'MANUAL',
  };
}

export function HistoricalFinancialsStep({ project, scale, onChange }: Props) {
  const [tab, setTab] = useState<'PL' | 'BS'>('PL');
  const [newYear, setNewYear] = useState(project.firstProjectionYear - 1);
  const [newStatus, setNewStatus] = useState<HistoricalStatementStatus>('ACTUAL');

  const years = [...project.historicalFinancials].sort((a, b) => a.financialYear - b.financialYear);

  const addYear = () => {
    if (years.some((y) => y.financialYear === newYear)) return;
    const item: HistoricalFinancialYear = {
      id: `hf_${Date.now()}`,
      financialYear: newYear,
      status: newStatus,
      pl: emptyPL(),
      bs: emptyBS(),
    };
    onChange({
      ...project,
      historicalFinancials: [...years, item].sort((a, b) => a.financialYear - b.financialYear),
      assumptions: { ...project.assumptions, useOpeningFromHistorical: true },
    });
    setNewYear((y) => y - 1);
  };

  const removeYear = (id: string) => {
    const next = years.filter((y) => y.id !== id);
    onChange({
      ...project,
      historicalFinancials: next,
      assumptions: { ...project.assumptions, useOpeningFromHistorical: next.length > 0 },
    });
  };

  const updatePL = (id: string, patch: Partial<HistoricalPL>) => {
    onChange({
      ...project,
      historicalFinancials: years.map((y) => (y.id === id ? { ...y, pl: { ...y.pl, ...patch, source: 'MANUAL' } } : y)),
    });
  };

  const updateBS = (id: string, patch: Partial<HistoricalBS>) => {
    onChange({
      ...project,
      historicalFinancials: years.map((y) => (y.id === id ? { ...y, bs: { ...y.bs, ...patch, source: 'MANUAL' } } : y)),
    });
  };

  const updateStatus = (id: string, status: HistoricalStatementStatus) => {
    onChange({
      ...project,
      historicalFinancials: years.map((y) => (y.id === id ? { ...y, status } : y)),
    });
  };

  const applyLatestRevenueAsBase = () => {
    if (years.length === 0) return;
    const latest = years[years.length - 1];
    const computed = computeHistoricalPL(latest.pl);
    onChange({
      ...project,
      assumptions: {
        ...project.assumptions,
        baseYearRevenue: computed.totalRevenue,
        revenueBaseSource: 'HISTORICAL',
      },
    });
  };

  const plFields: Array<{ key: keyof HistoricalPL; label: string; group: string }> = [
    { key: 'sales', label: 'Sales', group: 'Revenue' },
    { key: 'serviceIncome', label: 'Service Income', group: 'Revenue' },
    { key: 'otherOperatingIncome', label: 'Other Operating Income', group: 'Revenue' },
    { key: 'otherIncome', label: 'Other Income (Non-operating)', group: 'Revenue' },
    { key: 'openingStock', label: 'Opening Stock', group: 'Direct Costs' },
    { key: 'purchases', label: 'Purchases', group: 'Direct Costs' },
    { key: 'directMaterialConsumption', label: 'Direct Material Consumption', group: 'Direct Costs' },
    { key: 'directLabour', label: 'Direct Labour', group: 'Direct Costs' },
    { key: 'manufacturingExpenses', label: 'Manufacturing Expenses', group: 'Direct Costs' },
    { key: 'closingStock', label: 'Less: Closing Stock', group: 'Direct Costs' },
    { key: 'salaries', label: 'Salaries', group: 'Operating Expenses' },
    { key: 'rent', label: 'Rent', group: 'Operating Expenses' },
    { key: 'electricity', label: 'Electricity', group: 'Operating Expenses' },
    { key: 'repairsMaintenance', label: 'Repairs & Maintenance', group: 'Operating Expenses' },
    { key: 'adminExpenses', label: 'Administrative Expenses', group: 'Operating Expenses' },
    { key: 'sellingExpenses', label: 'Selling Expenses', group: 'Operating Expenses' },
    { key: 'transportation', label: 'Transportation', group: 'Operating Expenses' },
    { key: 'insurance', label: 'Insurance', group: 'Operating Expenses' },
    { key: 'otherOperatingExpenses', label: 'Other Operating Expenses', group: 'Operating Expenses' },
    { key: 'depreciation', label: 'Depreciation', group: 'Finance & Non-Op' },
    { key: 'interest', label: 'Interest', group: 'Finance & Non-Op' },
    { key: 'otherNonOperatingExpenses', label: 'Other Non-Operating Expenses', group: 'Finance & Non-Op' },
    { key: 'incomeTax', label: 'Income Tax', group: 'Tax' },
  ];

  const bsELFields: Array<{ key: keyof HistoricalBS; label: string }> = [
    { key: 'capital', label: 'Capital / Share Capital' },
    { key: 'reservesAndSurplus', label: 'Reserves & Surplus' },
    { key: 'longTermBorrowings', label: 'Long-Term Borrowings' },
    { key: 'shortTermBorrowings', label: 'Short-Term Borrowings / WC' },
    { key: 'tradePayables', label: 'Trade Payables / Creditors' },
    { key: 'otherCurrentLiabilities', label: 'Other Current Liabilities' },
    { key: 'otherLiabilities', label: 'Other Liabilities' },
  ];

  const bsAssetFields: Array<{ key: keyof HistoricalBS; label: string }> = [
    { key: 'grossFixedAssets', label: 'Gross Fixed Assets' },
    { key: 'accumulatedDepreciation', label: 'Less: Accumulated Depreciation' },
    { key: 'investments', label: 'Investments' },
    { key: 'inventory', label: 'Inventory' },
    { key: 'tradeReceivables', label: 'Trade Receivables / Debtors' },
    { key: 'cashAndBank', label: 'Cash & Bank Balances' },
    { key: 'loansAndAdvances', label: 'Loans & Advances' },
    { key: 'otherCurrentAssets', label: 'Other Current Assets' },
    { key: 'otherAssets', label: 'Other Assets' },
    { key: 'adjustmentAmount', label: 'Explanatory Adjustment (labelled)' },
  ];

  return (
    <div className="space-y-5">
      <Panel
        title="Historical Financial Statements (Actual & Provisional)"
        description="Enter values in Actual INR (₹). Clearly distinguish completed Actual years from Provisional current-year figures."
        actions={
          years.length > 0 && (
            <button type="button" onClick={applyLatestRevenueAsBase} className={btnSecondary}>
              Use Latest Revenue as Projection Base
            </button>
          )
        }
      >
        <div className="flex flex-wrap items-end gap-3 border-b border-[#E2E6EC] pb-4">
          <Field label="Add Financial Year">
            <select
              className={`${inputCls} w-36`}
              value={newYear}
              onChange={(e) => setNewYear(Number(e.target.value))}
            >
              {Array.from({ length: 10 }, (_, i) => project.firstProjectionYear - 1 - i).map((yr) => (
                <option key={yr} value={yr}>
                  {formatFYLabel(yr)}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Statement Status">
            <select
              className={`${inputCls} w-36`}
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value as HistoricalStatementStatus)}
            >
              <option value="ACTUAL">Actual</option>
              <option value="PROVISIONAL">Provisional</option>
            </select>
          </Field>
          <button type="button" onClick={addYear} className={btnPrimary}>
            <Plus className="h-3.5 w-3.5" /> Add FY Column
          </button>

          <div className="ml-auto flex items-center gap-1 rounded bg-[#F1F5F9] p-1">
            <button
              type="button"
              onClick={() => setTab('PL')}
              className={`rounded px-3 py-1.5 text-xs font-semibold ${
                tab === 'PL' ? 'bg-white text-[#111B2B]' : 'text-[#64748B] hover:text-[#111B2B]'
              }`}
            >
              Profit &amp; Loss
            </button>
            <button
              type="button"
              onClick={() => setTab('BS')}
              className={`rounded px-3 py-1.5 text-xs font-semibold ${
                tab === 'BS' ? 'bg-white text-[#111B2B]' : 'text-[#64748B] hover:text-[#111B2B]'
              }`}
            >
              Balance Sheet
            </button>
          </div>
        </div>

        {years.length === 0 ? (
          <p className="py-8 text-center text-xs text-[#64748B]">
            No historical years added yet. Add completed Actual financial years and the current Provisional year, if applicable.
          </p>
        ) : tab === 'PL' ? (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead className="border-b-2 border-[#111B2B]">
                <tr>
                  <th className="w-64 py-2 pr-3 font-semibold text-[#111B2B]">Particulars (Manual in Yellow)</th>
                  {years.map((y) => (
                    <th key={y.id} className="w-44 py-2 px-2 text-right font-semibold text-[#111B2B]">
                      <div className="flex flex-col items-end gap-1">
                        <span>{formatFYLabel(y.financialYear)}</span>
                        <div className="flex items-center gap-1">
                          <select
                            className="rounded border border-[#C9D1DC] bg-white px-1.5 py-0.5 text-[10px] font-medium"
                            value={y.status}
                            onChange={(e) => updateStatus(y.id, e.target.value as HistoricalStatementStatus)}
                          >
                            <option value="ACTUAL">Actual</option>
                            <option value="PROVISIONAL">Provisional</option>
                          </select>
                          <button
                            type="button"
                            aria-label={`Remove ${formatFYLabel(y.financialYear)}`}
                            onClick={() => removeYear(y.id)}
                            className="rounded p-0.5 text-[#B91C1C] hover:bg-[#FEF2F2]"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E6EC]">
                {plFields.map((f) => (
                  <tr key={f.key}>
                    <td className="py-1.5 pr-3 text-[#334155]">
                      {f.label}{' '}
                      <span className="text-[10px] text-[#94A3B8]">· {f.group}</span>
                    </td>
                    {years.map((y) => (
                      <td key={y.id} className="py-1 px-2">
                        <input
                          type="number"
                          className={compactNumCls}
                          value={Number(y.pl[f.key]) || 0}
                          onChange={(e) => updatePL(y.id, { [f.key]: parseNum(e.target.value) } as Partial<HistoricalPL>)}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
                {/* Calculated summary rows */}
                {[
                  { label: 'Total Revenue (Calculated)', fn: (p: HistoricalPL) => computeHistoricalPL(p).totalRevenue, bold: true },
                  { label: 'Total Direct Costs (Calculated)', fn: (p: HistoricalPL) => computeHistoricalPL(p).totalDirectCost, bold: false },
                  { label: 'Gross Profit (Calculated)', fn: (p: HistoricalPL) => computeHistoricalPL(p).grossProfit, bold: true },
                  { label: 'Operating Expenses (Calculated)', fn: (p: HistoricalPL) => computeHistoricalPL(p).totalOperatingExpenses, bold: false },
                  { label: 'EBITDA (Calculated)', fn: (p: HistoricalPL) => computeHistoricalPL(p).ebitda, bold: true },
                  { label: 'EBIT (Calculated)', fn: (p: HistoricalPL) => computeHistoricalPL(p).ebit, bold: false },
                  { label: 'Profit Before Tax (Calculated)', fn: (p: HistoricalPL) => computeHistoricalPL(p).pbt, bold: true },
                  { label: 'Profit After Tax (Calculated)', fn: (p: HistoricalPL) => computeHistoricalPL(p).pat, bold: true },
                ].map((row) => (
                  <tr key={row.label} className={row.bold ? 'bg-[#ECF3EF]' : 'bg-[#F8FAFC]'}>
                    <td className={`py-2 pr-3 ${row.bold ? 'font-semibold text-[#111B2B]' : 'text-[#475569]'}`}>{row.label}</td>
                    {years.map((y) => (
                      <td key={y.id} className={`py-2 px-2 text-right font-mono tabular-nums ${row.bold ? 'font-semibold text-[#111B2B]' : 'text-[#475569]'}`}>
                        {formatINR(row.fn(y.pl), { scale })}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {years.some((y) => !computeHistoricalBS(y.bs).isBalanced) && (
              <InlineNotice kind="error" title="Historical Balance Sheet mismatch detected">
                The system never silently alters retained earnings or any other balance. Review the entries below or record an explanatory adjustment with a note.
              </InlineNotice>
            )}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-xs">
                <thead className="border-b-2 border-[#111B2B]">
                  <tr>
                    <th className="w-64 py-2 pr-3 font-semibold text-[#111B2B]">Equity &amp; Liabilities (Manual)</th>
                    {years.map((y) => (
                      <th key={y.id} className="w-44 py-2 px-2 text-right font-semibold text-[#111B2B]">
                        {formatFYLabel(y.financialYear)} · {y.status}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E6EC]">
                  {bsELFields.map((f) => (
                    <tr key={f.key}>
                      <td className="py-1.5 pr-3 text-[#334155]">{f.label}</td>
                      {years.map((y) => (
                        <td key={y.id} className="py-1 px-2">
                          <input
                            type="number"
                            className={compactNumCls}
                            value={Number(y.bs[f.key]) || 0}
                            onChange={(e) => updateBS(y.id, { [f.key]: parseNum(e.target.value) } as Partial<HistoricalBS>)}
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                  <tr className="bg-[#ECF3EF] font-semibold">
                    <td className="py-2 pr-3 text-[#111B2B]">Total Equity &amp; Liabilities</td>
                    {years.map((y) => (
                      <td key={y.id} className="py-2 px-2 text-right font-mono tabular-nums">
                        {formatINR(computeHistoricalBS(y.bs).totalEquityAndLiabilities, { scale })}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="overflow-x-auto pt-2">
              <table className="w-full min-w-[680px] text-left text-xs">
                <thead className="border-b-2 border-[#111B2B]">
                  <tr>
                    <th className="w-64 py-2 pr-3 font-semibold text-[#111B2B]">Assets (Manual)</th>
                    {years.map((y) => (
                      <th key={y.id} className="w-44 py-2 px-2 text-right font-semibold text-[#111B2B]">
                        {formatFYLabel(y.financialYear)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E6EC]">
                  {bsAssetFields.map((f) => (
                    <tr key={f.key}>
                      <td className="py-1.5 pr-3 text-[#334155]">{f.label}</td>
                      {years.map((y) => (
                        <td key={y.id} className="py-1 px-2">
                          <input
                            type="number"
                            className={compactNumCls}
                            value={Number(y.bs[f.key]) || 0}
                            onChange={(e) => updateBS(y.id, { [f.key]: parseNum(e.target.value) } as Partial<HistoricalBS>)}
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                  <tr className="bg-[#ECF3EF] font-semibold">
                    <td className="py-2 pr-3 text-[#111B2B]">Total Assets</td>
                    {years.map((y) => (
                      <td key={y.id} className="py-2 px-2 text-right font-mono tabular-nums">
                        {formatINR(computeHistoricalBS(y.bs).totalAssets, { scale })}
                      </td>
                    ))}
                  </tr>
                  <tr className="font-semibold">
                    <td className="py-2 pr-3 text-[#111B2B]">Difference (Assets − E&amp;L)</td>
                    {years.map((y) => {
                      const bs = computeHistoricalBS(y.bs);
                      return (
                        <td
                          key={y.id}
                          className={`py-2 px-2 text-right font-mono tabular-nums ${
                            bs.isBalanced ? 'text-[#15803D]' : 'text-[#B91C1C]'
                          }`}
                        >
                          {formatINR(bs.difference, { scale })}
                        </td>
                      );
                    })}
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {years.map((y) => (
                <Field key={y.id} label={`Adjustment Note (${formatFYLabel(y.financialYear)})`}>
                  <input
                    className={inputCls}
                    placeholder="Reason if explanatory adjustment is entered"
                    value={y.bs.adjustmentNote}
                    onChange={(e) => updateBS(y.id, { adjustmentNote: e.target.value })}
                  />
                </Field>
              ))}
            </div>
          </div>
        )}
      </Panel>
    </div>
  );
}
