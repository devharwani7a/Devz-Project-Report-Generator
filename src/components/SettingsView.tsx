import React, { useState } from 'react';
import { Download, Save, Upload } from 'lucide-react';
import type { AppSettings, CurrencyScale, DepreciationMethod } from '../../lib/types';
import { api, readFileAsDataUrl } from '../api/client';
import { ConfirmDialog, Field, InlineNotice, Panel, btnPrimary, btnSecondary, inputCls } from './ui/Controls';

export function SettingsView({
  settings,
  onSaved,
  onDataRestored,
}: {
  settings: AppSettings;
  onSaved: (next: AppSettings) => void;
  onDataRestored: () => void;
}) {
  const [form, setForm] = useState<AppSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; msg: string } | null>(null);
  const [pendingRestore, setPendingRestore] = useState<unknown | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      const saved = await api.saveSettings(form);
      setForm(saved);
      onSaved(saved);
      setNotice({ kind: 'ok', msg: 'Settings saved to local database.' });
    } catch (err) {
      setNotice({ kind: 'error', msg: err instanceof Error ? err.message : 'Save failed.' });
    } finally {
      setSaving(false);
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const updated = await api.uploadLogo(file.name, dataUrl);
      setForm(updated);
      onSaved(updated);
      setNotice({ kind: 'ok', msg: 'Firm logo uploaded.' });
    } catch (err) {
      setNotice({ kind: 'error', msg: err instanceof Error ? err.message : 'Logo upload failed.' });
    } finally {
      e.target.value = '';
    }
  };

  const handleRestorePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (parsed?.app !== 'ArthaReport' || parsed?.version !== 1) {
        throw new Error('Selected file is not a valid ArthaReport backup bundle.');
      }
      setPendingRestore(parsed);
    } catch (err) {
      setNotice({ kind: 'error', msg: err instanceof Error ? err.message : 'Invalid backup file.' });
    } finally {
      e.target.value = '';
    }
  };

  const confirmRestore = async () => {
    if (!pendingRestore) return;
    try {
      const res = await api.restoreBackup(pendingRestore);
      setPendingRestore(null);
      setNotice({
        kind: 'ok',
        msg: `Restored ${res.restored.businesses} business(es), ${res.restored.projects} report(s), and ${res.restored.files} file(s).`,
      });
      onDataRestored();
    } catch (err) {
      setPendingRestore(null);
      setNotice({ kind: 'error', msg: err instanceof Error ? err.message : 'Restore failed.' });
    }
  };

  return (
    <div className="space-y-5">
      {notice && <InlineNotice kind={notice.kind === 'ok' ? 'ok' : 'error'} title={notice.msg} />}

      <form onSubmit={handleSave} className="space-y-5">
        <Panel title="Consultant / Firm Profile" description="Printed on the PDF and Word cover page, headers, and signature block. No CA seal or UDIN is applied automatically.">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field label="Firm / Practice Name">
              <input className={inputCls} value={form.firmName} onChange={(e) => setForm({ ...form, firmName: e.target.value })} />
            </Field>
            <Field label="Preparing Professional / Consultant Name">
              <input className={inputCls} value={form.consultantName} onChange={(e) => setForm({ ...form, consultantName: e.target.value })} />
            </Field>
            <Field label="Professional Registration Details (optional)">
              <input className={inputCls} value={form.registrationDetails} onChange={(e) => setForm({ ...form, registrationDetails: e.target.value })} placeholder="e.g., FRN / Membership (only if desired)" />
            </Field>
            <Field label="Phone">
              <input className={inputCls} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </Field>
            <Field label="Email">
              <input type="email" className={inputCls} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </Field>
            <Field label="Address">
              <input className={inputCls} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            </Field>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-[#E2E6EC] pt-4">
            {form.logoFilename && (
              <img
                src={`/api/uploads/${encodeURIComponent(form.logoFilename)}`}
                alt="Uploaded Firm Logo"
                referrerPolicy="no-referrer"
                className="h-12 w-auto rounded border border-[#E2E6EC] bg-white p-1 object-contain"
              />
            )}
            <label className={`${btnSecondary} cursor-pointer`}>
              <Upload className="h-3.5 w-3.5" /> Upload Logo (PNG / JPG)
              <input type="file" className="hidden" accept=".png,.jpg,.jpeg" onChange={handleLogoUpload} />
            </label>
            {form.logoFilename && (
              <button
                type="button"
                onClick={() => setForm({ ...form, logoFilename: null })}
                className="text-xs text-[#B91C1C] hover:underline"
              >
                Remove Logo
              </button>
            )}
          </div>
        </Panel>

        <Panel title="Report & Calculation Defaults" description="Stored values are always exact INR; display scaling rounds figures solely for presentation.">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            <Field label="Default Currency Display">
              <select
                className={inputCls}
                value={form.defaultCurrencyScale}
                onChange={(e) => setForm({ ...form, defaultCurrencyScale: e.target.value as CurrencyScale })}
              >
                <option value="RUPEES">Actual Rupees (₹1,25,00,000)</option>
                <option value="THOUSANDS">₹ in Thousands</option>
                <option value="LAKHS">₹ in Lakhs</option>
                <option value="CRORES">₹ in Crores</option>
              </select>
            </Field>
            <Field label="Default Projection Years">
              <input
                type="number"
                min={1}
                max={10}
                className={inputCls}
                value={form.defaultProjectionYears}
                onChange={(e) => setForm({ ...form, defaultProjectionYears: Number(e.target.value) || 5 })}
              />
            </Field>
            <Field label="Default First Financial Year">
              <input
                type="number"
                min={2000}
                max={2100}
                className={inputCls}
                value={form.defaultFirstFinancialYear}
                onChange={(e) => setForm({ ...form, defaultFirstFinancialYear: Number(e.target.value) || 2026 })}
              />
            </Field>
            <Field label="Default Depreciation Method">
              <select
                className={inputCls}
                value={form.defaultDepreciationMethod}
                onChange={(e) => setForm({ ...form, defaultDepreciationMethod: e.target.value as DepreciationMethod })}
              >
                <option value="WDV">Written Down Value (WDV)</option>
                <option value="SLM">Straight Line Method (SLM)</option>
              </select>
            </Field>
            <Field label="Cover Page Subtitle" className="md:col-span-2">
              <input className={inputCls} value={form.coverSubtitle} onChange={(e) => setForm({ ...form, coverSubtitle: e.target.value })} />
            </Field>
            <Field label="Report Footer Text" className="md:col-span-2">
              <input className={inputCls} value={form.footerText} onChange={(e) => setForm({ ...form, footerText: e.target.value })} />
            </Field>
            <Field label="Basis of Preparation & Disclaimer Wording" className="md:col-span-4">
              <textarea
                rows={3}
                className={inputCls}
                value={form.disclaimerText}
                onChange={(e) => setForm({ ...form, disclaimerText: e.target.value })}
              />
            </Field>
          </div>
          <div className="mt-5 flex justify-end">
            <button type="submit" disabled={saving} className={btnPrimary}>
              <Save className="h-3.5 w-3.5" /> {saving ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </Panel>
      </form>

      <Panel
        title="Local Backup & Restore"
        description="Exports all businesses, project reports, audit logs, settings, and uploaded documents from the local SQLite database into a single portable archive."
      >
        <div className="flex flex-wrap items-center gap-3">
          <a href="/api/backup" download className={btnSecondary}>
            <Download className="h-3.5 w-3.5" /> Download Full Backup
          </a>
          <label className={`${btnSecondary} cursor-pointer`}>
            <Upload className="h-3.5 w-3.5" /> Restore from Backup
            <input type="file" className="hidden" accept=".json" onChange={handleRestorePick} />
          </label>
        </div>
        <p className="mt-2 text-xs text-[#64748B]">
          A safety snapshot of the existing database is automatically written to local storage before any restore runs.
        </p>
      </Panel>

      <ConfirmDialog
        open={pendingRestore !== null}
        title="Confirm Database Restore"
        message="Restoring a backup replaces all current businesses, project reports, settings, and uploaded files in the local database. Continue?"
        confirmLabel="Restore Backup"
        onConfirm={() => void confirmRestore()}
        onCancel={() => setPendingRestore(null)}
      />
    </div>
  );
}
