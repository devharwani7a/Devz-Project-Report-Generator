import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Download, Plus, Printer, Trash2 } from 'lucide-react';
import type {
  AppSettings,
  NarrativeChapter,
  ProjectReportData,
  ProjectionOutput,
  ValidationResult,
} from '../../../lib/types';
import { formatDSCR, formatINR, formatPercent, getScaleLabel } from '../../../lib/formatting/indian';
import { CONSTITUTION_LABELS, PROPOSAL_NATURE_LABELS, SECTOR_TEMPLATES } from '../../../lib/templates/sectors';
import { InlineNotice, Panel, btnDanger, btnPrimary, btnSecondary, inputCls } from '../ui/Controls';

export function ReviewAndValidationStep({
  project,
  validation,
  onChange,
  onJumpToStep,
}: {
  project: ProjectReportData;
  validation: ValidationResult;
  onChange: (next: ProjectReportData) => void;
  onJumpToStep: (stepKey: string) => void;
}) {
  const [selectedChapterId, setSelectedChapterId] = useState<string>(project.narratives[0]?.id || '');
  const chapters = [...project.narratives].sort((a, b) => a.sortOrder - b.sortOrder);
  const selected = chapters.find((c) => c.id === selectedChapterId) || chapters[0];

  const moveChapter = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= chapters.length) return;
    const next = [...chapters];
    const [item] = next.splice(idx, 1);
    next.splice(target, 0, item);
    onChange({
      ...project,
      narratives: next.map((c, i) => ({ ...c, sortOrder: i })),
    });
  };

  const addChapter = () => {
    const ch: NarrativeChapter = {
      id: `ch_custom_${Date.now()}`,
      sectionKey: `custom_${Date.now()}`,
      title: 'Additional Chapter',
      content: 'Enter chapter content here.',
      sortOrder: chapters.length,
      included: true,
      isOptional: true,
      customTable: null,
    };
    onChange({ ...project, narratives: [...chapters, ch] });
    setSelectedChapterId(ch.id);
  };

  const updateChapter = (id: string, patch: Partial<NarrativeChapter>) => {
    onChange({
      ...project,
      narratives: chapters.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    });
  };

  const removeChapter = (id: string) => {
    const next = chapters.filter((c) => c.id !== id).map((c, i) => ({ ...c, sortOrder: i }));
    onChange({ ...project, narratives: next });
    if (selectedChapterId === id) setSelectedChapterId(next[0]?.id || '');
  };

  return (
    <div className="space-y-5">
      <Panel
        title="Validation Summary & Report Completeness"
        description={`${validation.completedSections} of ${validation.totalSections} essential sections completed (${validation.completenessPercent}%).`}
      >
        <div className="mb-4 h-2 w-full overflow-hidden rounded-sm bg-[#E2E6EC]">
          <div
            className="h-full bg-[#1B4332] transition-all"
            style={{ width: `${validation.completenessPercent}%` }}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div>
            <h4 className="text-xs font-semibold text-[#B91C1C]">
              Errors ({validation.errors.length}) — Must resolve
            </h4>
            {validation.errors.length === 0 ? (
              <p className="mt-2 text-xs text-[#15803D]">No critical financial or setup errors detected.</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {validation.errors.map((e) => (
                  <li key={e.id} className="rounded border border-[#FECACA] bg-[#FEF2F2] p-2.5 text-xs">
                    <p className="font-semibold text-[#7F1D1D]">{e.title}</p>
                    <p className="mt-0.5 text-[#991B1B]">{e.detail}</p>
                    <button
                      type="button"
                      onClick={() => onJumpToStep(e.stepKey)}
                      className="mt-1.5 text-[11px] font-semibold text-[#7F1D1D] underline"
                    >
                      Go to {e.section}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <h4 className="text-xs font-semibold text-[#B45309]">
              Warnings ({validation.warnings.length}) — Review before export
            </h4>
            {validation.warnings.length === 0 ? (
              <p className="mt-2 text-xs text-[#15803D]">No warnings flagged.</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {validation.warnings.map((w) => (
                  <li key={w.id} className="rounded border border-[#FDE68A] bg-[#FFFBEB] p-2.5 text-xs">
                    <p className="font-semibold text-[#78350F]">{w.title}</p>
                    <p className="mt-0.5 text-[#92400E]">{w.detail}</p>
                    <button
                      type="button"
                      onClick={() => onJumpToStep(w.stepKey)}
                      className="mt-1.5 text-[11px] font-semibold text-[#78350F] underline"
                    >
                      Review {w.section}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <h4 className="text-xs font-semibold text-[#334155]">
              Recommendations ({validation.recommendations.length}) — Optional
            </h4>
            {validation.recommendations.length === 0 ? (
              <p className="mt-2 text-xs text-[#64748B]">All recommended checks completed.</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {validation.recommendations.map((r) => (
                  <li key={r.id} className="rounded border border-[#E2E6EC] bg-[#F8FAFC] p-2.5 text-xs">
                    <p className="font-semibold text-[#111B2B]">{r.title}</p>
                    <p className="mt-0.5 text-[#475569]">{r.detail}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </Panel>

      <Panel
        title="Editable Report Narrative & Chapters"
        description="Reorder, add, include/exclude, or edit chapters. Financial tables link automatically to the deterministic calculation engine."
        actions={
          <button type="button" onClick={addChapter} className={btnSecondary}>
            <Plus className="h-3.5 w-3.5" /> Add Chapter
          </button>
        }
      >
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="space-y-1 border-r border-[#E2E6EC] pr-3 lg:col-span-4">
            {chapters.map((ch, idx) => (
              <div
                key={ch.id}
                className={`flex items-center justify-between gap-1 rounded px-2 py-1.5 text-xs ${
                  selected?.id === ch.id ? 'bg-[#ECF3EF] font-semibold text-[#111B2B]' : 'hover:bg-[#F8FAFC] text-[#475569]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedChapterId(ch.id)}
                  className="flex flex-1 items-center gap-2 text-left truncate"
                >
                  <span className="font-mono text-[10px] text-[#64748B]">{idx + 1}.</span>
                  <span className={`truncate ${ch.included ? '' : 'line-through opacity-60'}`}>{ch.title}</span>
                </button>
                <div className="flex shrink-0 items-center">
                  <button type="button" aria-label={`Move ${ch.title} up`} onClick={() => moveChapter(idx, -1)} className="p-0.5 hover:text-[#111B2B]">
                    <ArrowUp className="h-3 w-3" />
                  </button>
                  <button type="button" aria-label={`Move ${ch.title} down`} onClick={() => moveChapter(idx, 1)} className="p-0.5 hover:text-[#111B2B]">
                    <ArrowDown className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-8">
            {selected ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <input
                    className={`${inputCls} max-w-md font-semibold`}
                    value={selected.title}
                    onChange={(e) => updateChapter(selected.id, { title: e.target.value })}
                  />
                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-1.5 text-xs text-[#334155]">
                      <input
                        type="checkbox"
                        className="h-3.5 w-3.5 accent-[#1B4332]"
                        checked={selected.included}
                        onChange={(e) => updateChapter(selected.id, { included: e.target.checked })}
                      />
                      Include in Report
                    </label>
                    {selected.isOptional && (
                      <button type="button" onClick={() => removeChapter(selected.id)} className={btnDanger}>
                        <Trash2 className="h-3.5 w-3.5" /> Remove
                      </button>
                    )}
                  </div>
                </div>
                <textarea
                  rows={10}
                  className={`${inputCls} leading-relaxed`}
                  value={selected.content}
                  onChange={(e) => updateChapter(selected.id, { content: e.target.value })}
                />
                <p className="text-[11px] text-[#64748B]">
                  Predefined paragraphs contain editable prompts inside square brackets. Replace them with verified applicant facts before issuing the report.
                </p>
              </div>
            ) : (
              <p className="text-xs text-[#64748B]">Select a chapter to edit.</p>
            )}
          </div>
        </div>
      </Panel>
    </div>
  );
}

export function GenerateReportStep({
  project,
  output,
  settings,
  validation,
  onSaveBeforeExport,
}: {
  project: ProjectReportData;
  output: ProjectionOutput;
  settings: AppSettings;
  validation: ValidationResult;
  onSaveBeforeExport: () => Promise<void>;
}) {
  const [downloading, setDownloading] = useState<'pdf' | 'excel' | 'word' | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const scale = settings.defaultCurrencyScale || 'LAKHS';
  const scaleLabel = getScaleLabel(scale);
  const money = (v: number) => formatINR(v, { scale, showParensForNegative: true });

  const handleDownload = async (format: 'pdf' | 'excel' | 'word') => {
    setErrorMsg(null);
    setDownloading(format);
    try {
      await onSaveBeforeExport();
      const res = await fetch(`/api/projects/${encodeURIComponent(project.id)}/export/${format}`);
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || `Failed to export ${format.toUpperCase()}`);
      }
      const blob = await res.blob();
      const ext = format === 'excel' ? 'xlsx' : format === 'word' ? 'docx' : 'pdf';
      const cd = res.headers.get('Content-Disposition') || '';
      const match = /filename="([^"]+)"/.exec(cd);
      const filename = match ? match[1] : `Project_Report.${ext}`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Export failed');
    } finally {
      setDownloading(null);
    }
  };

  const activeChapters = [...project.narratives].filter((c) => c.included).sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <div className="space-y-5">
      <div className="no-print space-y-4">
        {validation.errors.length > 0 && (
          <InlineNotice
            kind="error"
            title={`${validation.errors.length} unresolved financial/setup error(s) present`}
          >
            You may inspect the draft exports below, but resolve all critical errors (such as Project Cost / Means mismatch or Balance Sheet imbalances) before submitting to a bank.
          </InlineNotice>
        )}
        {errorMsg && <InlineNotice kind="error" title={errorMsg} />}

        <Panel
          title="Download Bank-Submission Report"
          description="All three formats are generated deterministically from the exact same saved SQLite project data and calculation engine."
        >
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => handleDownload('pdf')}
              disabled={downloading !== null}
              className={btnPrimary}
            >
              <Download className="h-3.5 w-3.5" />
              {downloading === 'pdf' ? 'Generating PDF...' : 'Download PDF (A4)'}
            </button>
            <button
              type="button"
              onClick={() => handleDownload('excel')}
              disabled={downloading !== null}
              className={btnSecondary}
            >
              <Download className="h-3.5 w-3.5" />
              {downloading === 'excel' ? 'Generating Excel...' : 'Download Excel (.xlsx)'}
            </button>
            <button
              type="button"
              onClick={() => handleDownload('word')}
              disabled={downloading !== null}
              className={btnSecondary}
            >
              <Download className="h-3.5 w-3.5" />
              {downloading === 'word' ? 'Generating Word...' : 'Download Word (.docx)'}
            </button>
            <button type="button" onClick={() => window.print()} className={btnSecondary}>
              <Printer className="h-3.5 w-3.5" /> Print Preview
            </button>
          </div>
          <p className="mt-3 text-xs text-[#64748B]">
            Excel workbook includes 12 worksheets with live SUM, subtotal, reconciliation, and DSCR formulas. Word (.docx) is fully editable. PDF includes A4 cover page, table of contents, page numbering, and consultant branding.
          </p>
        </Panel>
      </div>

      {/* Live A4-styled document preview */}
      <div className="print-sheet mx-auto max-w-[820px] rounded border border-[#CBD5E1] bg-white p-10 text-[#111B2B]">
        <div className="border-t-4 border-[#1B4332] pt-6">
          {settings.logoFilename && (
            <img
              src={`/api/uploads/${encodeURIComponent(settings.logoFilename)}`}
              alt={settings.firmName || 'Firm Logo'}
              referrerPolicy="no-referrer"
              className="mb-6 max-h-14 w-auto object-contain"
            />
          )}
          <p className="text-xs font-semibold tracking-widest text-[#1B4332] uppercase">
            {settings.coverSubtitle || 'Bank Loan Project Report'}
          </p>
          <h2 className="mt-3 font-serif text-3xl font-bold text-[#111B2B]">{project.title}</h2>
          <p className="mt-1 text-lg text-[#475569]">{project.business.name}</p>

          <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-2 border-y border-[#E2E6EC] py-4 text-xs">
            <div><dt className="text-[#64748B]">Constitution</dt><dd className="font-medium">{CONSTITUTION_LABELS[project.constitution]}</dd></div>
            <div><dt className="text-[#64748B]">Sector</dt><dd className="font-medium">{SECTOR_TEMPLATES[project.businessCategory].label}</dd></div>
            <div><dt className="text-[#64748B]">Proposal</dt><dd className="font-medium">{project.proposalNatures.map((n) => PROPOSAL_NATURE_LABELS[n]).join(', ')}</dd></div>
            <div><dt className="text-[#64748B]">Location</dt><dd className="font-medium">{project.projectLocation || '—'}</dd></div>
            <div><dt className="text-[#64748B]">Projection Period</dt><dd className="font-medium">{output.fyLabels[0]} to {output.fyLabels[output.fyLabels.length - 1]}</dd></div>
            <div><dt className="text-[#64748B]">Display Scale</dt><dd className="font-medium">{scaleLabel}</dd></div>
          </dl>
        </div>

        <div className="mt-8 space-y-7 text-xs leading-relaxed">
          {activeChapters.map((ch, idx) => (
            <section key={ch.id} className="space-y-2.5">
              <h3 className="border-b border-[#1B4332] pb-1 font-serif text-base font-bold text-[#1B4332]">
                {idx + 1}. {ch.title}
              </h3>
              <p className="whitespace-pre-line text-[#1E293B]">{ch.content}</p>

              {ch.sectionKey === 'promoter_background' && project.business.promoters.length > 0 && (
                <table className="w-full border-collapse border border-[#CBD5E1] text-[11px]">
                  <thead className="bg-[#111B2B] text-white">
                    <tr>
                      <th className="border border-[#CBD5E1] p-1.5 text-left">Promoter</th>
                      <th className="border border-[#CBD5E1] p-1.5 text-left">Qualification</th>
                      <th className="border border-[#CBD5E1] p-1.5 text-right">Contribution</th>
                      <th className="border border-[#CBD5E1] p-1.5 text-right">Share</th>
                    </tr>
                  </thead>
                  <tbody>
                    {project.business.promoters
                      .filter((p) => p.includeInReport !== false)
                      .map((p) => (
                        <tr key={p.id}>
                          <td className="border border-[#CBD5E1] p-1.5">{p.name} ({p.designation})</td>
                          <td className="border border-[#CBD5E1] p-1.5">{p.educationalQualification || '—'}</td>
                          <td className="border border-[#CBD5E1] p-1.5 text-right font-mono">{money(p.capitalContribution)}</td>
                          <td className="border border-[#CBD5E1] p-1.5 text-right font-mono">{formatPercent(p.ownershipPercentage, 1)}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              )}

              {ch.sectionKey === 'project_cost' && (
                <table className="w-full border-collapse border border-[#CBD5E1] text-[11px]">
                  <thead className="bg-[#111B2B] text-white">
                    <tr>
                      <th className="border border-[#CBD5E1] p-1.5 text-left">Category</th>
                      <th className="border border-[#CBD5E1] p-1.5 text-left">Particulars</th>
                      <th className="border border-[#CBD5E1] p-1.5 text-right">Amount ({scaleLabel})</th>
                    </tr>
                  </thead>
                  <tbody>
                    {project.projectCosts.map((c) => (
                      <tr key={c.id}>
                        <td className="border border-[#CBD5E1] p-1.5">{c.category.replace(/_/g, ' ')}</td>
                        <td className="border border-[#CBD5E1] p-1.5">{c.description || c.subCategory}</td>
                        <td className="border border-[#CBD5E1] p-1.5 text-right font-mono">{money(c.amount)}</td>
                      </tr>
                    ))}
                    <tr className="bg-[#ECF3EF] font-semibold">
                      <td colSpan={2} className="border border-[#CBD5E1] p-1.5">Total Project Cost</td>
                      <td className="border border-[#CBD5E1] p-1.5 text-right font-mono">{money(output.totalProjectCost)}</td>
                    </tr>
                  </tbody>
                </table>
              )}

              {ch.sectionKey === 'means_of_finance' && (
                <table className="w-full border-collapse border border-[#CBD5E1] text-[11px]">
                  <thead className="bg-[#111B2B] text-white">
                    <tr>
                      <th className="border border-[#CBD5E1] p-1.5 text-left">Source</th>
                      <th className="border border-[#CBD5E1] p-1.5 text-left">Status</th>
                      <th className="border border-[#CBD5E1] p-1.5 text-right">Amount ({scaleLabel})</th>
                    </tr>
                  </thead>
                  <tbody>
                    {project.financeSources.map((f) => (
                      <tr key={f.id}>
                        <td className="border border-[#CBD5E1] p-1.5">{f.sourceType.replace(/_/g, ' ')} — {f.description}</td>
                        <td className="border border-[#CBD5E1] p-1.5">{f.status}</td>
                        <td className="border border-[#CBD5E1] p-1.5 text-right font-mono">{money(f.amount)}</td>
                      </tr>
                    ))}
                    <tr className="bg-[#ECF3EF] font-semibold">
                      <td colSpan={2} className="border border-[#CBD5E1] p-1.5">Total Assured Means of Finance</td>
                      <td className="border border-[#CBD5E1] p-1.5 text-right font-mono">{money(output.totalAssuredMeansOfFinance)}</td>
                    </tr>
                  </tbody>
                </table>
              )}

              {ch.sectionKey === 'financial_projections' && (
                <div className="space-y-3 overflow-x-auto">
                  <p className="font-semibold">Projected Profit &amp; Loss ({scaleLabel})</p>
                  <table className="w-full border-collapse border border-[#CBD5E1] text-[11px]">
                    <thead className="bg-[#111B2B] text-white">
                      <tr>
                        <th className="border border-[#CBD5E1] p-1.5 text-left">Particulars</th>
                        {output.fyLabels.map((l) => (
                          <th key={l} className="border border-[#CBD5E1] p-1.5 text-right">{l}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      <tr><td className="border border-[#CBD5E1] p-1.5">Revenue</td>{output.projectedPL.map((y) => <td key={y.financialYear} className="border border-[#CBD5E1] p-1.5 text-right font-mono">{money(y.revenueFromOperations)}</td>)}</tr>
                      <tr><td className="border border-[#CBD5E1] p-1.5">EBITDA</td>{output.projectedPL.map((y) => <td key={y.financialYear} className="border border-[#CBD5E1] p-1.5 text-right font-mono">{money(y.ebitda)}</td>)}</tr>
                      <tr><td className="border border-[#CBD5E1] p-1.5">Depreciation</td>{output.projectedPL.map((y) => <td key={y.financialYear} className="border border-[#CBD5E1] p-1.5 text-right font-mono">{money(y.depreciation)}</td>)}</tr>
                      <tr><td className="border border-[#CBD5E1] p-1.5">Finance Costs</td>{output.projectedPL.map((y) => <td key={y.financialYear} className="border border-[#CBD5E1] p-1.5 text-right font-mono">{money(y.totalFinanceCosts)}</td>)}</tr>
                      <tr className="bg-[#ECF3EF] font-semibold"><td className="border border-[#CBD5E1] p-1.5">Profit After Tax</td>{output.projectedPL.map((y) => <td key={y.financialYear} className="border border-[#CBD5E1] p-1.5 text-right font-mono">{money(y.pat)}</td>)}</tr>
                    </tbody>
                  </table>
                </div>
              )}

              {ch.sectionKey === 'dscr_analysis' && (
                <table className="w-full border-collapse border border-[#CBD5E1] text-[11px]">
                  <thead className="bg-[#111B2B] text-white">
                    <tr>
                      <th className="border border-[#CBD5E1] p-1.5 text-left">Metric</th>
                      {output.fyLabels.map((l) => (
                        <th key={l} className="border border-[#CBD5E1] p-1.5 text-right">{l}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    <tr><td className="border border-[#CBD5E1] p-1.5">Cash Accrual Available</td>{output.dscrSchedule.map((d) => <td key={d.financialYear} className="border border-[#CBD5E1] p-1.5 text-right font-mono">{money(d.cashAccrualAvailable)}</td>)}</tr>
                    <tr><td className="border border-[#CBD5E1] p-1.5">Total Debt Service</td>{output.dscrSchedule.map((d) => <td key={d.financialYear} className="border border-[#CBD5E1] p-1.5 text-right font-mono">{money(d.totalDebtService)}</td>)}</tr>
                    <tr className="bg-[#ECF3EF] font-semibold"><td className="border border-[#CBD5E1] p-1.5">Annual DSCR (Avg: {formatDSCR(output.averageDSCR)})</td>{output.dscrSchedule.map((d) => <td key={d.financialYear} className="border border-[#CBD5E1] p-1.5 text-right font-mono">{formatDSCR(d.dscr)}</td>)}</tr>
                  </tbody>
                </table>
              )}
            </section>
          ))}
        </div>

        <div className="mt-10 rounded border border-[#CBD5E1] bg-[#F8FAFC] p-4 text-[11px] text-[#475569]">
          <p className="font-semibold text-[#111B2B]">Disclaimer &amp; Basis of Preparation</p>
          <p className="mt-1">{settings.disclaimerText}</p>
        </div>

        <div className="mt-8 flex items-end justify-between text-xs">
          <div>
            <p>For <strong>{settings.firmName || settings.consultantName || 'Preparing Professional'}</strong></p>
            <p className="mt-10 border-t border-[#111B2B] pt-1 font-medium">Signature &amp; Name</p>
            {settings.consultantName && <p className="text-[#475569]">{settings.consultantName}</p>}
            {settings.registrationDetails && <p className="text-[#64748B]">{settings.registrationDetails}</p>}
          </div>
          <p className="text-[11px] text-[#64748B]">Date: ____________________</p>
        </div>
      </div>
    </div>
  );
}
