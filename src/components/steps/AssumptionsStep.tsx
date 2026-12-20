import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type {
  AssetInput,
  CurrencyScale,
  DepreciationMethod,
  ExpenseLineAssumption,
  ExpenseMethod,
  LoanInput,
  ProjectReportData,
  ProjectionOutput,
  RepaymentFrequency,
  RepaymentMethod,
} from '../../../lib/types';
import { INDIAN_FY_MONTHS, formatFYLabel, formatINR } from '../../../lib/formatting/indian';
import { Field, InlineNotice, Panel, btnDanger, btnPrimary, btnSecondary, compactNumCls, inputCls, numInputCls, parseNum } from '../ui/Controls';

interface Props {
  project: ProjectReportData;
  output: ProjectionOutput;
  scale: CurrencyScale;
  onChange: (next: ProjectReportData) => void;
}

type AssumpTab = 'REVENUE' | 'EXPENSES' | 'DEPRECIATION' | 'LOANS' | 'WORKING_CAPITAL' | 'TAX_OTHER';

export function AssumptionsStep({ project, output, scale, onChange }: Props) {
  const [tab, setTab] = useState<AssumpTab>('REVENUE');
  const a = project.assumptions;
  const n = project.projectionYears;
  const years = output.years;
  const fyLabels = output.fyLabels;

  const setA = (patch: Partial<typeof a>) => onChange({ ...project, assumptions: { ...a, ...patch } });

  const updateArr = <T,>(arr: T[], idx: number, val: T, fallback: T): T[] => {
    const next = [...arr];
    while (next.length < n) next.push(fallback);
    next[idx] = val;
    return next;
  };

  // Expense helpers
  const addExpense = (group: ExpenseLineAssumption['group']) => {
    const next: ExpenseLineAssumption = {
      id: `exp_${Date.now()}`,
      key: `custom_${Date.now()}`,
      label: 'New Expense Head',
      group,
      method: 'PERCENT_OF_REVENUE',
      baseValue: 0,
      growthRatePct: 0,
      byYear: Array(n).fill(0),
      isManualOverrideByYear: Array(n).fill(false),
    };
    setA({ expenses: [...a.expenses, next] });
  };

  const updateExpense = (idx: number, patch: Partial<ExpenseLineAssumption>) => {
    const next = [...a.expenses];
    next[idx] = { ...next[idx], ...patch };
    setA({ expenses: next });
  };

  // Asset helpers
  const addAsset = () => {
    const asset: AssetInput = {
      id: `ast_${Date.now()}`,
      category: 'PLANT_MACHINERY',
      description: '',
      acquisitionYear: project.firstProjectionYear,
      cost: 0,
      openingAccumulatedDepreciation: 0,
      depreciationMethod: 'WDV',
      depreciationRatePct: 15,
      usefulLifeYears: 10,
      salvageValue: 0,
      halfYearRuleOnAddition: false,
      isExistingAsset: false,
    };
    setA({ assets: [...a.assets, asset] });
  };

  const syncAssetsFromProjectCost = () => {
    const fixed = project.projectCosts.filter(
      (c) => c.category === 'LAND_BUILDING' || c.category === 'PLANT_MACHINERY' || c.category === 'OTHER_FIXED_ASSETS'
    );
    if (fixed.length === 0) return;
    const mapped: AssetInput[] = fixed.map((c, idx) => {
      const cat: AssetInput['category'] =
        c.category === 'LAND_BUILDING'
          ? c.subCategory.toLowerCase().includes('land')
            ? 'LAND'
            : 'BUILDING'
          : c.category === 'PLANT_MACHINERY'
            ? 'PLANT_MACHINERY'
            : 'FURNITURE_FIXTURES';
      return {
        id: `ast_pc_${idx}_${Date.now()}`,
        category: cat,
        description: c.description || c.subCategory || c.category.replace(/_/g, ' '),
        acquisitionYear: project.firstProjectionYear,
        cost: c.amount,
        openingAccumulatedDepreciation: 0,
        depreciationMethod: cat === 'BUILDING' ? 'SLM' : 'WDV',
        depreciationRatePct: cat === 'PLANT_MACHINERY' ? 15 : cat === 'BUILDING' ? 10 : 10,
        usefulLifeYears: cat === 'BUILDING' ? 25 : 10,
        salvageValue: 0,
        halfYearRuleOnAddition: false,
        isExistingAsset: false,
      };
    });
    setA({ assets: mapped });
  };

  const updateAsset = (idx: number, patch: Partial<AssetInput>) => {
    const next = [...a.assets];
    next[idx] = { ...next[idx], ...patch };
    setA({ assets: next });
  };

  // Loan helpers
  const addLoan = () => {
    const proposedTL = output.financeByType.TERM_LOAN || 0;
    const loan: LoanInput = {
      id: `ln_${Date.now()}`,
      name: `Term Loan ${a.loans.length + 1}`,
      amount: a.loans.length === 0 ? proposedTL : 0,
      interestRatePct: 0,
      disbursementYear: project.firstProjectionYear,
      disbursementMonth: 1,
      moratoriumMonths: 0,
      repaymentTenureMonths: 60,
      repaymentFrequency: 'MONTHLY',
      repaymentMethod: 'EQUAL_PRINCIPAL',
      customPrincipalByYear: {},
      treatInterestInMoratoriumAsExpense: true,
    };
    setA({ loans: [...a.loans, loan] });
  };

  const updateLoan = (idx: number, patch: Partial<LoanInput>) => {
    const next = [...a.loans];
    next[idx] = { ...next[idx], ...patch };
    setA({ loans: next });
  };

  const tabs: Array<{ id: AssumpTab; label: string }> = [
    { id: 'REVENUE', label: 'Revenue' },
    { id: 'EXPENSES', label: 'Direct & Operating Expenses' },
    { id: 'DEPRECIATION', label: 'Depreciation' },
    { id: 'LOANS', label: 'Loans & Interest' },
    { id: 'WORKING_CAPITAL', label: 'Working Capital' },
    { id: 'TAX_OTHER', label: 'Tax & Capital' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-1 rounded-md border border-[#E2E6EC] bg-white p-1.5">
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

      {tab === 'REVENUE' && (
        <Panel
          title="Revenue Projection Assumptions"
          description="Confirm all material revenue assumptions explicitly. Manual year overrides are clearly flagged and audited."
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Field label="Revenue Projection Method">
              <select
                className={inputCls}
                value={a.revenueMethod}
                onChange={(e) => setA({ revenueMethod: e.target.value as typeof a.revenueMethod })}
              >
                <option value="GROWTH_RATE">Method A: Growth-Rate Method</option>
                <option value="OPERATIONAL_CAPACITY">Method B: Operational Capacity Method</option>
              </select>
            </Field>
            <Field
              label="Base-Year Turnover (Actual ₹)"
              hint={
                a.revenueBaseSource === 'HISTORICAL'
                  ? 'Prepopulated from latest historical statement.'
                  : 'Used by Year 1 in Growth-Rate method.'
              }
            >
              <input
                type="number"
                min={0}
                className={numInputCls}
                value={a.baseYearRevenue}
                onChange={(e) => setA({ baseYearRevenue: parseNum(e.target.value), revenueBaseSource: 'MANUAL' })}
              />
            </Field>
          </div>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-xs">
              <thead className="border-b-2 border-[#111B2B]">
                <tr>
                  <th className="w-56 py-2 pr-2 font-semibold">Particulars</th>
                  {fyLabels.map((lbl) => (
                    <th key={lbl} className="py-2 px-2 text-right font-semibold">
                      {lbl}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E6EC]">
                <tr>
                  <td className="py-2 pr-2 text-[#334155]">Annual Growth Rate (%)</td>
                  {years.map((y, yi) => (
                    <td key={y} className="py-1.5 px-2">
                      <input
                        type="number"
                        step="0.5"
                        className={compactNumCls}
                        value={a.revenueGrowthByYear[yi] ?? 0}
                        onChange={(e) => setA({ revenueGrowthByYear: updateArr(a.revenueGrowthByYear, yi, parseNum(e.target.value), 0) })}
                      />
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2 pr-2 text-[#334155]">
                    Manual Revenue Override (Actual ₹)
                    <span className="block text-[10px] text-[#64748B]">Leave blank to use formula</span>
                  </td>
                  {years.map((y, yi) => (
                    <td key={y} className="py-1.5 px-2">
                      <input
                        type="number"
                        placeholder="Auto"
                        className={compactNumCls}
                        value={a.revenueOverrides[yi] ?? ''}
                        onChange={(e) => {
                          const v = e.target.value.trim();
                          setA({
                            revenueOverrides: updateArr(a.revenueOverrides, yi, v === '' ? null : parseNum(v), null),
                          });
                        }}
                      />
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2 pr-2 text-[#334155]">Other Income (Actual ₹)</td>
                  {years.map((y, yi) => (
                    <td key={y} className="py-1.5 px-2">
                      <input
                        type="number"
                        min={0}
                        className={compactNumCls}
                        value={a.otherIncomeByYear[yi] ?? 0}
                        onChange={(e) => setA({ otherIncomeByYear: updateArr(a.otherIncomeByYear, yi, parseNum(e.target.value), 0) })}
                      />
                    </td>
                  ))}
                </tr>
                <tr className="bg-[#ECF3EF] font-semibold">
                  <td className="py-2.5 pr-2">Calculated Revenue ({scale === 'RUPEES' ? '₹' : scale})</td>
                  {output.projectedPL.map((pl) => (
                    <td key={pl.financialYear} className="py-2.5 px-2 text-right font-mono tabular-nums">
                      {formatINR(pl.revenueFromOperations, { scale })}
                      {pl.isRevenueOverridden && (
                        <span className="block text-[9px] font-sans font-semibold text-[#B45309]">OVERRIDE</span>
                      )}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      {tab === 'EXPENSES' && (
        <Panel
          title="Direct Costs & Operating Expense Assumptions"
          description="Set each head as % of revenue, fixed INR amount, growth-rate based, or per-unit cost. Check the box only if overriding calculated INR values manually."
          actions={
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => addExpense('DIRECT')} className={btnSecondary}>
                <Plus className="h-3.5 w-3.5" /> Direct Cost
              </button>
              <button type="button" onClick={() => addExpense('EMPLOYEE')} className={btnSecondary}>
                <Plus className="h-3.5 w-3.5" /> Employee
              </button>
              <button type="button" onClick={() => addExpense('OPERATING')} className={btnSecondary}>
                <Plus className="h-3.5 w-3.5" /> Operating
              </button>
            </div>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] text-left text-xs">
              <thead className="border-b-2 border-[#111B2B]">
                <tr>
                  <th className="w-48 py-2 pr-2 font-semibold">Expense Head</th>
                  <th className="w-24 py-2 pr-2 font-semibold">Group</th>
                  <th className="w-36 py-2 pr-2 font-semibold">Method</th>
                  <th className="w-24 py-2 pr-2 text-right font-semibold">Base / %</th>
                  <th className="w-20 py-2 pr-2 text-right font-semibold">Gr. %</th>
                  {fyLabels.map((lbl) => (
                    <th key={lbl} className="w-24 py-2 px-1 text-right font-semibold">
                      {lbl.replace('FY ', '')}
                    </th>
                  ))}
                  <th className="w-10" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E6EC]">
                {a.expenses.map((exp, idx) => (
                  <tr key={exp.id}>
                    <td className="py-1.5 pr-2">
                      <input
                        className="w-full rounded border border-[#D4DCE6] px-2 py-1 text-xs"
                        value={exp.label}
                        onChange={(e) => updateExpense(idx, { label: e.target.value })}
                      />
                    </td>
                    <td className="py-1.5 pr-2">
                      <select
                        className="w-full rounded border border-[#D4DCE6] px-1 py-1 text-[11px]"
                        value={exp.group}
                        onChange={(e) => updateExpense(idx, { group: e.target.value as ExpenseLineAssumption['group'] })}
                      >
                        <option value="DIRECT">Direct</option>
                        <option value="EMPLOYEE">Employee</option>
                        <option value="OPERATING">Operating</option>
                      </select>
                    </td>
                    <td className="py-1.5 pr-2">
                      <select
                        className="w-full rounded border border-[#D4DCE6] px-1 py-1 text-[11px]"
                        value={exp.method}
                        onChange={(e) => updateExpense(idx, { method: e.target.value as ExpenseMethod })}
                      >
                        <option value="PERCENT_OF_REVENUE">% of Revenue</option>
                        <option value="FIXED_AMOUNT">Fixed INR</option>
                        <option value="GROWTH_RATE">Growth Rate</option>
                        <option value="PER_UNIT">Per Unit</option>
                      </select>
                    </td>
                    <td className="py-1.5 pr-2">
                      <input
                        type="number"
                        className={compactNumCls}
                        value={exp.baseValue}
                        onChange={(e) => updateExpense(idx, { baseValue: parseNum(e.target.value) })}
                      />
                    </td>
                    <td className="py-1.5 pr-2">
                      <input
                        type="number"
                        className={compactNumCls}
                        disabled={exp.method !== 'GROWTH_RATE'}
                        value={exp.growthRatePct}
                        onChange={(e) => updateExpense(idx, { growthRatePct: parseNum(e.target.value) })}
                      />
                    </td>
                    {years.map((y, yi) => (
                      <td key={y} className="py-1.5 px-1">
                        <input
                          type="number"
                          className={compactNumCls}
                          title={
                            exp.method === 'PERCENT_OF_REVENUE'
                              ? 'Year-specific % (0 uses Base %)'
                              : 'Year-specific ₹ (0 uses Base/Growth)'
                          }
                          value={exp.byYear[yi] ?? 0}
                          onChange={(e) => {
                            const nextBy = updateArr(exp.byYear, yi, parseNum(e.target.value), 0);
                            updateExpense(idx, { byYear: nextBy });
                          }}
                        />
                      </td>
                    ))}
                    <td className="py-1.5 text-right">
                      <button
                        type="button"
                        aria-label={`Remove expense ${exp.label}`}
                        onClick={() => setA({ expenses: a.expenses.filter((x) => x.id !== exp.id) })}
                        className="rounded p-1 text-[#B91C1C] hover:bg-[#FEF2F2]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-[11px] text-[#64748B]">
            Tip: For % of Revenue rows, enter percentages in Base / Year columns (e.g., 55 means 55%). For Growth Rate rows, enter Year 1 amount in Base (₹) and annual increment % in Gr. %.
          </p>
        </Panel>
      )}

      {tab === 'DEPRECIATION' && (
        <Panel
          title="Fixed Assets & Accounting Depreciation Schedule"
          description="Supports Straight Line Method (SLM) and Written Down Value (WDV). Accounting depreciation is distinct from Income Tax Act depreciation."
          actions={
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={syncAssetsFromProjectCost} className={btnSecondary}>
                Import from Project Cost
              </button>
              <button type="button" onClick={addAsset} className={btnPrimary}>
                <Plus className="h-3.5 w-3.5" /> Add Asset
              </button>
            </div>
          }
        >
          {a.assets.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#64748B]">
              No assets configured. Click &ldquo;Import from Project Cost&rdquo; or &ldquo;Add Asset&rdquo; to compute SLM / WDV depreciation.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] text-left text-xs">
                <thead className="border-b-2 border-[#111B2B]">
                  <tr>
                    <th className="w-36 py-2 pr-2 font-semibold">Category</th>
                    <th className="py-2 pr-2 font-semibold">Description</th>
                    <th className="w-24 py-2 pr-2 font-semibold">Acq. FY</th>
                    <th className="w-28 py-2 pr-2 text-right font-semibold">Cost (₹)</th>
                    <th className="w-24 py-2 pr-2 font-semibold">Method</th>
                    <th className="w-20 py-2 pr-2 text-right font-semibold">Rate %</th>
                    <th className="w-20 py-2 pr-2 text-right font-semibold">Life (Yrs)</th>
                    <th className="w-20 py-2 pr-2 text-center font-semibold">Existing?</th>
                    <th className="w-10" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E6EC]">
                  {a.assets.map((ast, idx) => (
                    <tr key={ast.id}>
                      <td className="py-1.5 pr-2">
                        <select
                          className="w-full rounded border border-[#D4DCE6] px-1.5 py-1 text-[11px]"
                          value={ast.category}
                          onChange={(e) => updateAsset(idx, { category: e.target.value as AssetInput['category'] })}
                        >
                          <option value="LAND">Land (Non-dep.)</option>
                          <option value="BUILDING">Building</option>
                          <option value="PLANT_MACHINERY">Plant &amp; Machinery</option>
                          <option value="FURNITURE_FIXTURES">Furniture &amp; Fixtures</option>
                          <option value="VEHICLES">Vehicles</option>
                          <option value="COMPUTERS">Computers</option>
                          <option value="ELECTRICAL">Electricals</option>
                          <option value="OTHER">Other</option>
                        </select>
                      </td>
                      <td className="py-1.5 pr-2">
                        <input
                          className="w-full rounded border border-[#D4DCE6] px-2 py-1 text-xs"
                          value={ast.description}
                          onChange={(e) => updateAsset(idx, { description: e.target.value })}
                        />
                      </td>
                      <td className="py-1.5 pr-2">
                        <input
                          type="number"
                          className={compactNumCls}
                          value={ast.acquisitionYear}
                          onChange={(e) => updateAsset(idx, { acquisitionYear: Math.round(parseNum(e.target.value)) })}
                        />
                      </td>
                      <td className="py-1.5 pr-2">
                        <input
                          type="number"
                          min={0}
                          className={compactNumCls}
                          value={ast.cost}
                          onChange={(e) => updateAsset(idx, { cost: parseNum(e.target.value) })}
                        />
                      </td>
                      <td className="py-1.5 pr-2">
                        <select
                          className="w-full rounded border border-[#D4DCE6] px-1.5 py-1 text-[11px]"
                          value={ast.depreciationMethod}
                          onChange={(e) => updateAsset(idx, { depreciationMethod: e.target.value as DepreciationMethod })}
                        >
                          <option value="WDV">WDV</option>
                          <option value="SLM">SLM</option>
                        </select>
                      </td>
                      <td className="py-1.5 pr-2">
                        <input
                          type="number"
                          step="0.5"
                          className={compactNumCls}
                          value={ast.depreciationRatePct}
                          onChange={(e) => updateAsset(idx, { depreciationRatePct: parseNum(e.target.value) })}
                        />
                      </td>
                      <td className="py-1.5 pr-2">
                        <input
                          type="number"
                          min={0}
                          className={compactNumCls}
                          value={ast.usefulLifeYears}
                          onChange={(e) => updateAsset(idx, { usefulLifeYears: parseNum(e.target.value) })}
                        />
                      </td>
                      <td className="py-1.5 pr-2 text-center">
                        <input
                          type="checkbox"
                          className="h-3.5 w-3.5 accent-[#1B4332]"
                          checked={ast.isExistingAsset}
                          onChange={(e) => updateAsset(idx, { isExistingAsset: e.target.checked })}
                        />
                      </td>
                      <td className="py-1.5 text-right">
                        <button
                          type="button"
                          aria-label={`Remove asset ${ast.description || idx + 1}`}
                          onClick={() => setA({ assets: a.assets.filter((x) => x.id !== ast.id) })}
                          className="rounded p-1 text-[#B91C1C] hover:bg-[#FEF2F2]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      )}

      {tab === 'LOANS' && (
        <Panel
          title="Term Loans & Interest Schedule Inputs"
          description="Supports multiple term loans with moratorium, monthly/quarterly/half-yearly/annual frequency, and EMI, Equal Principal, or Custom schedules."
          actions={
            <button type="button" onClick={addLoan} className={btnPrimary}>
              <Plus className="h-3.5 w-3.5" /> Add Term Loan
            </button>
          }
        >
          {a.loans.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#64748B]">
              No term loans added. Click &ldquo;Add Term Loan&rdquo; to model interest, principal repayment, and DSCR.
            </p>
          ) : (
            <div className="space-y-5">
              {a.loans.map((ln, idx) => (
                <div key={ln.id} className="border-b border-[#E2E6EC] pb-5 last:border-b-0 last:pb-0">
                  <div className="mb-3 flex items-center justify-between">
                    <h4 className="text-sm font-semibold text-[#111B2B]">
                      {idx + 1}. {ln.name || 'Term Loan'}
                    </h4>
                    <button
                      type="button"
                      onClick={() => setA({ loans: a.loans.filter((x) => x.id !== ln.id) })}
                      className={btnDanger}
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
                    <Field label="Loan Name" className="md:col-span-2">
                      <input className={inputCls} value={ln.name} onChange={(e) => updateLoan(idx, { name: e.target.value })} />
                    </Field>
                    <Field label="Loan Amount (Actual ₹)">
                      <input type="number" min={0} className={numInputCls} value={ln.amount} onChange={(e) => updateLoan(idx, { amount: parseNum(e.target.value) })} />
                    </Field>
                    <Field label="Annual Interest Rate (%)">
                      <input type="number" step="0.05" min={0} className={numInputCls} value={ln.interestRatePct} onChange={(e) => updateLoan(idx, { interestRatePct: parseNum(e.target.value) })} />
                    </Field>
                    <Field label="Disbursement FY">
                      <select
                        className={inputCls}
                        value={ln.disbursementYear}
                        onChange={(e) => updateLoan(idx, { disbursementYear: Number(e.target.value) })}
                      >
                        {Array.from({ length: 10 }, (_, i) => project.firstProjectionYear - 2 + i).map((yr) => (
                          <option key={yr} value={yr}>
                            {formatFYLabel(yr)}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Disbursement Month">
                      <select
                        className={inputCls}
                        value={ln.disbursementMonth}
                        onChange={(e) => updateLoan(idx, { disbursementMonth: Number(e.target.value) })}
                      >
                        {INDIAN_FY_MONTHS.map((m, mi) => (
                          <option key={m} value={mi + 1}>
                            {m} (FY Month {mi + 1})
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Moratorium (Months)">
                      <input type="number" min={0} className={numInputCls} value={ln.moratoriumMonths} onChange={(e) => updateLoan(idx, { moratoriumMonths: parseNum(e.target.value) })} />
                    </Field>
                    <Field label="Repayment Tenure (Months)">
                      <input type="number" min={0} className={numInputCls} value={ln.repaymentTenureMonths} onChange={(e) => updateLoan(idx, { repaymentTenureMonths: parseNum(e.target.value) })} />
                    </Field>
                    <Field label="Repayment Frequency">
                      <select
                        className={inputCls}
                        value={ln.repaymentFrequency}
                        onChange={(e) => updateLoan(idx, { repaymentFrequency: e.target.value as RepaymentFrequency })}
                      >
                        <option value="MONTHLY">Monthly</option>
                        <option value="QUARTERLY">Quarterly</option>
                        <option value="HALF_YEARLY">Half-Yearly</option>
                        <option value="ANNUAL">Annual</option>
                      </select>
                    </Field>
                    <Field label="Repayment Method">
                      <select
                        className={inputCls}
                        value={ln.repaymentMethod}
                        onChange={(e) => updateLoan(idx, { repaymentMethod: e.target.value as RepaymentMethod })}
                      >
                        <option value="EQUAL_PRINCIPAL">Equal Principal Instalments</option>
                        <option value="EMI">Equated Instalment (EMI)</option>
                        <option value="CUSTOM">Custom Annual Schedule</option>
                      </select>
                    </Field>
                    <label className="mt-5 flex items-center gap-2 text-xs text-[#334155] md:col-span-2">
                      <input
                        type="checkbox"
                        className="h-3.5 w-3.5 accent-[#1B4332]"
                        checked={ln.treatInterestInMoratoriumAsExpense}
                        onChange={(e) => updateLoan(idx, { treatInterestInMoratoriumAsExpense: e.target.checked })}
                      />
                      Service interest during moratorium as current expense (uncheck to capitalise)
                    </label>
                  </div>
                  {ln.repaymentMethod === 'CUSTOM' && (
                    <div className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-5">
                      {years.map((fy, yi) => (
                        <Field key={fy} label={`Principal ${fyLabels[yi]}`}>
                          <input
                            type="number"
                            min={0}
                            className={compactNumCls}
                            value={ln.customPrincipalByYear[fy] ?? 0}
                            onChange={(e) =>
                              updateLoan(idx, {
                                customPrincipalByYear: {
                                  ...ln.customPrincipalByYear,
                                  [fy]: parseNum(e.target.value),
                                },
                              })
                            }
                          />
                        </Field>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </Panel>
      )}

      {tab === 'WORKING_CAPITAL' && (
        <Panel
          title="Working Capital & Balance Sheet Days"
          description="Inventory = Direct Costs × Days/365 · Receivables = Revenue × Days/365 · Creditors = Direct Costs × Days/365."
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Field label="Inventory Holding Days">
              <input
                type="number"
                min={0}
                className={numInputCls}
                value={a.workingCapital.inventoryDays}
                onChange={(e) => setA({ workingCapital: { ...a.workingCapital, inventoryDays: parseNum(e.target.value) } })}
              />
            </Field>
            <Field label="Debtor / Receivable Days">
              <input
                type="number"
                min={0}
                className={numInputCls}
                value={a.workingCapital.debtorDays}
                onChange={(e) => setA({ workingCapital: { ...a.workingCapital, debtorDays: parseNum(e.target.value) } })}
              />
            </Field>
            <Field label="Creditor / Payable Days">
              <input
                type="number"
                min={0}
                className={numInputCls}
                value={a.workingCapital.creditorDays}
                onChange={(e) => setA({ workingCapital: { ...a.workingCapital, creditorDays: parseNum(e.target.value) } })}
              />
            </Field>
            <Field label="Working Capital Limit (Actual ₹)">
              <input
                type="number"
                min={0}
                className={numInputCls}
                value={a.workingCapital.workingCapitalLoanLimit}
                onChange={(e) => setA({ workingCapital: { ...a.workingCapital, workingCapitalLoanLimit: parseNum(e.target.value) } })}
              />
            </Field>
            <Field label="WC Interest Rate (% p.a.)">
              <input
                type="number"
                step="0.05"
                min={0}
                className={numInputCls}
                value={a.workingCapital.workingCapitalInterestPct}
                onChange={(e) => setA({ workingCapital: { ...a.workingCapital, workingCapitalInterestPct: parseNum(e.target.value) } })}
              />
            </Field>
            <Field label="Preliminary Exp. Amortisation (Years)" hint="Enter 0 to retain unamortised">
              <input
                type="number"
                min={0}
                max={15}
                className={numInputCls}
                value={a.workingCapital.preliminaryExpenseAmortYears}
                onChange={(e) => setA({ workingCapital: { ...a.workingCapital, preliminaryExpenseAmortYears: parseNum(e.target.value) } })}
              />
            </Field>
          </div>
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead className="border-b border-[#E2E6EC]">
                <tr>
                  <th className="w-56 py-2 pr-2 font-medium text-[#475569]">WC Utilisation (%) by Year</th>
                  {fyLabels.map((lbl) => (
                    <th key={lbl} className="py-2 px-2 text-right font-medium text-[#475569]">{lbl}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="py-2 pr-2 text-[#334155]">Utilisation of WC Limit (%)</td>
                  {years.map((y, yi) => (
                    <td key={y} className="py-1.5 px-2">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        className={compactNumCls}
                        value={a.workingCapital.workingCapitalUtilisationPctByYear[yi] ?? 100}
                        onChange={(e) =>
                          setA({
                            workingCapital: {
                              ...a.workingCapital,
                              workingCapitalUtilisationPctByYear: updateArr(
                                a.workingCapital.workingCapitalUtilisationPctByYear,
                                yi,
                                parseNum(e.target.value),
                                100
                              ),
                            },
                          })
                        }
                      />
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      {tab === 'TAX_OTHER' && (
        <Panel
          title="Tax, Capital Additions & Drawings Assumptions"
          description="Tax rates are user-entered estimates only; enter 0% or override tax amount directly for exempt/loss/presumptive cases."
        >
          <InlineNotice kind="info" title="Tax Disclaimer">
            ArthaReport does not compute statutory Income Tax Act liability, MAT, or deferred tax. Enter an effective tax rate assumption or direct tax override.
          </InlineNotice>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-xs">
              <thead className="border-b-2 border-[#111B2B]">
                <tr>
                  <th className="w-56 py-2 pr-2 font-semibold">Particulars</th>
                  {fyLabels.map((lbl) => (
                    <th key={lbl} className="py-2 px-2 text-right font-semibold">{lbl}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E6EC]">
                <tr>
                  <td className="py-2 pr-2 text-[#334155]">Effective Tax Rate (%)</td>
                  {years.map((y, yi) => (
                    <td key={y} className="py-1.5 px-2">
                      <input
                        type="number"
                        min={0}
                        max={60}
                        step="0.5"
                        className={compactNumCls}
                        value={a.taxRatePctByYear[yi] ?? 0}
                        onChange={(e) => setA({ taxRatePctByYear: updateArr(a.taxRatePctByYear, yi, parseNum(e.target.value), 0) })}
                      />
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2 pr-2 text-[#334155]">Tax Override (Actual ₹, optional)</td>
                  {years.map((y, yi) => (
                    <td key={y} className="py-1.5 px-2">
                      <input
                        type="number"
                        placeholder="Auto"
                        className={compactNumCls}
                        value={a.taxOverrides[yi] ?? ''}
                        onChange={(e) => {
                          const v = e.target.value.trim();
                          setA({ taxOverrides: updateArr(a.taxOverrides, yi, v === '' ? null : parseNum(v), null) });
                        }}
                      />
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2 pr-2 text-[#334155]">Additional Capital Introduced (₹)</td>
                  {years.map((y, yi) => (
                    <td key={y} className="py-1.5 px-2">
                      <input
                        type="number"
                        min={0}
                        className={compactNumCls}
                        value={a.additionalCapitalByYear[yi] ?? 0}
                        onChange={(e) => setA({ additionalCapitalByYear: updateArr(a.additionalCapitalByYear, yi, parseNum(e.target.value), 0) })}
                      />
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2 pr-2 text-[#334155]">Drawings / Dividends (₹)</td>
                  {years.map((y, yi) => (
                    <td key={y} className="py-1.5 px-2">
                      <input
                        type="number"
                        min={0}
                        className={compactNumCls}
                        value={a.drawingsOrDividendsByYear[yi] ?? 0}
                        onChange={(e) => setA({ drawingsOrDividendsByYear: updateArr(a.drawingsOrDividendsByYear, yi, parseNum(e.target.value), 0) })}
                      />
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
          <label className="mt-4 flex items-center gap-2 text-xs text-[#334155]">
            <input
              type="checkbox"
              className="h-3.5 w-3.5 accent-[#1B4332]"
              checked={a.carryForwardLoss}
              onChange={(e) => setA({ carryForwardLoss: e.target.checked })}
            />
            Carry forward projected losses to offset subsequent years&rsquo; taxable income
          </label>
        </Panel>
      )}
    </div>
  );
}
