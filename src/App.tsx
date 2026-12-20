import React, { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  Copy,
  FileSpreadsheet,
  FolderKanban,
  LayoutDashboard,
  Plus,
  Search,
  Settings as SettingsIcon,
  Trash2,
} from 'lucide-react';
import type {
  AppSettings,
  BusinessCategory,
  BusinessProfile,
  ConstitutionType,
  ProjectReportData,
  ProposalNature,
} from '../lib/types';
import {
  ALL_BUSINESS_CATEGORIES,
  CONSTITUTION_LABELS,
  PROPOSAL_NATURE_LABELS,
  SECTOR_TEMPLATES,
} from '../lib/templates/sectors';
import { formatFYLabel } from '../lib/formatting/indian';
import type { ProjectSummary } from '../lib/db/sqlite';
import { api, type DashboardData } from './api/client';
import { ProjectWorkspace } from './components/ProjectWorkspace';
import { SettingsView } from './components/SettingsView';
import { DeveloperAttribution } from './components/DeveloperAttribution';
import { ConfirmDialog, Field, InlineNotice, Panel, btnDanger, btnPrimary, btnSecondary, inputCls } from './components/ui/Controls';

type NavView = 'dashboard' | 'businesses' | 'projects' | 'templates' | 'settings';

export default function App() {
  const [nav, setNav] = useState<NavView>('dashboard');
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [businesses, setBusinesses] = useState<BusinessProfile[]>([]);
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [activeProject, setActiveProject] = useState<ProjectReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [bizSearch, setBizSearch] = useState('');
  const [projSearch, setProjSearch] = useState('');
  const [projStatusFilter, setProjStatusFilter] = useState('ALL');

  // Modals
  const [newProjectOpen, setNewProjectOpen] = useState(false);
  const [newBizOpen, setNewBizOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ kind: 'project' | 'business'; id: string; name: string } | null>(null);

  // New project form state
  const [npTitle, setNpTitle] = useState('');
  const [npBusinessId, setNpBusinessId] = useState('');
  const [npBusinessName, setNpBusinessName] = useState('');
  const [npCategory, setNpCategory] = useState<BusinessCategory>('MANUFACTURING');
  const [npConstitution, setNpConstitution] = useState<ConstitutionType>('PROPRIETORSHIP');
  const [npNatures, setNpNatures] = useState<ProposalNature[]>(['NEW_BUSINESS', 'TERM_LOAN']);
  const [npLocation, setNpLocation] = useState('');
  const [npFirstFY, setNpFirstFY] = useState(2026);
  const [npYears, setNpYears] = useState(5);
  const [npError, setNpError] = useState<string | null>(null);
  const [npBusy, setNpBusy] = useState(false);

  // New business form state
  const [nbName, setNbName] = useState('');
  const [nbCategory, setNbCategory] = useState<BusinessCategory>('MANUFACTURING');
  const [nbConstitution, setNbConstitution] = useState<ConstitutionType>('PROPRIETORSHIP');
  const [nbAddress, setNbAddress] = useState('');
  const [nbPan, setNbPan] = useState('');
  const [nbGstin, setNbGstin] = useState('');

  const loadAll = useCallback(async () => {
    setError(null);
    try {
      const [d, b, p, s] = await Promise.all([
        api.getDashboard(),
        api.listBusinesses(),
        api.listProjects(),
        api.getSettings(),
      ]);
      setDashboard(d);
      setBusinesses(b.businesses);
      setProjects(p.projects);
      setSettings(s);
      setNpFirstFY(s.defaultFirstFinancialYear || 2026);
      setNpYears(s.defaultProjectionYears || 5);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to connect to local database server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const openProjectById = async (id: string) => {
    try {
      const full = await api.getProject(id);
      setActiveProject(full);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to open project report.');
    }
  };

  const handleOpenNewProject = (preselectBiz?: BusinessProfile, preselectCat?: BusinessCategory) => {
    setNpError(null);
    setNpTitle('');
    setNpBusinessId(preselectBiz?.id || '');
    setNpBusinessName(preselectBiz?.name || '');
    setNpCategory(preselectCat || preselectBiz?.category || 'MANUFACTURING');
    setNpConstitution(preselectBiz?.constitution || 'PROPRIETORSHIP');
    setNpNatures(['NEW_BUSINESS', 'TERM_LOAN']);
    setNpLocation(preselectBiz?.registeredAddress || '');
    setNpFirstFY(settings?.defaultFirstFinancialYear || 2026);
    setNpYears(settings?.defaultProjectionYears || 5);
    setNewProjectOpen(true);
  };

  const submitNewProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setNpError(null);
    if (!npTitle.trim()) {
      setNpError('Report title is required.');
      return;
    }
    const resolvedName = npBusinessId
      ? businesses.find((b) => b.id === npBusinessId)?.name || npBusinessName
      : npBusinessName;
    if (!resolvedName.trim()) {
      setNpError('Business name is required.');
      return;
    }
    if (npNatures.length === 0) {
      setNpError('Select at least one nature of proposal.');
      return;
    }
    setNpBusy(true);
    try {
      const created = await api.createProject({
        businessId: npBusinessId || undefined,
        title: npTitle.trim(),
        businessName: resolvedName.trim(),
        category: npCategory,
        constitution: npConstitution,
        proposalNatures: npNatures,
        projectLocation: npLocation.trim(),
        firstProjectionYear: npFirstFY,
        projectionYears: npYears,
      });
      setNewProjectOpen(false);
      await loadAll();
      setActiveProject(created);
    } catch (err) {
      setNpError(err instanceof Error ? err.message : 'Failed to create project report.');
    } finally {
      setNpBusy(false);
    }
  };

  const submitNewBusiness = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nbName.trim()) return;
    try {
      await api.createBusiness({
        name: nbName.trim(),
        category: nbCategory,
        constitution: nbConstitution,
        registeredAddress: nbAddress.trim(),
        pan: nbPan.trim().toUpperCase(),
        gstin: nbGstin.trim().toUpperCase(),
      });
      setNewBizOpen(false);
      setNbName('');
      setNbAddress('');
      setNbPan('');
      setNbGstin('');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create business.');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      if (deleteTarget.kind === 'project') {
        await api.deleteProject(deleteTarget.id);
      } else {
        await api.deleteBusiness(deleteTarget.id);
      }
      setDeleteTarget(null);
      await loadAll();
    } catch (err) {
      setDeleteTarget(null);
      setError(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  const handleDuplicate = async (id: string) => {
    try {
      await api.duplicateProject(id);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Duplicate failed.');
    }
  };

  const toggleNewNature = (nature: ProposalNature) => {
    setNpNatures((prev) =>
      prev.includes(nature) ? prev.filter((n) => n !== nature) : [...prev, nature]
    );
  };

  if (activeProject && settings) {
    return (
      <ProjectWorkspace
        initialProject={activeProject}
        settings={settings}
        onBack={() => {
          setActiveProject(null);
          void loadAll();
        }}
        onProjectSaved={(saved) => setActiveProject(saved)}
      />
    );
  }

  const navItems: Array<{ id: NavView; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'businesses', label: 'Businesses', icon: Building2 },
    { id: 'projects', label: 'Project Reports', icon: FolderKanban },
    { id: 'templates', label: 'Report Templates', icon: FileSpreadsheet },
    { id: 'settings', label: 'Settings', icon: SettingsIcon },
  ];

  const filteredBiz = businesses.filter((b) =>
    `${b.name} ${b.category} ${b.pan} ${b.registeredAddress}`.toLowerCase().includes(bizSearch.toLowerCase())
  );

  const filteredProj = projects.filter((p) => {
    const matchesSearch = `${p.title} ${p.businessName} ${p.category} ${p.projectLocation}`
      .toLowerCase()
      .includes(projSearch.toLowerCase());
    const matchesStatus = projStatusFilter === 'ALL' || p.status === projStatusFilter;
    return matchesSearch && matchesStatus;
  });

  const viewTitle: Record<NavView, string> = {
    dashboard: 'Dashboard',
    businesses: 'Businesses',
    projects: 'Project Reports',
    templates: 'Report Templates',
    settings: 'Settings',
  };

  return (
    <div className="flex min-h-screen bg-[#F5F6F8] text-[#111B2B]">
      {/* Persistent Left Sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-[#E2E6EC] bg-white md:flex">
        <div className="border-b border-[#E2E6EC] px-5 py-4">
          <div className="font-display text-base font-bold tracking-tight text-[#111B2B]">
            ArthaReport
          </div>
          <p className="mt-0.5 text-[11px] text-[#64748B]">Indian Bank Loan Reports</p>
        </div>

        <nav aria-label="Main navigation" className="flex-1 space-y-0.5 p-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = nav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setNav(item.id)}
                className={`flex w-full items-center gap-2.5 rounded px-3 py-2 text-left text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#ECF3EF] font-semibold text-[#1B4332]'
                    : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#111B2B]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-[#E2E6EC] p-4 text-[11px] text-[#64748B]">
          <p className="font-medium text-[#334155]">Rule-Based Local Storage</p>
          <p className="mt-0.5">All records remain on this device.</p>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-4 border-b border-[#E2E6EC] bg-white px-6 py-3.5">
          <div className="flex items-center gap-3 min-w-0">
            <select
              aria-label="Mobile navigation"
              value={nav}
              onChange={(e) => setNav(e.target.value as NavView)}
              className="rounded border border-[#C9D1DC] bg-white px-2 py-1 text-xs font-medium md:hidden"
            >
              {navItems.map((it) => (
                <option key={it.id} value={it.id}>{it.label}</option>
              ))}
            </select>
            <h1 className="truncate font-display text-lg font-semibold text-[#111B2B]">
              {viewTitle[nav]}
            </h1>
          </div>
          <button type="button" onClick={() => handleOpenNewProject()} className={btnPrimary}>
            <Plus className="h-3.5 w-3.5" /> New Project Report
          </button>
        </header>

        <main className="flex-1 p-6">
          <div className="mx-auto max-w-[1160px] space-y-5">
            {error && <InlineNotice kind="error" title={error} />}

            {loading ? (
              <div className="space-y-3">
                <div className="h-24 animate-pulse rounded-md border border-[#E2E6EC] bg-white" />
                <div className="h-64 animate-pulse rounded-md border border-[#E2E6EC] bg-white" />
              </div>
            ) : nav === 'dashboard' && dashboard ? (
              <>
                {/* Crisp Single-Row Summary Strip (flat hairline dividers, no card sandwiches) */}
                <div className="grid grid-cols-2 divide-y divide-[#E2E6EC] rounded-md border border-[#E2E6EC] bg-white lg:grid-cols-4 lg:divide-x lg:divide-y-0">
                  <div className="p-5">
                    <p className="text-xs text-[#64748B]">Total Businesses</p>
                    <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#111B2B]">
                      {dashboard.totalBusinesses}
                    </p>
                  </div>
                  <div className="p-5">
                    <p className="text-xs text-[#64748B]">Total Project Reports</p>
                    <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#111B2B]">
                      {dashboard.totalProjects}
                    </p>
                  </div>
                  <div className="p-5">
                    <p className="text-xs text-[#64748B]">Draft Reports</p>
                    <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#B45309]">
                      {dashboard.draftReports}
                    </p>
                  </div>
                  <div className="p-5">
                    <p className="text-xs text-[#64748B]">Completed Reports</p>
                    <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#15803D]">
                      {dashboard.completedReports}
                    </p>
                  </div>
                </div>

                <Panel
                  title="Recently Edited Project Reports"
                  description="Open a report to continue editing financial schedules, validate statements, or export PDF, Excel, and Word documents."
                >
                  {dashboard.recentReports.length === 0 ? (
                    <div className="py-10 text-center">
                      <p className="text-sm font-medium text-[#111B2B]">No project reports created yet</p>
                      <p className="mt-1 text-xs text-[#64748B]">
                        Start a new report to enter business details, project cost, financing, assumptions, and generate bank-ready financial statements.
                      </p>
                      <button type="button" onClick={() => handleOpenNewProject()} className={`${btnPrimary} mt-4`}>
                        <Plus className="h-3.5 w-3.5" /> Create First Project Report
                      </button>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[680px] text-left text-xs">
                        <thead className="border-b border-[#E2E6EC] text-[#64748B]">
                          <tr>
                            <th className="py-2 pr-3 font-medium">Report Title</th>
                            <th className="py-2 pr-3 font-medium">Business</th>
                            <th className="py-2 pr-3 font-medium">Sector</th>
                            <th className="py-2 pr-3 font-medium">Window</th>
                            <th className="py-2 pr-3 font-medium">Status</th>
                            <th className="py-2 text-right font-medium">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E2E6EC]">
                          {dashboard.recentReports.map((r) => (
                            <tr key={r.id} className="hover:bg-[#F8FAFC]">
                              <td className="py-2.5 pr-3 font-medium text-[#111B2B]">{r.title}</td>
                              <td className="py-2.5 pr-3 text-[#475569]">{r.businessName}</td>
                              <td className="py-2.5 pr-3 text-[#475569]">
                                {SECTOR_TEMPLATES[r.category as BusinessCategory]?.shortLabel || r.category}
                              </td>
                              <td className="py-2.5 pr-3 font-mono tabular-nums text-[#475569]">
                                {formatFYLabel(r.firstProjectionYear)} ({r.projectionYears}Y)
                              </td>
                              <td className="py-2.5 pr-3 text-[#475569]">{r.status.replace('_', ' ')}</td>
                              <td className="py-2.5 text-right">
                                <button
                                  type="button"
                                  onClick={() => void openProjectById(r.id)}
                                  className="font-semibold text-[#1B4332] hover:underline"
                                >
                                  Open
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </Panel>
              </>
            ) : nav === 'businesses' ? (
              <Panel
                title="Businesses Directory"
                description="Manage enterprise profiles reused across multiple project reports."
                actions={
                  <div className="flex items-center gap-2">
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[#94A3B8]" />
                      <input
                        className={`${inputCls} w-52 pl-8`}
                        placeholder="Search businesses..."
                        value={bizSearch}
                        onChange={(e) => setBizSearch(e.target.value)}
                      />
                    </div>
                    <button type="button" onClick={() => setNewBizOpen(true)} className={btnSecondary}>
                      <Plus className="h-3.5 w-3.5" /> Add Business
                    </button>
                  </div>
                }
              >
                {filteredBiz.length === 0 ? (
                  <div className="py-10 text-center text-xs text-[#64748B]">
                    No businesses found. Add a business profile or create a new project report directly.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[680px] text-left text-xs">
                      <thead className="border-b border-[#E2E6EC] text-[#64748B]">
                        <tr>
                          <th className="py-2 pr-3 font-medium">Enterprise Name</th>
                          <th className="py-2 pr-3 font-medium">Constitution</th>
                          <th className="py-2 pr-3 font-medium">Sector</th>
                          <th className="py-2 pr-3 font-medium">Location</th>
                          <th className="py-2 text-right font-medium">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2E6EC]">
                        {filteredBiz.map((b) => (
                          <tr key={b.id} className="hover:bg-[#F8FAFC]">
                            <td className="py-2.5 pr-3 font-medium text-[#111B2B]">{b.name}</td>
                            <td className="py-2.5 pr-3 text-[#475569]">{CONSTITUTION_LABELS[b.constitution]}</td>
                            <td className="py-2.5 pr-3 text-[#475569]">{SECTOR_TEMPLATES[b.category]?.shortLabel || b.category}</td>
                            <td className="py-2.5 pr-3 text-[#475569]">{b.registeredAddress || '—'}</td>
                            <td className="py-2.5 text-right space-x-3 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => handleOpenNewProject(b)}
                                className="font-semibold text-[#1B4332] hover:underline"
                              >
                                New Report
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget({ kind: 'business', id: b.id, name: b.name })}
                                className="font-medium text-[#B91C1C] hover:underline"
                              >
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
            ) : nav === 'projects' ? (
              <Panel
                title="All Project Reports"
                description="Reopen, duplicate, filter, or delete saved project reports."
                actions={
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[#94A3B8]" />
                      <input
                        className={`${inputCls} w-52 pl-8`}
                        placeholder="Search reports..."
                        value={projSearch}
                        onChange={(e) => setProjSearch(e.target.value)}
                      />
                    </div>
                    <div className="flex items-center gap-1 rounded bg-[#F1F5F9] p-1">
                      {['ALL', 'DRAFT', 'IN_REVIEW', 'COMPLETED'].map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setProjStatusFilter(st)}
                          className={`rounded px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap ${
                            projStatusFilter === st ? 'bg-white text-[#111B2B]' : 'text-[#64748B]'
                          }`}
                        >
                          {st === 'ALL' ? 'All' : st.replace('_', ' ')}
                        </button>
                      ))}
                    </div>
                  </div>
                }
              >
                {filteredProj.length === 0 ? (
                  <div className="py-10 text-center text-xs text-[#64748B]">
                    No project reports match your filter.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[740px] text-left text-xs">
                      <thead className="border-b border-[#E2E6EC] text-[#64748B]">
                        <tr>
                          <th className="py-2 pr-3 font-medium">Report Title</th>
                          <th className="py-2 pr-3 font-medium">Business</th>
                          <th className="py-2 pr-3 font-medium">Sector</th>
                          <th className="py-2 pr-3 font-medium">First FY</th>
                          <th className="py-2 pr-3 font-medium">Status</th>
                          <th className="py-2 text-right font-medium">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2E6EC]">
                        {filteredProj.map((p) => (
                          <tr key={p.id} className="hover:bg-[#F8FAFC]">
                            <td className="py-2.5 pr-3 font-medium text-[#111B2B]">{p.title}</td>
                            <td className="py-2.5 pr-3 text-[#475569]">{p.businessName}</td>
                            <td className="py-2.5 pr-3 text-[#475569]">
                              {SECTOR_TEMPLATES[p.category as BusinessCategory]?.shortLabel || p.category}
                            </td>
                            <td className="py-2.5 pr-3 font-mono tabular-nums text-[#475569]">
                              {formatFYLabel(p.firstProjectionYear)} · {p.projectionYears}Y
                            </td>
                            <td className="py-2.5 pr-3 text-[#475569]">{p.status.replace('_', ' ')}</td>
                            <td className="py-2.5 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-3">
                                <button
                                  type="button"
                                  onClick={() => void openProjectById(p.id)}
                                  className="font-semibold text-[#1B4332] hover:underline"
                                >
                                  Open
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Duplicate ${p.title}`}
                                  onClick={() => void handleDuplicate(p.id)}
                                  className="inline-flex items-center gap-1 text-[#475569] hover:text-[#111B2B]"
                                >
                                  <Copy className="h-3.5 w-3.5" /> Duplicate
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Delete ${p.title}`}
                                  onClick={() => setDeleteTarget({ kind: 'project', id: p.id, name: p.title })}
                                  className="inline-flex items-center gap-1 text-[#B91C1C] hover:underline"
                                >
                                  <Trash2 className="h-3.5 w-3.5" /> Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Panel>
            ) : nav === 'templates' ? (
              <Panel
                title="Sector Templates Library"
                description="All 11 deterministic business templates share a common financial engine with specialised operational modules and editable non-invented narrative structures."
              >
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {ALL_BUSINESS_CATEGORIES.map((tpl) => (
                    <div key={tpl.category} className="flex flex-col justify-between border-b border-[#E2E6EC] pb-4 pt-1">
                      <div>
                        <h3 className="text-sm font-semibold text-[#111B2B]">{tpl.label}</h3>
                        <p className="mt-1 text-xs leading-relaxed text-[#475569]">{tpl.summary}</p>
                        <p className="mt-2 font-mono text-[10px] text-[#64748B]">
                          {tpl.defaultExpensePresets.length} default expense heads · {tpl.customFields.length} sector fields
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleOpenNewProject(undefined, tpl.category)}
                        className="mt-3 self-start text-xs font-semibold text-[#1B4332] hover:underline"
                      >
                        Start {tpl.shortLabel} Report →
                      </button>
                    </div>
                  ))}
                </div>
              </Panel>
            ) : nav === 'settings' && settings ? (
              <SettingsView
                settings={settings}
                onSaved={(s) => setSettings(s)}
                onDataRestored={() => void loadAll()}
              />
            ) : null}
          </div>
        </main>

        <DeveloperAttribution />
      </div>

      {/* New Project Report Modal */}
      {newProjectOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 p-4" role="dialog" aria-modal="true" aria-labelledby="new-report-title">
          <form onSubmit={submitNewProject} className="max-h-[92vh] w-full max-w-2xl overflow-auto rounded-md border border-[#C9D1DC] bg-white p-6">
            <h2 id="new-report-title" className="text-base font-semibold text-[#111B2B]">
              Create New Project Report
            </h2>
            <p className="mt-1 text-xs text-[#64748B]">
              All financial years follow the Indian April–March convention.
            </p>
            {npError && <div className="mt-3"><InlineNotice kind="error" title={npError} /></div>}

            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
              <Field label="Report Title" required className="md:col-span-2">
                <input
                  className={inputCls}
                  value={npTitle}
                  onChange={(e) => setNpTitle(e.target.value)}
                  placeholder="e.g., Bank Term Loan Project Report"
                />
              </Field>
              {businesses.length > 0 && (
                <Field label="Existing Business (optional)" className="md:col-span-2">
                  <select
                    className={inputCls}
                    value={npBusinessId}
                    onChange={(e) => {
                      const id = e.target.value;
                      setNpBusinessId(id);
                      const found = businesses.find((b) => b.id === id);
                      if (found) {
                        setNpBusinessName(found.name);
                        setNpCategory(found.category);
                        setNpConstitution(found.constitution);
                        setNpLocation(found.registeredAddress || '');
                      }
                    }}
                  >
                    <option value="">Create a new business profile</option>
                    {businesses.map((b) => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </Field>
              )}
              {!npBusinessId && (
                <Field label="Business Name" required className="md:col-span-2">
                  <input
                    className={inputCls}
                    value={npBusinessName}
                    onChange={(e) => setNpBusinessName(e.target.value)}
                    placeholder="Enterprise name"
                  />
                </Field>
              )}
              <Field label="Business Category">
                <select className={inputCls} value={npCategory} onChange={(e) => setNpCategory(e.target.value as BusinessCategory)}>
                  {ALL_BUSINESS_CATEGORIES.map((tpl) => (
                    <option key={tpl.category} value={tpl.category}>{tpl.label}</option>
                  ))}
                </select>
              </Field>
              <Field label="Constitution">
                <select className={inputCls} value={npConstitution} onChange={(e) => setNpConstitution(e.target.value as ConstitutionType)}>
                  {Object.entries(CONSTITUTION_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </Field>
              <Field label="Project Location" className="md:col-span-2">
                <input className={inputCls} value={npLocation} onChange={(e) => setNpLocation(e.target.value)} placeholder="City, District, State" />
              </Field>
              <Field label="First Projection Year">
                <select className={inputCls} value={npFirstFY} onChange={(e) => setNpFirstFY(Number(e.target.value))}>
                  {Array.from({ length: 10 }, (_, i) => 2024 + i).map((yr) => (
                    <option key={yr} value={yr}>{formatFYLabel(yr)}</option>
                  ))}
                </select>
              </Field>
              <Field label="Projection Years">
                <input type="number" min={1} max={10} className={inputCls} value={npYears} onChange={(e) => setNpYears(Number(e.target.value) || 5)} />
              </Field>
            </div>

            <div className="mt-4">
              <p className="text-xs font-medium text-[#334155]">Nature of Proposal</p>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {(Object.entries(PROPOSAL_NATURE_LABELS) as Array<[ProposalNature, string]>).map(([k, lbl]) => (
                  <label key={k} className="flex items-center gap-2 text-xs text-[#334155]">
                    <input
                      type="checkbox"
                      className="h-3.5 w-3.5 accent-[#1B4332]"
                      checked={npNatures.includes(k)}
                      onChange={() => toggleNewNature(k)}
                    />
                    {lbl}
                  </label>
                ))}
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2 border-t border-[#E2E6EC] pt-4">
              <button type="button" onClick={() => setNewProjectOpen(false)} className={btnSecondary}>
                Cancel
              </button>
              <button type="submit" disabled={npBusy} className={btnPrimary}>
                {npBusy ? 'Creating...' : 'Create Project Report'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* New Business Modal */}
      {newBizOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 p-4" role="dialog" aria-modal="true">
          <form onSubmit={submitNewBusiness} className="w-full max-w-lg rounded-md border border-[#C9D1DC] bg-white p-6">
            <h2 className="text-base font-semibold text-[#111B2B]">Add Business Profile</h2>
            <div className="mt-4 space-y-3">
              <Field label="Enterprise Name" required>
                <input className={inputCls} value={nbName} onChange={(e) => setNbName(e.target.value)} required />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Category">
                  <select className={inputCls} value={nbCategory} onChange={(e) => setNbCategory(e.target.value as BusinessCategory)}>
                    {ALL_BUSINESS_CATEGORIES.map((t) => <option key={t.category} value={t.category}>{t.shortLabel}</option>)}
                  </select>
                </Field>
                <Field label="Constitution">
                  <select className={inputCls} value={nbConstitution} onChange={(e) => setNbConstitution(e.target.value as ConstitutionType)}>
                    {Object.entries(CONSTITUTION_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </Field>
              </div>
              <Field label="Registered Address">
                <input className={inputCls} value={nbAddress} onChange={(e) => setNbAddress(e.target.value)} />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="PAN (optional)">
                  <input className={`${inputCls} font-mono`} value={nbPan} onChange={(e) => setNbPan(e.target.value)} maxLength={10} />
                </Field>
                <Field label="GSTIN (optional)">
                  <input className={`${inputCls} font-mono`} value={nbGstin} onChange={(e) => setNbGstin(e.target.value)} maxLength={15} />
                </Field>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => setNewBizOpen(false)} className={btnSecondary}>Cancel</button>
              <button type="submit" className={btnPrimary}>Save Business</button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={deleteTarget !== null}
        title={`Delete ${deleteTarget?.kind === 'business' ? 'Business' : 'Project Report'}`}
        message={`Are you sure you want to delete "${deleteTarget?.name || ''}"? This action cannot be undone.`}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
