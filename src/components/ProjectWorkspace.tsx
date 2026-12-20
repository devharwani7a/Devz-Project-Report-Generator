import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, History, Save } from 'lucide-react';
import type { AppSettings, AuditLogEntry, CurrencyScale, ProjectReportData } from '../../lib/types';
import { runFinancialEngine, validateProjectReport } from '../../lib/financial-model/engine';
import { isExistingBusinessProposal } from '../../lib/templates/sectors';
import { getScaleLabel } from '../../lib/formatting/indian';
import { api } from '../api/client';
import {
  BusinessInfoStep,
  ExistingBusinessStep,
  ProjectSetupStep,
  PromotersStep,
  ProposedProjectStep,
} from './steps/SetupAndBusinessSteps';
import { MeansOfFinanceStep, ProjectCostStep, TechnicalOperationalStep } from './steps/TechnicalAndCapitalSteps';
import { HistoricalFinancialsStep } from './steps/HistoricalFinancialsStep';
import { AssumptionsStep } from './steps/AssumptionsStep';
import { ProjectionsStep } from './steps/ProjectionsStep';
import { GenerateReportStep, ReviewAndValidationStep } from './steps/ReviewAndExportSteps';
import { DeveloperAttribution } from './DeveloperAttribution';
import { btnPrimary, btnSecondary } from './ui/Controls';

interface StepDef {
  key: string;
  label: string;
  conditionalExisting?: boolean;
}

const ALL_STEPS: StepDef[] = [
  { key: 'setup', label: 'Project Setup' },
  { key: 'business', label: 'Business Information' },
  { key: 'promoters', label: 'Promoter Information' },
  { key: 'existing', label: 'Existing Business Details', conditionalExisting: true },
  { key: 'proposed', label: 'Proposed Project' },
  { key: 'technical', label: 'Technical & Operational' },
  { key: 'cost', label: 'Project Cost' },
  { key: 'finance', label: 'Means of Finance' },
  { key: 'historical', label: 'Historical Financials', conditionalExisting: true },
  { key: 'assumptions', label: 'Financial Assumptions' },
  { key: 'projections', label: 'Financial Projections' },
  { key: 'review', label: 'Review & Validation' },
  { key: 'generate', label: 'Generate Report' },
];

