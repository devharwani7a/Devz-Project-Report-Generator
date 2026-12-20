import type { AppSettings, AuditLogEntry, BusinessProfile, ProjectReportData, SupportingDocument } from '../../lib/types';
import type { ProjectSummary } from '../../lib/db/sqlite';

export interface DashboardData {
  totalBusinesses: number;
  totalProjects: number;
  draftReports: number;
  inReviewReports: number;
  completedReports: number;
  recentReports: ProjectSummary[];
}

async function reqJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  });
  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data?.error) msg = data.error;
    } catch {
      /* ignore */
    }
    throw new Error(msg);
  }
  return res.json() as Promise<T>;
}

export const api = {
  getDashboard: () => reqJson<DashboardData>('/api/dashboard'),
  getSettings: () => reqJson<AppSettings>('/api/settings'),
  saveSettings: (settings: AppSettings) =>
    reqJson<AppSettings>('/api/settings', { method: 'PUT', body: JSON.stringify(settings) }),
  uploadLogo: (fileName: string, dataUrl: string) =>
    reqJson<AppSettings>('/api/settings/logo', { method: 'POST', body: JSON.stringify({ fileName, dataUrl }) }),

  listBusinesses: () => reqJson<{ businesses: BusinessProfile[] }>('/api/businesses'),
  createBusiness: (payload: Partial<BusinessProfile>) =>
    reqJson<BusinessProfile>('/api/businesses', { method: 'POST', body: JSON.stringify(payload) }),
  updateBusiness: (id: string, payload: Partial<BusinessProfile>) =>
    reqJson<BusinessProfile>(`/api/businesses/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteBusiness: (id: string) =>
    reqJson<{ ok: boolean }>(`/api/businesses/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  listProjects: () => reqJson<{ projects: ProjectSummary[] }>('/api/projects'),
  getProject: (id: string) => reqJson<ProjectReportData>(`/api/projects/${encodeURIComponent(id)}`),
  createProject: (payload: {
    businessId?: string;
    title: string;
    businessName: string;
    category: ProjectReportData['businessCategory'];
    constitution: ProjectReportData['constitution'];
    proposalNatures: ProjectReportData['proposalNatures'];
    projectLocation: string;
    firstProjectionYear: number;
    projectionYears: number;
  }) => reqJson<ProjectReportData>('/api/projects', { method: 'POST', body: JSON.stringify(payload) }),
  saveProject: (id: string, data: ProjectReportData) =>
    reqJson<ProjectReportData>(`/api/projects/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteProject: (id: string) =>
    reqJson<{ ok: boolean }>(`/api/projects/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  duplicateProject: (id: string) =>
    reqJson<ProjectReportData>(`/api/projects/${encodeURIComponent(id)}/duplicate`, { method: 'POST' }),

  uploadDocument: (projectId: string, payload: { fileName: string; docCategory: string; dataUrl: string }) =>
    reqJson<SupportingDocument>(`/api/projects/${encodeURIComponent(projectId)}/documents`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteDocument: (projectId: string, docId: string) =>
    reqJson<{ ok: boolean }>(
      `/api/projects/${encodeURIComponent(projectId)}/documents/${encodeURIComponent(docId)}`,
      { method: 'DELETE' }
    ),
  getAuditLogs: (projectId: string) =>
    reqJson<{ logs: AuditLogEntry[] }>(`/api/projects/${encodeURIComponent(projectId)}/audit-logs`),

  restoreBackup: (bundle: unknown) =>
    reqJson<{ ok: boolean; restored: { businesses: number; projects: number; files: number } }>('/api/restore', {
      method: 'POST',
      body: JSON.stringify(bundle),
    }),
};

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}
