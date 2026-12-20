import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type {
  CurrencyScale,
  FinanceSource,
  OperationalItem,
  ProjectCostItem,
  ProjectReportData,
  ProjectionOutput,
  SubsidyStatus,
} from '../../../lib/types';
import { SECTOR_TEMPLATES } from '../../../lib/templates/sectors';
import { formatFYLabel, formatINR, getScaleLabel } from '../../../lib/formatting/indian';
import { Field, InlineNotice, Panel, btnDanger, btnPrimary, btnSecondary, compactNumCls, inputCls, numInputCls, parseNum } from '../ui/Controls';

interface StepProps {
  project: ProjectReportData;
  output: ProjectionOutput;
  scale: CurrencyScale;
  onChange: (next: ProjectReportData) => void;
}

export function TechnicalOperationalStep({ project, onChange }: StepProps) {
  const tpl = SECTOR_TEMPLATES[project.businessCategory];
  const tech = project.technical;
  const n = project.projectionYears;
  const years = Array.from({ length: n }, (_, i) => project.firstProjectionYear + i);

  const setTech = (patch: Partial<typeof tech>) => onChange({ ...project, technical: { ...tech, ...patch } });

  const addItem = () => {
    const item: OperationalItem = {
      id: `item_${Date.now()}`,
      name: '',
      unit: tpl.unitPlaceholder.split('/')[0].trim() || 'Units',
      capacityPerYear: 0,
      utilisationByYear: Array(n).fill(0),
      sellingPricePerUnit: 0,
      priceEscalationPct: 0,
      directCostPerUnit: 0,
    };
    setTech({ items: [...tech.items, item] });
  };

  const updateItem = (idx: number, patch: Partial<OperationalItem>) => {
    const next = [...tech.items];
    next[idx] = { ...next[idx], ...patch };
    setTech({ items: next });
  };

  const addCustomField = () => {
    setTech({
      customFields: [...tech.customFields, { key: `cf_${Date.now()}`, label: 'Custom Field', value: '' }],
    });
  };

  const addMilestone = () => {
    setTech({
      implementationMilestones: [
        ...tech.implementationMilestones,
        { id: `ms_${Date.now()}`, milestone: '', targetDate: '', status: 'PENDING', remarks: '' },
      ],
    });
  };

  return (
    <div className="space-y-5">
      <Panel
        title={tpl.itemModuleTitle}
        description={`${tpl.revenueFormulaDescription}. Used when Revenue Method is set to Operational Capacity.`}
        actions={
          <button type="button" onClick={addItem} className={btnPrimary}>
            <Plus className="h-3.5 w-3.5" /> Add Row
          </button>
        }
      >
        {tech.items.length === 0 ? (
          <p className="py-4 text-xs text-[#64748B]">
            No operational items added yet. Click &ldquo;Add Row&rdquo; to model capacity-based revenue, or use the Growth-Rate method under Financial Assumptions.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-xs">
              <thead className="border-b border-[#E2E6EC] text-[#475569]">
                <tr>
                  <th className="py-2 pr-2 font-medium">{tpl.itemNameLabel}</th>
                  <th className="w-24 py-2 pr-2 font-medium">Unit</th>
                  <th className="w-28 py-2 pr-2 text-right font-medium">{tpl.capacityLabel}</th>
                  <th className="w-28 py-2 pr-2 text-right font-medium">{tpl.sellingPriceLabel}</th>
                  <th className="w-24 py-2 pr-2 text-right font-medium">Esc. %/yr</th>
                  {years.map((y) => (
                    <th key={y} className="w-20 py-2 pr-2 text-right font-medium">
                      Util % {formatFYLabel(y).replace('FY ', '')}
                    </th>
                  ))}
                  <th className="w-12 py-2" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E6EC]">
                {tech.items.map((it, idx) => (
                  <tr key={it.id}>
                    <td className="py-1.5 pr-2">
                      <input
                        className="w-full rounded border border-[#D4DCE6] px-2 py-1 text-xs"
                        value={it.name}
                        placeholder="Name"
                        onChange={(e) => updateItem(idx, { name: e.target.value })}
                      />
                    </td>
                    <td className="py-1.5 pr-2">
                      <input
                        className="w-full rounded border border-[#D4DCE6] px-2 py-1 text-xs"
                        value={it.unit}
                        onChange={(e) => updateItem(idx, { unit: e.target.value })}
                      />
                    </td>
                    <td className="py-1.5 pr-2">
                      <input
                        type="number"
                        className={compactNumCls}
                        value={it.capacityPerYear}
                        onChange={(e) => updateItem(idx, { capacityPerYear: parseNum(e.target.value) })}
                      />
                    </td>
                    <td className="py-1.5 pr-2">
                      <input
                        type="number"
                        className={compactNumCls}
                        value={it.sellingPricePerUnit}
                        onChange={(e) => updateItem(idx, { sellingPricePerUnit: parseNum(e.target.value) })}
                      />
                    </td>
                    <td className="py-1.5 pr-2">
                      <input
                        type="number"
                        className={compactNumCls}
                        value={it.priceEscalationPct}
                        onChange={(e) => updateItem(idx, { priceEscalationPct: parseNum(e.target.value) })}
                      />
                    </td>
                    {years.map((y, yi) => (
                      <td key={y} className="py-1.5 pr-2">
                        <input
                          type="number"
                          min={0}
                          max={200}
                          className={compactNumCls}
                          value={it.utilisationByYear[yi] ?? 0}
                          onChange={(e) => {
                            const nextU = [...it.utilisationByYear];
                            while (nextU.length < n) nextU.push(0);
                            nextU[yi] = parseNum(e.target.value);
                            updateItem(idx, { utilisationByYear: nextU });
                          }}
                        />
                      </td>
                    ))}
                    <td className="py-1.5 text-right">
                      <button
                        type="button"
                        aria-label={`Remove row ${it.name || idx + 1}`}
                        onClick={() => setTech({ items: tech.items.filter((x) => x.id !== it.id) })}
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

      <Panel
        title={`${tpl.label} — Sector-Specific Particulars`}
        description="Configurable fields specific to this business category. Add custom fields where needed."
        actions={
          <button type="button" onClick={addCustomField} className={btnSecondary}>
            <Plus className="h-3.5 w-3.5" /> Add Custom Field
          </button>
        }
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {tech.customFields.map((cf, idx) => (
            <div key={cf.key} className="flex gap-2">
              <div className="flex-1">
                <Field label={cf.label}>
                  <input
                    className={inputCls}
                    value={cf.value}
                    onChange={(e) => {
                      const next = [...tech.customFields];
                      next[idx] = { ...cf, value: e.target.value };
                      setTech({ customFields: next });
                    }}
                  />
                </Field>
              </div>
              {cf.key.startsWith('cf_') && (
                <button
                  type="button"
                  aria-label="Remove custom field"
                  onClick={() => setTech({ customFields: tech.customFields.filter((x) => x.key !== cf.key) })}
                  className="mt-5 self-start rounded p-1.5 text-[#B91C1C] hover:bg-[#FEF2F2]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>

        <div className="mt-5 border-t border-[#E2E6EC] pt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          <Field label="Premises Ownership Status">
            <select
              className={inputCls}
              value={tech.premisesStatus}
              onChange={(e) => setTech({ premisesStatus: e.target.value as typeof tech.premisesStatus })}
            >
              <option value="OWNED">Owned</option>
              <option value="LEASED">Leased</option>
              <option value="RENTED">Rented</option>
              <option value="PROPOSED">Proposed</option>
            </select>
          </Field>
          <Field label="Land Details">
            <input className={inputCls} value={tech.landDetails} onChange={(e) => setTech({ landDetails: e.target.value })} />
          </Field>
          <Field label="Building Details">
            <input className={inputCls} value={tech.buildingDetails} onChange={(e) => setTech({ buildingDetails: e.target.value })} />
          </Field>
          <Field label="Total Employees">
            <input type="number" min={0} className={numInputCls} value={tech.totalEmployees} onChange={(e) => setTech({ totalEmployees: parseNum(e.target.value) })} />
          </Field>
          <Field label="Skilled Employees">
            <input type="number" min={0} className={numInputCls} value={tech.skilledEmployees} onChange={(e) => setTech({ skilledEmployees: parseNum(e.target.value) })} />
          </Field>
          <Field label="Unskilled / Support Staff">
            <input type="number" min={0} className={numInputCls} value={tech.unskilledEmployees} onChange={(e) => setTech({ unskilledEmployees: parseNum(e.target.value) })} />
          </Field>
          <Field label="Utilities Required" className="md:col-span-2">
            <input className={inputCls} value={tech.utilitiesRequired} onChange={(e) => setTech({ utilitiesRequired: e.target.value })} />
          </Field>
          <Field label="Labour Availability">
            <input className={inputCls} value={tech.labourAvailability} onChange={(e) => setTech({ labourAvailability: e.target.value })} />
          </Field>
        </div>
      </Panel>

      <Panel
        title="Project Implementation Schedule"
        description="Estimated milestone dates from premises arrangement through commercial operations."
        actions={
          <button type="button" onClick={addMilestone} className={btnSecondary}>
            <Plus className="h-3.5 w-3.5" /> Add Milestone
          </button>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead className="border-b border-[#E2E6EC] text-[#475569]">
              <tr>
                <th className="py-2 pr-2 font-medium">Milestone</th>
                <th className="w-36 py-2 pr-2 font-medium">Target Date</th>
                <th className="w-36 py-2 pr-2 font-medium">Status</th>
                <th className="py-2 pr-2 font-medium">Remarks</th>
                <th className="w-10" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E6EC]">
              {tech.implementationMilestones.map((ms, idx) => (
                <tr key={ms.id}>
                  <td className="py-1.5 pr-2">
                    <input
                      className="w-full rounded border border-[#D4DCE6] px-2 py-1 text-xs"
                      value={ms.milestone}
                      onChange={(e) => {
                        const next = [...tech.implementationMilestones];
                        next[idx] = { ...ms, milestone: e.target.value };
                        setTech({ implementationMilestones: next });
                      }}
                    />
                  </td>
                  <td className="py-1.5 pr-2">
                    <input
                      type="date"
                      className="w-full rounded border border-[#D4DCE6] px-2 py-1 text-xs"
                      value={ms.targetDate}
                      onChange={(e) => {
                        const next = [...tech.implementationMilestones];
                        next[idx] = { ...ms, targetDate: e.target.value };
                        setTech({ implementationMilestones: next });
                      }}
                    />
                  </td>
                  <td className="py-1.5 pr-2">
                    <select
                      className="w-full rounded border border-[#D4DCE6] px-2 py-1 text-xs"
                      value={ms.status}
                      onChange={(e) => {
                        const next = [...tech.implementationMilestones];
                        next[idx] = { ...ms, status: e.target.value as typeof ms.status };
                        setTech({ implementationMilestones: next });
                      }}
                    >
                      <option value="PENDING">Pending</option>
                      <option value="IN_PROGRESS">In Progress</option>
                      <option value="COMPLETED">Completed</option>
                    </select>
                  </td>
                  <td className="py-1.5 pr-2">
                    <input
                      className="w-full rounded border border-[#D4DCE6] px-2 py-1 text-xs"
                      value={ms.remarks}
                      onChange={(e) => {
                        const next = [...tech.implementationMilestones];
                        next[idx] = { ...ms, remarks: e.target.value };
                        setTech({ implementationMilestones: next });
                      }}
                    />
                  </td>
                  <td className="py-1.5 text-right">
                    <button
                      type="button"
                      aria-label="Remove milestone"
                      onClick={() =>
                        setTech({ implementationMilestones: tech.implementationMilestones.filter((x) => x.id !== ms.id) })
                      }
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
      </Panel>
    </div>
  );
}

const COST_CATEGORIES: Array<{ value: ProjectCostItem['category']; label: string }> = [
  { value: 'LAND_BUILDING', label: 'Land & Building' },
  { value: 'PLANT_MACHINERY', label: 'Plant & Machinery' },
  { value: 'OTHER_FIXED_ASSETS', label: 'Other Fixed Assets' },
  { value: 'OTHER_PROJECT_EXPENSES', label: 'Preliminary / Pre-op Expenses' },
  { value: 'WORKING_CAPITAL', label: 'Working Capital' },
  { value: 'CUSTOM', label: 'Custom Head' },
];

export function ProjectCostStep({ project, output, scale, onChange }: StepProps) {
  const addCost = () => {
    const item: ProjectCostItem = {
      id: `cost_${Date.now()}`,
      category: 'PLANT_MACHINERY',
      subCategory: '',
      description: '',
      amount: 0,
    };
    onChange({ ...project, projectCosts: [...project.projectCosts, item] });
  };

  const updateCost = (idx: number, patch: Partial<ProjectCostItem>) => {
    const next = [...project.projectCosts];
    next[idx] = { ...next[idx], ...patch };
    onChange({ ...project, projectCosts: next });
  };

  return (
    <div className="space-y-5">
      <Panel
        title="Project Cost Estimate"
        description="Enter all capital outlay and initial working capital heads in Actual INR (₹). Display scale converts presentation only."
        actions={
          <button type="button" onClick={addCost} className={btnPrimary}>
            <Plus className="h-3.5 w-3.5" /> Add Cost Head
          </button>
        }
      >
        {project.projectCosts.length === 0 ? (
          <p className="py-6 text-center text-xs text-[#64748B]">
            No project cost items entered yet. Add Land &amp; Building, Plant &amp; Machinery, Fixed Assets, Pre-operative Expenses, or Working Capital.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead className="border-b border-[#E2E6EC] text-[#475569]">
                <tr>
                  <th className="w-52 py-2 pr-2 font-medium">Category</th>
                  <th className="w-36 py-2 pr-2 font-medium">Sub-category</th>
                  <th className="py-2 pr-2 font-medium">Description</th>
                  <th className="w-40 py-2 pr-2 text-right font-medium">Amount (Actual ₹)</th>
                  <th className="w-12" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E6EC]">
                {project.projectCosts.map((c, idx) => (
                  <tr key={c.id}>
                    <td className="py-1.5 pr-2">
                      <select
                        className="w-full rounded border border-[#D4DCE6] px-2 py-1 text-xs"
                        value={c.category}
                        onChange={(e) => updateCost(idx, { category: e.target.value as ProjectCostItem['category'] })}
                      >
                        {COST_CATEGORIES.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-1.5 pr-2">
                      <input
                        className="w-full rounded border border-[#D4DCE6] px-2 py-1 text-xs"
                        value={c.subCategory}
                        placeholder="e.g., Machinery"
                        onChange={(e) => updateCost(idx, { subCategory: e.target.value })}
                      />
                    </td>
                    <td className="py-1.5 pr-2">
                      <input
                        className="w-full rounded border border-[#D4DCE6] px-2 py-1 text-xs"
                        value={c.description}
                        placeholder="Description of asset / cost"
                        onChange={(e) => updateCost(idx, { description: e.target.value })}
                      />
                    </td>
                    <td className="py-1.5 pr-2">
                      <input
                        type="number"
                        min={0}
                        className={compactNumCls}
                        value={c.amount}
                        onChange={(e) => updateCost(idx, { amount: parseNum(e.target.value) })}
                      />
                    </td>
                    <td className="py-1.5 text-right">
                      <button
                        type="button"
                        aria-label={`Remove cost ${c.description || idx + 1}`}
                        onClick={() => onChange({ ...project, projectCosts: project.projectCosts.filter((x) => x.id !== c.id) })}
                        className="rounded p-1 text-[#B91C1C] hover:bg-[#FEF2F2]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t-2 border-[#111B2B] bg-[#ECF3EF]">
                <tr>
                  <td colSpan={3} className="py-2.5 pl-2 text-xs font-semibold text-[#111B2B]">
                    Total Project Cost (Display: {formatINR(output.totalProjectCost, { scale })})
                  </td>
                  <td className="py-2.5 pr-2 text-right font-mono text-sm font-semibold tabular-nums text-[#111B2B]">
                    {formatINR(output.totalProjectCost, { scale: 'RUPEES' })}
                  </td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        )}

        <div className="mt-4 border-t border-[#E2E6EC] pt-4">
          <p className="mb-2 text-[11px] font-medium text-[#64748B]">Category Breakdown ({getScaleLabel(scale)})</p>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
            {COST_CATEGORIES.map((cat) => (
              <div key={cat.value}>
                <p className="text-[11px] text-[#64748B]">{cat.label}</p>
                <p className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-[#111B2B]">
                  {formatINR(output.projectCostByCategory[cat.value] || 0, { scale })}
                </p>
              </div>
            ))}
          </div>
        </div>
      </Panel>
    </div>
  );
}

const FINANCE_TYPES: Array<{ value: FinanceSource['sourceType']; label: string }> = [
  { value: 'PROMOTER_CONTRIBUTION', label: 'Promoter Contribution' },
  { value: 'PARTNER_DIRECTOR_CONTRIBUTION', label: 'Partner / Director Contribution' },
  { value: 'TERM_LOAN', label: 'Term Loan' },
  { value: 'WORKING_CAPITAL_LOAN', label: 'Working Capital Loan' },
  { value: 'UNSECURED_LOAN', label: 'Unsecured Loan' },
  { value: 'SUBSIDY', label: 'Subsidy' },
  { value: 'OTHER', label: 'Other Sources' },
];

export function MeansOfFinanceStep({ project, output, scale, onChange }: StepProps) {
  const addSource = () => {
    const src: FinanceSource = {
      id: `fin_${Date.now()}`,
      sourceType: 'PROMOTER_CONTRIBUTION',
      description: '',
      amount: 0,
      status: 'PROPOSED',
    };
    onChange({ ...project, financeSources: [...project.financeSources, src] });
  };

  const updateSource = (idx: number, patch: Partial<FinanceSource>) => {
    const next = [...project.financeSources];
    next[idx] = { ...next[idx], ...patch };
    onChange({ ...project, financeSources: next });
  };

  return (
    <div className="space-y-5">
      {!output.isProjectCostBalanced ? (
        <InlineNotice kind="error" title="Funding Mismatch: Total Project Cost ≠ Total Assured Means of Finance">
          Difference of{' '}
          <strong className="font-mono tabular-nums">
            {formatINR(output.projectCostFinanceDifference, { scale: 'RUPEES' })}
          </strong>{' '}
          must be resolved before submitting the report. The system never silently plugs or balances funding figures.
          {output.anticipatedSubsidyAmount > 0 && (
            <span className="mt-1 block">
              Note: Anticipated subsidy of{' '}
              <strong className="font-mono">{formatINR(output.anticipatedSubsidyAmount, { scale: 'RUPEES' })}</strong>{' '}
              is excluded from assured sources.
            </span>
          )}
        </InlineNotice>
      ) : output.totalProjectCost > 0 ? (
        <InlineNotice kind="ok" title="Project Cost and Assured Means of Finance are balanced">
          Both totals equal{' '}
          <strong className="font-mono tabular-nums">{formatINR(output.totalProjectCost, { scale: 'RUPEES' })}</strong>{' '}
          (Difference: ₹0).
        </InlineNotice>
      ) : null}

      <Panel
        title="Means of Finance"
        description="Enter all sources in Actual INR (₹). Anticipated subsidies are tracked separately and not treated as assured funding."
        actions={
          <button type="button" onClick={addSource} className={btnPrimary}>
            <Plus className="h-3.5 w-3.5" /> Add Source
          </button>
        }
      >
        {project.financeSources.length === 0 ? (
          <p className="py-6 text-center text-xs text-[#64748B]">
            No funding sources entered yet. Add Promoter Contribution, Term Loan, Working Capital Loan, Unsecured Loan, or Subsidy.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-xs">
              <thead className="border-b border-[#E2E6EC] text-[#475569]">
                <tr>
                  <th className="w-56 py-2 pr-2 font-medium">Source Type</th>
                  <th className="py-2 pr-2 font-medium">Description</th>
                  <th className="w-36 py-2 pr-2 font-medium">Status</th>
                  <th className="w-40 py-2 pr-2 text-right font-medium">Amount (Actual ₹)</th>
                  <th className="w-12" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E6EC]">
                {project.financeSources.map((f, idx) => (
                  <tr key={f.id}>
                    <td className="py-1.5 pr-2">
                      <select
                        className="w-full rounded border border-[#D4DCE6] px-2 py-1 text-xs"
                        value={f.sourceType}
                        onChange={(e) => updateSource(idx, { sourceType: e.target.value as FinanceSource['sourceType'] })}
                      >
                        {FINANCE_TYPES.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-1.5 pr-2">
                      <input
                        className="w-full rounded border border-[#D4DCE6] px-2 py-1 text-xs"
                        value={f.description}
                        onChange={(e) => updateSource(idx, { description: e.target.value })}
                      />
                    </td>
                    <td className="py-1.5 pr-2">
                      <select
                        className="w-full rounded border border-[#D4DCE6] px-2 py-1 text-xs"
                        value={f.status}
                        onChange={(e) => updateSource(idx, { status: e.target.value as SubsidyStatus })}
                      >
                        <option value="SANCTIONED">Sanctioned</option>
                        <option value="PROPOSED">Proposed</option>
                        <option value="ANTICIPATED">Anticipated</option>
                      </select>
                    </td>
                    <td className="py-1.5 pr-2">
                      <input
                        type="number"
                        min={0}
                        className={compactNumCls}
                        value={f.amount}
                        onChange={(e) => updateSource(idx, { amount: parseNum(e.target.value) })}
                      />
                    </td>
                    <td className="py-1.5 text-right">
                      <button
                        type="button"
                        aria-label={`Remove source ${f.description || idx + 1}`}
                        onClick={() => onChange({ ...project, financeSources: project.financeSources.filter((x) => x.id !== f.id) })}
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

        <div className="mt-5 grid grid-cols-1 gap-4 border-t border-[#E2E6EC] pt-4 sm:grid-cols-3">
          <div>
            <p className="text-xs text-[#64748B]">Total Project Cost ({getScaleLabel(scale)})</p>
            <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#111B2B]">
              {formatINR(output.totalProjectCost, { scale })}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#64748B]">Total Assured Means of Finance ({getScaleLabel(scale)})</p>
            <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#111B2B]">
              {formatINR(output.totalAssuredMeansOfFinance, { scale })}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#64748B]">Difference ({getScaleLabel(scale)})</p>
            <p
              className={`mt-1 font-mono text-lg font-semibold tabular-nums ${
                output.isProjectCostBalanced ? 'text-[#15803D]' : 'text-[#B91C1C]'
              }`}
            >
              {formatINR(output.projectCostFinanceDifference, { scale })}
            </p>
          </div>
        </div>
      </Panel>
    </div>
  );
}