export function ProjectWorkspace({
  initialProject,
  settings,
  onBack,
  onProjectSaved,
}: {
  initialProject: ProjectReportData;
  settings: AppSettings;
  onBack: () => void;
  onProjectSaved: (saved: ProjectReportData) => void;
}) {
  const [project, setProject] = useState<ProjectReportData>(initialProject);
  const [stepKey, setStepKey] = useState<string>('setup');
  const [scale, setScale] = useState<CurrencyScale>(settings.defaultCurrencyScale || 'LAKHS');
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('saved');
  const [toast, setToast] = useState<{ msg: string; kind: 'ok' | 'error' } | null>(null);
  const [auditOpen, setAuditOpen] = useState(false);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);

  const dirtyRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const projectRef = useRef(project);
  projectRef.current = project;

  const isExisting = isExistingBusinessProposal(project.proposalNatures);
  const visibleSteps = useMemo(
    () => ALL_STEPS.filter((s) => !s.conditionalExisting || isExisting),
    [isExisting]
  );

  // Keep current step valid if user toggles New <-> Existing
  useEffect(() => {
    if (!visibleSteps.some((s) => s.key === stepKey)) {
      setStepKey('setup');
    }
  }, [visibleSteps, stepKey]);

  const output = useMemo(() => runFinancialEngine(project), [project]);
  const validation = useMemo(() => validateProjectReport(project, output), [project, output]);

  const notify = (msg: string, kind: 'ok' | 'error' = 'ok') => {
    setToast({ msg, kind });
    window.setTimeout(() => setToast(null), 3500);
  };

  const persistNow = async () => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setSaveState('saving');
    try {
      const saved = await api.saveProject(projectRef.current.id, projectRef.current);
      dirtyRef.current = false;
      setSaveState('saved');
      onProjectSaved(saved);
    } catch {
      setSaveState('error');
      notify('Could not save changes to local database.', 'error');
    }
  };

  const handleChange = (next: ProjectReportData) => {
    setProject(next);
    dirtyRef.current = true;
    setSaveState('idle');
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      void persistNow();
    }, 900);
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const openAudit = async () => {
    setAuditOpen(true);
    try {
      const res = await api.getAuditLogs(project.id);
      setAuditLogs(res.logs);
    } catch {
      setAuditLogs([]);
    }
  };

  const stepIdx = visibleSteps.findIndex((s) => s.key === stepKey);
  const currentStep = visibleSteps[stepIdx] || visibleSteps[0];

  const handleBackClick = async () => {
    if (dirtyRef.current) await persistNow();
    onBack();
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F6F8]">
      {/* Sticky Workspace Header */}
      <header className="no-print sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E6EC] bg-white px-5 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={() => void handleBackClick()}
            className="inline-flex items-center gap-1 rounded border border-[#E2E6EC] px-2.5 py-1.5 text-xs font-medium text-[#334155] hover:bg-[#F8FAFC] whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back
          </button>
          <div className="min-w-0">
            <h1 className="truncate text-sm font-semibold text-[#111B2B]">{project.title || 'Untitled Project Report'}</h1>
            <p className="truncate text-xs text-[#64748B]">
              {project.business.name || 'Unnamed Business'} · {validation.completenessPercent}% complete ·{' '}
              <span className={saveState === 'error' ? 'text-[#B91C1C]' : 'text-[#475569]'}>
                {saveState === 'saving'
                  ? 'Saving...'
                  : saveState === 'error'
                    ? 'Save failed'
                    : saveState === 'saved'
                      ? 'Saved'
                      : 'Unsaved changes'}
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <label className="flex items-center gap-1.5 text-xs text-[#64748B]">
            <span className="hidden sm:inline">Display:</span>
            <select
              aria-label="Currency display scale"
              value={scale}
              onChange={(e) => setScale(e.target.value as CurrencyScale)}
              className="rounded border border-[#C9D1DC] bg-white px-2 py-1.5 text-xs font-medium text-[#111B2B]"
            >
              {(['RUPEES', 'THOUSANDS', 'LAKHS', 'CRORES'] as CurrencyScale[]).map((sc) => (
                <option key={sc} value={sc}>
                  {getScaleLabel(sc)}
                </option>
              ))}
            </select>
          </label>
          <button type="button" onClick={() => void openAudit()} className={btnSecondary} title="View override audit trail">
            <History className="h-3.5 w-3.5" /> Audit Log
          </button>
          <button type="button" onClick={() => void persistNow()} className={btnPrimary}>
            <Save className="h-3.5 w-3.5" /> Save
          </button>
        </div>
      </header>

      {toast && (
        <div
          className={`no-print border-b px-5 py-2 text-xs font-medium ${
            toast.kind === 'error'
              ? 'border-[#FECACA] bg-[#FEF2F2] text-[#7F1D1D]'
              : 'border-[#BBF7D0] bg-[#F0FDF4] text-[#14532D]'
          }`}
        >
          {toast.msg}
        </div>
      )}

      <div className="flex flex-1">
        {/* Conditional Secondary Workflow Stepper */}
        <aside className="no-print hidden w-60 shrink-0 border-r border-[#E2E6EC] bg-white lg:block">
          <div className="p-4">
            <div className="mb-3 flex items-center justify-between text-[11px] font-medium text-[#64748B]">
              <span>Workflow ({visibleSteps.length} steps)</span>
              <span className="font-mono">{validation.completenessPercent}%</span>
            </div>
            <div className="mb-4 h-1.5 w-full overflow-hidden rounded-sm bg-[#E2E6EC]">
              <div className="h-full bg-[#1B4332]" style={{ width: `${validation.completenessPercent}%` }} />
            </div>
            <nav aria-label="Report sections" className="space-y-0.5">
              {visibleSteps.map((s, idx) => {
                const active = s.key === stepKey;
                const hasError = validation.errors.some((e) => e.stepKey === s.key);
                return (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => setStepKey(s.key)}
                    className={`flex w-full items-center justify-between gap-2 rounded px-2.5 py-2 text-left text-xs transition-colors ${
                      active
                        ? 'bg-[#ECF3EF] font-semibold text-[#111B2B]'
                        : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#111B2B]'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="w-4 font-mono text-[10px] text-[#64748B]">{idx + 1}.</span>
                      <span className="truncate">{s.label}</span>
                    </span>
                    {hasError && (
                      <span className="text-[10px] font-semibold text-[#B91C1C]" aria-label="Needs attention">
                        !
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="mt-5 border-t border-[#E2E6EC] pt-3 text-[11px] text-[#64748B] space-y-1">
              <p>
                Errors: <strong className={validation.errors.length > 0 ? 'text-[#B91C1C]' : 'text-[#15803D]'}>{validation.errors.length}</strong>
              </p>
              <p>
                Warnings: <strong className={validation.warnings.length > 0 ? 'text-[#B45309]' : 'text-[#475569]'}>{validation.warnings.length}</strong>
              </p>
            </div>
          </div>
        </aside>

        {/* Main Step Viewport */}
        <main className="min-w-0 flex-1 p-5 lg:p-6">
          {/* Compact selector for narrower screens */}
          <div className="no-print mb-4 lg:hidden">
            <select
              aria-label="Select workflow section"
              value={stepKey}
              onChange={(e) => setStepKey(e.target.value)}
              className="w-full rounded border border-[#C9D1DC] bg-white px-3 py-2 text-xs font-medium"
            >
              {visibleSteps.map((s, idx) => (
                <option key={s.key} value={s.key}>
                  {idx + 1}. {s.label}
                </option>
              ))}
            </select>
          </div>

          <div className="mx-auto max-w-[1160px] space-y-5">
            {currentStep.key === 'setup' && <ProjectSetupStep project={project} onChange={handleChange} />}
            {currentStep.key === 'business' && (
              <BusinessInfoStep project={project} onChange={handleChange} onNotify={notify} />
            )}
            {currentStep.key === 'promoters' && <PromotersStep project={project} onChange={handleChange} />}
            {currentStep.key === 'existing' && <ExistingBusinessStep project={project} onChange={handleChange} />}
            {currentStep.key === 'proposed' && <ProposedProjectStep project={project} onChange={handleChange} />}
            {currentStep.key === 'technical' && (
              <TechnicalOperationalStep project={project} output={output} scale={scale} onChange={handleChange} />
            )}
            {currentStep.key === 'cost' && (
              <ProjectCostStep project={project} output={output} scale={scale} onChange={handleChange} />
            )}
            {currentStep.key === 'finance' && (
              <MeansOfFinanceStep project={project} output={output} scale={scale} onChange={handleChange} />
            )}
            {currentStep.key === 'historical' && (
              <HistoricalFinancialsStep project={project} scale={scale} onChange={handleChange} />
            )}
            {currentStep.key === 'assumptions' && (
              <AssumptionsStep project={project} output={output} scale={scale} onChange={handleChange} />
            )}
            {currentStep.key === 'projections' && (
              <ProjectionsStep project={project} output={output} scale={scale} onChange={handleChange} />
            )}
            {currentStep.key === 'review' && (
              <ReviewAndValidationStep
                project={project}
                validation={validation}
                onChange={handleChange}
                onJumpToStep={setStepKey}
              />
            )}
            {currentStep.key === 'generate' && (
              <GenerateReportStep
                project={project}
                output={output}
                settings={{ ...settings, defaultCurrencyScale: scale }}
                validation={validation}
                onSaveBeforeExport={persistNow}
              />
            )}

            {/* Step Footer Navigation */}
            <div className="no-print flex items-center justify-between border-t border-[#E2E6EC] pt-4">
              <button
                type="button"
                disabled={stepIdx <= 0}
                onClick={() => setStepKey(visibleSteps[Math.max(0, stepIdx - 1)].key)}
                className={btnSecondary}
              >
                <ChevronLeft className="h-3.5 w-3.5" /> Previous
              </button>
              <span className="text-xs text-[#64748B]">
                Step {stepIdx + 1} of {visibleSteps.length} — {currentStep.label}
              </span>
              <button
                type="button"
                disabled={stepIdx >= visibleSteps.length - 1}
                onClick={() => setStepKey(visibleSteps[Math.min(visibleSteps.length - 1, stepIdx + 1)].key)}
                className={btnPrimary}
              >
                Next <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </main>
      </div>

      <DeveloperAttribution compact />

      {/* Audit Log Drawer Modal */}
      {auditOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 p-4" role="dialog" aria-modal="true">
          <div className="max-h-[80vh] w-full max-w-2xl overflow-auto rounded-md border border-[#C9D1DC] bg-white p-6">
            <div className="flex items-center justify-between border-b border-[#E2E6EC] pb-3">
              <h3 className="text-base font-semibold text-[#111B2B]">Override Audit Trail</h3>
              <button type="button" onClick={() => setAuditOpen(false)} className={btnSecondary}>
                Close
              </button>
            </div>
            {auditLogs.length === 0 ? (
              <p className="py-6 text-xs text-[#64748B]">No manual override audit events recorded for this report yet.</p>
            ) : (
              <div className="mt-3 divide-y divide-[#E2E6EC] text-xs">
                {auditLogs.map((l) => (
                  <div key={l.id} className="py-2.5">
                    <p className="font-semibold text-[#111B2B]">
                      {l.entityType} · {l.fieldName}{' '}
                      <span className="font-normal text-[#64748B]">— {new Date(l.updatedAt).toLocaleString()}</span>
                    </p>
                    {l.reason && <p className="mt-0.5 text-[#475569]">Reason: {l.reason}</p>}
                    <p className="mt-1 font-mono text-[11px] text-[#64748B] break-all">
                      {l.oldValue} → {l.newValue}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
