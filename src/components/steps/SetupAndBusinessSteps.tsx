import React, { useState } from 'react';
import { Plus, Trash2, Upload, FileText } from 'lucide-react';
import type {
  BusinessCategory,
  ConstitutionType,
  ProjectReportData,
  ProposalNature,
  ReportStatus,
} from '../../../lib/types';
import {
  ALL_BUSINESS_CATEGORIES,
  CONSTITUTION_LABELS,
  PROPOSAL_NATURE_LABELS,
  SECTOR_TEMPLATES,
  createDefaultNarrativeChapters,
  isExistingBusinessProposal,
} from '../../../lib/templates/sectors';
import { formatFYLabel } from '../../../lib/formatting/indian';
import { api, readFileAsDataUrl } from '../../api/client';
import { Field, Panel, btnDanger, btnPrimary, btnSecondary, inputCls, numInputCls, parseNum } from '../ui/Controls';

interface StepProps {
  project: ProjectReportData;
  onChange: (next: ProjectReportData) => void;
  onNotify?: (msg: string, kind?: 'ok' | 'error') => void;
}

export function ProjectSetupStep({ project, onChange }: StepProps) {
  const isExisting = isExistingBusinessProposal(project.proposalNatures);

  const toggleNature = (nature: ProposalNature) => {
    const exists = project.proposalNatures.includes(nature);
    let next = exists
      ? project.proposalNatures.filter((n) => n !== nature)
      : [...project.proposalNatures, nature];
    if (next.length === 0) return;
    if (nature === 'NEW_BUSINESS' && !exists) {
      // Allow combining New Business with Term Loan / WC, remove Existing-only flags
      next = next.filter((n) => n !== 'EXPANSION' && n !== 'MODERNISATION_DIVERSIFICATION');
    } else if ((nature === 'EXPANSION' || nature === 'MODERNISATION_DIVERSIFICATION') && !exists) {
      next = next.filter((n) => n !== 'NEW_BUSINESS');
    }
    const nextIsExisting = isExistingBusinessProposal(next);
    onChange({
      ...project,
      proposalNatures: next,
      assumptions: { ...project.assumptions, useOpeningFromHistorical: nextIsExisting && project.historicalFinancials.length > 0 },
    });
  };

  const handleCategoryChange = (category: BusinessCategory) => {
    const tpl = SECTOR_TEMPLATES[category];
    const nextIsExisting = isExistingBusinessProposal(project.proposalNatures);
    const n = project.projectionYears;
    onChange({
      ...project,
      businessCategory: category,
      business: { ...project.business, category, natureOfActivity: tpl.label },
      technical: {
        ...project.technical,
        customFields: tpl.customFields.map((f) => ({ key: f.key, label: f.label, value: '' })),
        implementationMilestones: tpl.suggestedMilestones.map((m, i) => ({
          id: `ms_${i + 1}`,
          milestone: m,
          targetDate: '',
          status: 'PENDING',
          remarks: '',
        })),
      },
      assumptions: {
        ...project.assumptions,
        expenses: tpl.defaultExpensePresets.map((p) => ({
          id: `exp_${p.key}`,
          key: p.key,
          label: p.label,
          group: p.group,
          method: p.method,
          baseValue: 0,
          growthRatePct: 0,
          byYear: Array(n).fill(0),
          isManualOverrideByYear: Array(n).fill(false),
        })),
      },
      narratives: createDefaultNarrativeChapters(category, nextIsExisting),
    });
  };

  const resizeYears = (years: number) => {
    const n = Math.max(1, Math.min(10, years));
    const pad = <T,>(arr: T[], fill: T): T[] =>
      arr.length >= n ? arr.slice(0, n) : [...arr, ...Array(n - arr.length).fill(fill)];
    onChange({
      ...project,
      projectionYears: n,
      assumptions: {
        ...project.assumptions,
        revenueGrowthByYear: pad(project.assumptions.revenueGrowthByYear, 0),
        revenueOverrides: pad(project.assumptions.revenueOverrides, null),
        otherIncomeByYear: pad(project.assumptions.otherIncomeByYear, 0),
        taxRatePctByYear: pad(project.assumptions.taxRatePctByYear, 0),
        taxOverrides: pad(project.assumptions.taxOverrides, null),
        drawingsOrDividendsByYear: pad(project.assumptions.drawingsOrDividendsByYear, 0),
        additionalCapitalByYear: pad(project.assumptions.additionalCapitalByYear, 0),
        manualAdjustmentByYear: pad(project.assumptions.manualAdjustmentByYear, 0),
        manualAdjustmentNotesByYear: pad(project.assumptions.manualAdjustmentNotesByYear, ''),
        expenses: project.assumptions.expenses.map((e) => ({
          ...e,
          byYear: pad(e.byYear, 0),
          isManualOverrideByYear: pad(e.isManualOverrideByYear, false),
        })),
        workingCapital: {
          ...project.assumptions.workingCapital,
          workingCapitalUtilisationPctByYear: pad(project.assumptions.workingCapital.workingCapitalUtilisationPctByYear, 100),
          otherCurrentLiabilitiesByYear: pad(project.assumptions.workingCapital.otherCurrentLiabilitiesByYear, 0),
          otherCurrentAssetsByYear: pad(project.assumptions.workingCapital.otherCurrentAssetsByYear, 0),
          loansAndAdvancesByYear: pad(project.assumptions.workingCapital.loansAndAdvancesByYear, 0),
          investmentsByYear: pad(project.assumptions.workingCapital.investmentsByYear, 0),
          otherLiabilitiesByYear: pad(project.assumptions.workingCapital.otherLiabilitiesByYear, 0),
        },
      },
      technical: {
        ...project.technical,
        items: project.technical.items.map((it) => ({
          ...it,
          utilisationByYear: pad(it.utilisationByYear, it.utilisationByYear[it.utilisationByYear.length - 1] ?? 0),
        })),
      },
    });
  };

  return (
    <div className="space-y-5">
      <Panel
        title="Project Setup"
        description="Configure report scope, sector template, proposal nature, and Indian financial year (April–March) projection window."
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Field label="Report Title" required className="md:col-span-2">
            <input
              type="text"
              value={project.title}
              onChange={(e) => onChange({ ...project, title: e.target.value })}
              className={inputCls}
              placeholder="e.g., Bank Loan Project Report — Proposed Expansion Unit"
            />
          </Field>

          <Field label="Business / Enterprise Name" required>
            <input
              type="text"
              value={project.business.name}
              onChange={(e) =>
                onChange({ ...project, business: { ...project.business, name: e.target.value } })
              }
              className={inputCls}
            />
          </Field>

          <Field label="Report Status">
            <select
              value={project.status}
              onChange={(e) => onChange({ ...project, status: e.target.value as ReportStatus })}
              className={inputCls}
            >
              <option value="DRAFT">Draft</option>
              <option value="IN_REVIEW">In Review</option>
              <option value="COMPLETED">Completed</option>
            </select>
          </Field>

          <Field label="Business Category Template" hint="Changing the category updates sector fields and default expense heads.">
            <select
              value={project.businessCategory}
              onChange={(e) => handleCategoryChange(e.target.value as BusinessCategory)}
              className={inputCls}
            >
              {ALL_BUSINESS_CATEGORIES.map((tpl) => (
                <option key={tpl.category} value={tpl.category}>
                  {tpl.label}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Constitution of Business">
            <select
              value={project.constitution}
              onChange={(e) => {
                const c = e.target.value as ConstitutionType;
                onChange({ ...project, constitution: c, business: { ...project.business, constitution: c } });
              }}
              className={inputCls}
            >
              {Object.entries(CONSTITUTION_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Project Location (City, District, State)" className="md:col-span-2">
            <input
              type="text"
              value={project.projectLocation}
              onChange={(e) => onChange({ ...project, projectLocation: e.target.value })}
              className={inputCls}
              placeholder="e.g., GIDC Vatva, Ahmedabad, Gujarat"
            />
          </Field>

          <Field
            label="First Projection Financial Year (April–March)"
            hint={`${formatFYLabel(project.firstProjectionYear)} runs 1 April ${project.firstProjectionYear} to 31 March ${project.firstProjectionYear + 1}`}
          >
            <select
              value={project.firstProjectionYear}
              onChange={(e) => onChange({ ...project, firstProjectionYear: Number(e.target.value) })}
              className={inputCls}
            >
              {Array.from({ length: 12 }, (_, i) => 2023 + i).map((yr) => (
                <option key={yr} value={yr}>
                  {formatFYLabel(yr)}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Projection Period (Years)" hint="Standard bank appraisal period is 5 financial years.">
            <input
              type="number"
              min={1}
              max={10}
              value={project.projectionYears}
              onChange={(e) => resizeYears(Number(e.target.value) || 5)}
              className={numInputCls}
            />
          </Field>
        </div>

        <div className="mt-5 border-t border-[#E2E6EC] pt-4">
          <p className="text-xs font-medium text-[#334155]">Nature of Proposal (select all applicable)</p>
          <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {(Object.entries(PROPOSAL_NATURE_LABELS) as Array<[ProposalNature, string]>).map(([key, label]) => {
              const checked = project.proposalNatures.includes(key);
              return (
                <label
                  key={key}
                  className={`flex cursor-pointer items-center gap-2 rounded border px-3 py-2 text-xs font-medium transition-colors ${
                    checked
                      ? 'border-[#1B4332] bg-[#ECF3EF] text-[#111B2B]'
                      : 'border-[#E2E6EC] bg-white text-[#475569] hover:bg-[#F9FAFB]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleNature(key)}
                    className="h-3.5 w-3.5 accent-[#1B4332]"
                  />
                  <span>{label}</span>
                </label>
              );
            })}
          </div>
        </div>

        <div className="mt-5 border-t border-[#E2E6EC] pt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          {!isExisting ? (
            <>
              <Field label="Proposed Commencement Date">
                <input
                  type="date"
                  value={project.background.proposedCommencementDate}
                  onChange={(e) =>
                    onChange({
                      ...project,
                      background: { ...project.background, proposedCommencementDate: e.target.value },
                    })
                  }
                  className={inputCls}
                />
              </Field>
              <Field label="Expected Date of Commercial Operations (DCCO)">
                <input
                  type="date"
                  value={project.background.commercialOperationsDate}
                  onChange={(e) =>
                    onChange({
                      ...project,
                      background: { ...project.background, commercialOperationsDate: e.target.value },
                    })
                  }
                  className={inputCls}
                />
              </Field>
            </>
          ) : (
            <>
              <Field label="Original Commencement Date">
                <input
                  type="date"
                  value={project.background.originalCommencementDate}
                  onChange={(e) =>
                    onChange({
                      ...project,
                      background: { ...project.background, originalCommencementDate: e.target.value },
                    })
                  }
                  className={inputCls}
                />
              </Field>
              <Field label="Years in Operation">
                <input
                  type="number"
                  min={0}
                  value={project.background.yearsOfOperation}
                  onChange={(e) =>
                    onChange({
                      ...project,
                      background: { ...project.background, yearsOfOperation: parseNum(e.target.value) },
                    })
                  }
                  className={numInputCls}
                />
              </Field>
            </>
          )}
        </div>
      </Panel>
    </div>
  );
}

export function BusinessInfoStep({ project, onChange, onNotify }: StepProps) {
  const b = project.business;
  const [docCategory, setDocCategory] = useState('PAN');
  const [uploading, setUploading] = useState(false);

  const setB = (patch: Partial<ProjectReportData['business']>) =>
    onChange({ ...project, business: { ...b, ...patch } });

  const addLocation = () => {
    setB({
      locations: [
        ...b.locations,
        {
          id: `loc_${Date.now()}`,
          label: `Branch / Unit ${b.locations.length + 1}`,
          address: '',
          district: '',
          state: '',
          pinCode: '',
          ownershipStatus: 'RENTED',
        },
      ],
    });
  };

  const handleDocUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const saved = await api.uploadDocument(project.id, { fileName: file.name, docCategory, dataUrl });
      onChange({ ...project, documents: [saved, ...project.documents] });
      onNotify?.(`Uploaded "${saved.fileName}".`, 'ok');
    } catch (err) {
      onNotify?.(err instanceof Error ? err.message : 'Upload failed', 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleDocDelete = async (docId: string) => {
    try {
      await api.deleteDocument(project.id, docId);
      onChange({ ...project, documents: project.documents.filter((d) => d.id !== docId) });
      onNotify?.('Document removed.', 'ok');
    } catch (err) {
      onNotify?.(err instanceof Error ? err.message : 'Delete failed', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <Panel title="Enterprise Profile" description="Registrations (PAN, GSTIN, Udyam) are optional and displayed only when entered.">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Field label="Name of Enterprise" required>
            <input type="text" value={b.name} onChange={(e) => setB({ name: e.target.value })} className={inputCls} />
          </Field>
          <Field label="Trade Name (if different)">
            <input type="text" value={b.tradeName} onChange={(e) => setB({ tradeName: e.target.value })} className={inputCls} />
          </Field>
          <Field label="Date of Establishment">
            <input type="date" value={b.establishmentDate} onChange={(e) => setB({ establishmentDate: e.target.value })} className={inputCls} />
          </Field>
          <Field label="Registered Office Address" className="md:col-span-2">
            <input type="text" value={b.registeredAddress} onChange={(e) => setB({ registeredAddress: e.target.value })} className={inputCls} />
          </Field>
          <Field label="Factory / Business Premises Address">
            <input type="text" value={b.premisesAddress} onChange={(e) => setB({ premisesAddress: e.target.value })} className={inputCls} />
          </Field>
          <Field label="District">
            <input type="text" value={b.district} onChange={(e) => setB({ district: e.target.value })} className={inputCls} />
          </Field>
          <Field label="State">
            <input type="text" value={b.state} onChange={(e) => setB({ state: e.target.value })} className={inputCls} />
          </Field>
          <Field label="PIN Code">
            <input type="text" value={b.pinCode} onChange={(e) => setB({ pinCode: e.target.value })} className={inputCls} maxLength={6} />
          </Field>
          <Field label="Contact Number">
            <input type="text" value={b.phone} onChange={(e) => setB({ phone: e.target.value })} className={inputCls} />
          </Field>
          <Field label="Email">
            <input type="email" value={b.email} onChange={(e) => setB({ email: e.target.value })} className={inputCls} />
          </Field>
          <Field label="Website (optional)">
            <input type="text" value={b.website} onChange={(e) => setB({ website: e.target.value })} className={inputCls} />
          </Field>
          <Field label="PAN (optional)">
            <input type="text" value={b.pan} onChange={(e) => setB({ pan: e.target.value.toUpperCase() })} className={`${inputCls} font-mono`} maxLength={10} />
          </Field>
          <Field label="GSTIN (optional)">
            <input type="text" value={b.gstin} onChange={(e) => setB({ gstin: e.target.value.toUpperCase() })} className={`${inputCls} font-mono`} maxLength={15} />
          </Field>
          <Field label="Udyam Registration No. (optional)">
            <input type="text" value={b.udyamNumber} onChange={(e) => setB({ udyamNumber: e.target.value.toUpperCase() })} className={`${inputCls} font-mono`} />
          </Field>
          <Field label="Nature of Activity" className="md:col-span-2">
            <input type="text" value={b.natureOfActivity} onChange={(e) => setB({ natureOfActivity: e.target.value })} className={inputCls} />
          </Field>
          <Field label="NIC Code (if known)">
            <input type="text" value={b.nicCode} onChange={(e) => setB({ nicCode: e.target.value })} className={`${inputCls} font-mono`} />
          </Field>
        </div>
      </Panel>

      <Panel
        title="Additional Business Locations"
        description="Optional branch offices, godowns, or factory units."
        actions={
          <button type="button" onClick={addLocation} className={btnSecondary}>
            <Plus className="h-3.5 w-3.5" /> Add Location
          </button>
        }
      >
        {b.locations.length === 0 ? (
          <p className="text-xs text-[#64748B]">No additional locations added.</p>
        ) : (
          <div className="space-y-3">
            {b.locations.map((loc, idx) => (
              <div key={loc.id} className="grid grid-cols-1 gap-3 border-b border-[#E2E6EC] pb-3 md:grid-cols-6">
                <Field label="Unit Label" className="md:col-span-1">
                  <input
                    className={inputCls}
                    value={loc.label}
                    onChange={(e) => {
                      const next = [...b.locations];
                      next[idx] = { ...loc, label: e.target.value };
                      setB({ locations: next });
                    }}
                  />
                </Field>
                <Field label="Address" className="md:col-span-2">
                  <input
                    className={inputCls}
                    value={loc.address}
                    onChange={(e) => {
                      const next = [...b.locations];
                      next[idx] = { ...loc, address: e.target.value };
                      setB({ locations: next });
                    }}
                  />
                </Field>
                <Field label="District / State">
                  <input
                    className={inputCls}
                    value={loc.district}
                    placeholder="District"
                    onChange={(e) => {
                      const next = [...b.locations];
                      next[idx] = { ...loc, district: e.target.value };
                      setB({ locations: next });
                    }}
                  />
                </Field>
                <Field label="Status">
                  <select
                    className={inputCls}
                    value={loc.ownershipStatus}
                    onChange={(e) => {
                      const next = [...b.locations];
                      next[idx] = { ...loc, ownershipStatus: e.target.value as typeof loc.ownershipStatus };
                      setB({ locations: next });
                    }}
                  >
                    <option value="OWNED">Owned</option>
                    <option value="LEASED">Leased</option>
                    <option value="RENTED">Rented</option>
                    <option value="PROPOSED">Proposed</option>
                  </select>
                </Field>
                <div className="flex items-end">
                  <button
                    type="button"
                    aria-label={`Remove location ${loc.label}`}
                    onClick={() => setB({ locations: b.locations.filter((x) => x.id !== loc.id) })}
                    className={btnDanger}
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Panel>

      <Panel
        title="Supporting Documents"
        description="Optional local attachments (max 5 MB each; PDF, PNG, JPG, CSV, XLSX, DOCX, TXT). Files stay strictly on this computer."
      >
        <div className="flex flex-wrap items-center gap-3">
          <select value={docCategory} onChange={(e) => setDocCategory(e.target.value)} className={`${inputCls} max-w-[220px]`}>
            <option>PAN</option>
            <option>GST Registration</option>
            <option>Udyam Registration</option>
            <option>Incorporation Certificate</option>
            <option>Partnership Deed</option>
            <option>Rent Agreement</option>
            <option>Other Registration</option>
          </select>
          <label className={`${btnSecondary} cursor-pointer`}>
            <Upload className="h-3.5 w-3.5" />
            <span>{uploading ? 'Uploading...' : 'Attach Document'}</span>
            <input type="file" className="hidden" onChange={handleDocUpload} disabled={uploading} accept=".pdf,.png,.jpg,.jpeg,.csv,.xlsx,.xls,.doc,.docx,.txt" />
          </label>
        </div>

        {project.documents.length > 0 && (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E2E6EC] text-[#64748B]">
                <tr>
                  <th className="py-2 pr-3 font-medium">File</th>
                  <th className="py-2 pr-3 font-medium">Category</th>
                  <th className="py-2 pr-3 font-medium text-right">Size</th>
                  <th className="py-2 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E6EC]">
                {project.documents.map((d) => (
                  <tr key={d.id}>
                    <td className="py-2 pr-3 font-medium text-[#111B2B]">
                      <a
                        href={`/api/uploads/${encodeURIComponent(d.storedName)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-[#1B4332] hover:underline"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        {d.fileName}
                      </a>
                    </td>
                    <td className="py-2 pr-3 text-[#475569]">{d.docCategory}</td>
                    <td className="py-2 pr-3 text-right font-mono tabular-nums text-[#64748B]">
                      {(d.fileSize / 1024).toFixed(1)} KB
                    </td>
                    <td className="py-2 text-right">
                      <button type="button" onClick={() => handleDocDelete(d.id)} className={btnDanger}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}

export function PromotersStep({ project, onChange }: StepProps) {
  const promoters = project.business.promoters;

  const addPromoter = () => {
    onChange({
      ...project,
      business: {
        ...project.business,
        promoters: [
          ...promoters,
          {
            id: `pr_${Date.now()}`,
            name: '',
            designation: 'Proprietor / Partner / Director',
            residentialAddress: '',
            educationalQualification: '',
            professionalQualification: '',
            workExperience: '',
            relevantBusinessExperience: '',
            existingBusinessInterests: '',
            netWorth: 0,
            capitalContribution: 0,
            ownershipPercentage: 0,
            profileNarrative: '',
            includeInReport: true,
          },
        ],
      },
    });
  };

  const updatePromoter = (idx: number, patch: Partial<(typeof promoters)[number]>) => {
    const next = [...promoters];
    next[idx] = { ...next[idx], ...patch };
    onChange({ ...project, business: { ...project.business, promoters: next } });
  };

  const totalShare = promoters.reduce((s, p) => s + (Number(p.ownershipPercentage) || 0), 0);
  const totalContrib = promoters.reduce((s, p) => s + (Number(p.capitalContribution) || 0), 0);

  return (
    <Panel
      title="Promoter, Partner & Director Information"
      description="Sensitive residential details are never unnecessarily exposed in summary tables unless included in the promoter profile."
      actions={
        <button type="button" onClick={addPromoter} className={btnPrimary}>
          <Plus className="h-3.5 w-3.5" /> Add Promoter
        </button>
      }
    >
      {promoters.length === 0 ? (
        <div className="py-8 text-center">
          <p className="text-sm text-[#475569]">No promoters, partners, or directors added yet.</p>
          <button type="button" onClick={addPromoter} className={`${btnSecondary} mt-3`}>
            Add First Promoter
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-6 border-b border-[#E2E6EC] pb-3 text-xs text-[#475569]">
            <span>
              Total Capital Contribution:{' '}
              <strong className="font-mono tabular-nums text-[#111B2B]">
                ₹{totalContrib.toLocaleString('en-IN')}
              </strong>
            </span>
            <span>
              Combined Ownership:{' '}
              <strong className={`font-mono tabular-nums ${Math.abs(totalShare - 100) <= 0.1 ? 'text-[#15803D]' : 'text-[#B45309]'}`}>
                {totalShare.toFixed(1)}%
              </strong>
            </span>
          </div>

          {promoters.map((p, idx) => (
            <div key={p.id} className="border-b border-[#E2E6EC] pb-6 last:border-b-0 last:pb-0">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-semibold text-[#111B2B]">
                  {idx + 1}. {p.name || 'Unnamed Promoter'}
                </h4>
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-1.5 text-xs text-[#475569]">
                    <input
                      type="checkbox"
                      checked={p.includeInReport !== false}
                      onChange={(e) => updatePromoter(idx, { includeInReport: e.target.checked })}
                      className="h-3.5 w-3.5 accent-[#1B4332]"
                    />
                    Include in Report
                  </label>
                  <button
                    type="button"
                    aria-label={`Remove promoter ${p.name || idx + 1}`}
                    onClick={() =>
                      onChange({
                        ...project,
                        business: {
                          ...project.business,
                          promoters: promoters.filter((x) => x.id !== p.id),
                        },
                      })
                    }
                    className={btnDanger}
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Remove
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                <Field label="Full Name" required>
                  <input className={inputCls} value={p.name} onChange={(e) => updatePromoter(idx, { name: e.target.value })} />
                </Field>
                <Field label="Designation">
                  <input className={inputCls} value={p.designation} onChange={(e) => updatePromoter(idx, { designation: e.target.value })} />
                </Field>
                <Field label="Ownership Share (%)">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step="0.1"
                    className={numInputCls}
                    value={p.ownershipPercentage}
                    onChange={(e) => updatePromoter(idx, { ownershipPercentage: parseNum(e.target.value) })}
                  />
                </Field>
                <Field label="Educational Qualification">
                  <input className={inputCls} value={p.educationalQualification} onChange={(e) => updatePromoter(idx, { educationalQualification: e.target.value })} />
                </Field>
                <Field label="Professional Qualification">
                  <input className={inputCls} value={p.professionalQualification} onChange={(e) => updatePromoter(idx, { professionalQualification: e.target.value })} />
                </Field>
                <Field label="Capital Contribution (₹)">
                  <input
                    type="number"
                    min={0}
                    className={numInputCls}
                    value={p.capitalContribution}
                    onChange={(e) => updatePromoter(idx, { capitalContribution: parseNum(e.target.value) })}
                  />
                </Field>
                <Field label="Work Experience">
                  <input className={inputCls} value={p.workExperience} onChange={(e) => updatePromoter(idx, { workExperience: e.target.value })} />
                </Field>
                <Field label="Relevant Business Experience">
                  <input className={inputCls} value={p.relevantBusinessExperience} onChange={(e) => updatePromoter(idx, { relevantBusinessExperience: e.target.value })} />
                </Field>
                <Field label="Declared Net Worth (₹, optional)">
                  <input
                    type="number"
                    min={0}
                    className={numInputCls}
                    value={p.netWorth}
                    onChange={(e) => updatePromoter(idx, { netWorth: parseNum(e.target.value) })}
                  />
                </Field>
                <Field label="Existing Business Interests" className="md:col-span-2">
                  <input className={inputCls} value={p.existingBusinessInterests} onChange={(e) => updatePromoter(idx, { existingBusinessInterests: e.target.value })} />
                </Field>
                <Field label="Residential Address (internal record)">
                  <input className={inputCls} value={p.residentialAddress} onChange={(e) => updatePromoter(idx, { residentialAddress: e.target.value })} />
                </Field>
                <Field label="Promoter Profile Narrative" className="md:col-span-3">
                  <textarea
                    rows={2}
                    className={inputCls}
                    value={p.profileNarrative}
                    onChange={(e) => updatePromoter(idx, { profileNarrative: e.target.value })}
                  />
                </Field>
              </div>
            </div>
          ))}
        </div>
      )}
    </Panel>
  );
}

export function ExistingBusinessStep({ project, onChange }: StepProps) {
  const bg = project.background;
  const setBg = (patch: Partial<typeof bg>) => onChange({ ...project, background: { ...bg, ...patch } });
  return (
    <Panel title="Existing Business Details" description="Track record, operational background, and rationale for seeking bank finance.">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Field label="History of Operations" className="md:col-span-2">
          <textarea rows={3} className={inputCls} value={bg.historyNarrative} onChange={(e) => setBg({ historyNarrative: e.target.value })} />
        </Field>
        <Field label="Existing Products / Services">
          <textarea rows={2} className={inputCls} value={bg.existingProductsServices} onChange={(e) => setBg({ existingProductsServices: e.target.value })} />
        </Field>
        <Field label="Existing Customer Base">
          <textarea rows={2} className={inputCls} value={bg.existingCustomerBase} onChange={(e) => setBg({ existingCustomerBase: e.target.value })} />
        </Field>
        <Field label="Existing Infrastructure">
          <textarea rows={2} className={inputCls} value={bg.existingInfrastructure} onChange={(e) => setBg({ existingInfrastructure: e.target.value })} />
        </Field>
        <Field label="Existing Turnover Summary">
          <textarea rows={2} className={inputCls} value={bg.existingTurnoverSummary} onChange={(e) => setBg({ existingTurnoverSummary: e.target.value })} />
        </Field>
        <Field label="Reason for Seeking Finance" className="md:col-span-2">
          <textarea rows={2} className={inputCls} value={bg.reasonForFinance} onChange={(e) => setBg({ reasonForFinance: e.target.value })} />
        </Field>
      </div>
    </Panel>
  );
}

export function ProposedProjectStep({ project, onChange }: StepProps) {
  const bg = project.background;
  const tech = project.technical;
  const tpl = SECTOR_TEMPLATES[project.businessCategory];
  const setBg = (patch: Partial<typeof bg>) => onChange({ ...project, background: { ...bg, ...patch } });
  const setTech = (patch: Partial<typeof tech>) => onChange({ ...project, technical: { ...tech, ...patch } });

  return (
    <div className="space-y-5">
      <Panel
        title="Proposed Business & Project Details"
        description={`Template: ${tpl.label}. Enter applicant-verified details; the application does not invent market claims or industry statistics.`}
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Field label="Description of Proposed Activity" className="md:col-span-2">
            <textarea rows={3} className={inputCls} value={tech.descriptionOfActivity} onChange={(e) => setTech({ descriptionOfActivity: e.target.value })} />
          </Field>
          <Field label="Business Opportunity / Background">
            <textarea rows={2} className={inputCls} value={bg.businessOpportunity} onChange={(e) => setBg({ businessOpportunity: e.target.value })} />
          </Field>
          <Field label="Project Objectives">
            <textarea rows={2} className={inputCls} value={bg.projectObjectives} onChange={(e) => setBg({ projectObjectives: e.target.value })} />
          </Field>
          <Field label="Products / Services Offered">
            <textarea rows={2} className={inputCls} value={tech.productsOrServicesSummary} onChange={(e) => setTech({ productsOrServicesSummary: e.target.value })} />
          </Field>
          <Field label="Target Customers">
            <textarea rows={2} className={inputCls} value={tech.targetCustomers} onChange={(e) => setTech({ targetCustomers: e.target.value })} />
          </Field>
          <Field label="Target Geographical Market">
            <input className={inputCls} value={tech.targetGeographicalMarket} onChange={(e) => setTech({ targetGeographicalMarket: e.target.value })} />
          </Field>
          <Field label="Sales Channels">
            <input className={inputCls} value={tech.salesChannels} onChange={(e) => setTech({ salesChannels: e.target.value })} />
          </Field>
          <Field label="Marketing Strategy" className="md:col-span-2">
            <textarea rows={2} className={inputCls} value={tech.marketingStrategy} onChange={(e) => setTech({ marketingStrategy: e.target.value })} />
          </Field>
          <Field label="Existing Competition">
            <textarea rows={2} className={inputCls} value={tech.existingCompetition} onChange={(e) => setTech({ existingCompetition: e.target.value })} />
          </Field>
          <Field label="Competitive Advantages">
            <textarea rows={2} className={inputCls} value={tech.competitiveAdvantages} onChange={(e) => setTech({ competitiveAdvantages: e.target.value })} />
          </Field>
          <Field label="Expected Demand (user assessment)">
            <textarea rows={2} className={inputCls} value={tech.expectedDemand} onChange={(e) => setTech({ expectedDemand: e.target.value })} />
          </Field>
          <Field label="Availability of Raw Materials / Inputs">
            <textarea rows={2} className={inputCls} value={tech.rawMaterialAvailability} onChange={(e) => setTech({ rawMaterialAvailability: e.target.value })} />
          </Field>
        </div>
      </Panel>
    </div>
  );
}
