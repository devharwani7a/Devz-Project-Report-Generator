import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  addSupportingDocument,
  createBackupBundle,
  createBusiness,
  createProject,
  deleteBusiness,
  deleteProject,
  deleteSupportingDocument,
  duplicateProject,
  getAuditLogs,
  getBusiness,
  getDashboardStats,
  getDb,
  getProject,
  getSettings,
  listBusinesses,
  listProjects,
  restoreBackupBundle,
  safeUploadPath,
  saveProject,
  saveSettings,
  UPLOADS_DIR,
  updateBusiness,
} from './lib/db/sqlite';
import { businessCreateSchema, projectCreateSchema, settingsSchema } from './lib/validations/schemas';
import { runFinancialEngine } from './lib/financial-model/engine';
import { ALL_BUSINESS_CATEGORIES } from './lib/templates/sectors';
import { generateProjectPDF } from './lib/document-generation/pdf';
import { generateProjectExcel } from './lib/document-generation/excel';
import { generateProjectWord } from './lib/document-generation/word';
import type { ProjectReportData } from './lib/types';

const ALLOWED_DOC_EXTS = new Set(['.pdf', '.png', '.jpg', '.jpeg', '.csv', '.xlsx', '.xls', '.doc', '.docx', '.txt']);
const ALLOWED_LOGO_EXTS = new Set(['.png', '.jpg', '.jpeg']);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

function sanitizeDownloadName(raw: string): string {
  return (raw || 'project-report').replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 80) || 'project-report';
}

function decodeBase64DataUrl(dataUrl: string): { mime: string; buffer: Buffer } | null {
  const m = /^data:([a-zA-Z0-9/+.-]+);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!m) return null;
  return { mime: m[1], buffer: Buffer.from(m[2], 'base64') };
}

async function startServer() {
  // Initialize local SQLite DB immediately on boot
  getDb();
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });

  const app = express();
  app.use(express.json({ limit: '25mb' }));

  // Basic security headers for local app
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    next();
  });

  // Health
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, mode: 'local-sqlite-rule-based' });
  });

  // Templates
  app.get('/api/templates', (_req, res) => {
    res.json({ templates: ALL_BUSINESS_CATEGORIES });
  });

  // Dashboard
  app.get('/api/dashboard', (_req, res) => {
    res.json(getDashboardStats());
  });

  // Settings
  app.get('/api/settings', (_req, res) => {
    res.json(getSettings());
  });

  app.put('/api/settings', (req, res) => {
    const parsed = settingsSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid settings payload', details: parsed.error.flatten() });
      return;
    }
    const saved = saveSettings(parsed.data);
    res.json(saved);
  });

  app.post('/api/settings/logo', (req, res) => {
    const { fileName, dataUrl } = req.body || {};
    if (typeof fileName !== 'string' || typeof dataUrl !== 'string') {
      res.status(400).json({ error: 'fileName and dataUrl are required' });
      return;
    }
    const ext = path.extname(fileName).toLowerCase();
    if (!ALLOWED_LOGO_EXTS.has(ext)) {
      res.status(400).json({ error: 'Logo must be a PNG or JPG image.' });
      return;
    }
    const decoded = decodeBase64DataUrl(dataUrl);
    if (!decoded || decoded.buffer.length === 0 || decoded.buffer.length > MAX_UPLOAD_BYTES) {
      res.status(400).json({ error: 'Invalid or oversized image (max 5 MB).' });
      return;
    }
    const storedName = `logo_${crypto.randomUUID()}${ext}`;
    const target = safeUploadPath(storedName);
    if (!target) {
      res.status(400).json({ error: 'Invalid file path' });
      return;
    }
    fs.writeFileSync(target, decoded.buffer);
    const current = getSettings();
    const updated = saveSettings({ ...current, logoFilename: storedName });
    res.json(updated);
  });

  // Serve safe uploaded file
  app.get('/api/uploads/:filename', (req, res) => {
    const target = safeUploadPath(req.params.filename);
    if (!target || !fs.existsSync(target)) {
      res.status(404).json({ error: 'File not found' });
      return;
    }
    res.sendFile(target);
  });

  // Businesses
  app.get('/api/businesses', (_req, res) => {
    res.json({ businesses: listBusinesses() });
  });

  app.get('/api/businesses/:id', (req, res) => {
    const biz = getBusiness(req.params.id);
    if (!biz) {
      res.status(404).json({ error: 'Business not found' });
      return;
    }
    res.json(biz);
  });

  app.post('/api/businesses', (req, res) => {
    const parsed = businessCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten() });
      return;
    }
    const created = createBusiness(parsed.data);
    res.status(201).json(created);
  });

  app.put('/api/businesses/:id', (req, res) => {
    const parsed = businessCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten() });
      return;
    }
    const updated = updateBusiness(req.params.id, parsed.data);
    if (!updated) {
      res.status(404).json({ error: 'Business not found' });
      return;
    }
    res.json(updated);
  });

  app.delete('/api/businesses/:id', (req, res) => {
    const ok = deleteBusiness(req.params.id);
    if (!ok) {
      res.status(404).json({ error: 'Business not found' });
      return;
    }
    res.json({ ok: true });
  });

  // Project Reports
  app.get('/api/projects', (_req, res) => {
    res.json({ projects: listProjects() });
  });

  app.get('/api/projects/:id', (req, res) => {
    const project = getProject(req.params.id);
    if (!project) {
      res.status(404).json({ error: 'Project report not found' });
      return;
    }
    res.json(project);
  });

  app.post('/api/projects', (req, res) => {
    const parsed = projectCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten() });
      return;
    }
    const created = createProject(parsed.data);
    res.status(201).json(created);
  });

  app.put('/api/projects/:id', (req, res) => {
    const body = req.body as ProjectReportData;
    if (!body || typeof body !== 'object' || !body.business || !body.assumptions) {
      res.status(400).json({ error: 'Invalid project report payload' });
      return;
    }
    const updated = saveProject(req.params.id, body);
    if (!updated) {
      res.status(404).json({ error: 'Project report not found' });
      return;
    }
    res.json(updated);
  });

  app.delete('/api/projects/:id', (req, res) => {
    const ok = deleteProject(req.params.id);
    if (!ok) {
      res.status(404).json({ error: 'Project report not found' });
      return;
    }
    res.json({ ok: true });
  });

  app.post('/api/projects/:id/duplicate', (req, res) => {
    const copy = duplicateProject(req.params.id);
    if (!copy) {
      res.status(404).json({ error: 'Project report not found' });
      return;
    }
    res.status(201).json(copy);
  });

  // Supporting Documents
  app.post('/api/projects/:id/documents', (req, res) => {
    const project = getProject(req.params.id);
    if (!project) {
      res.status(404).json({ error: 'Project report not found' });
      return;
    }
    const { fileName, docCategory, dataUrl } = req.body || {};
    if (typeof fileName !== 'string' || typeof dataUrl !== 'string') {
      res.status(400).json({ error: 'fileName and dataUrl are required' });
      return;
    }
    const ext = path.extname(fileName).toLowerCase();
    if (!ALLOWED_DOC_EXTS.has(ext)) {
      res.status(400).json({ error: `Unsupported file type (${ext}). Allowed: PDF, PNG, JPG, CSV, XLSX, DOCX, TXT.` });
      return;
    }
    const decoded = decodeBase64DataUrl(dataUrl);
    if (!decoded || decoded.buffer.length === 0 || decoded.buffer.length > MAX_UPLOAD_BYTES) {
      res.status(400).json({ error: 'Invalid or oversized file (max 5 MB).' });
      return;
    }
    const storedName = `doc_${crypto.randomUUID()}${ext}`;
    const target = safeUploadPath(storedName);
    if (!target) {
      res.status(400).json({ error: 'Invalid file path' });
      return;
    }
    fs.writeFileSync(target, decoded.buffer);
    const savedDoc = addSupportingDocument({
      projectReportId: project.id,
      fileName: path.basename(fileName).slice(0, 180),
      storedName,
      fileType: decoded.mime,
      docCategory: typeof docCategory === 'string' ? docCategory.slice(0, 80) : 'Other Registration',
      fileSize: decoded.buffer.length,
    });
    res.status(201).json(savedDoc);
  });

  app.delete('/api/projects/:id/documents/:docId', (req, res) => {
    const ok = deleteSupportingDocument(req.params.id, req.params.docId);
    if (!ok) {
      res.status(404).json({ error: 'Document not found' });
      return;
    }
    res.json({ ok: true });
  });

  // Audit logs
  app.get('/api/projects/:id/audit-logs', (req, res) => {
    res.json({ logs: getAuditLogs(req.params.id) });
  });

  // Document Exports (PDF, Excel, Word)
  app.get('/api/projects/:id/export/pdf', async (req, res) => {
    try {
      const project = getProject(req.params.id);
      if (!project) {
        res.status(404).json({ error: 'Project report not found' });
        return;
      }
      const settings = getSettings();
      const output = runFinancialEngine(project);
      const themeId = typeof req.query.theme === 'string' ? req.query.theme : undefined;
      const buffer = await generateProjectPDF(project, output, settings, themeId);
      const fname = `${sanitizeDownloadName(project.business.name || project.title)}_Project_Report.pdf`;
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${fname}"`);
      res.send(buffer);
    } catch (err) {
      console.error('PDF export failed:', err);
      res.status(500).json({ error: 'Failed to generate PDF report.' });
    }
  });

  app.get('/api/projects/:id/export/excel', async (req, res) => {
    try {
      const project = getProject(req.params.id);
      if (!project) {
        res.status(404).json({ error: 'Project report not found' });
        return;
      }
      const settings = getSettings();
      const output = runFinancialEngine(project);
      const themeId = typeof req.query.theme === 'string' ? req.query.theme : undefined;
      const buffer = await generateProjectExcel(project, output, settings, themeId);
      const fname = `${sanitizeDownloadName(project.business.name || project.title)}_Financial_Model.xlsx`;
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="${fname}"`);
      res.send(buffer);
    } catch (err) {
      console.error('Excel export failed:', err);
      res.status(500).json({ error: 'Failed to generate Excel workbook.' });
    }
  });

  app.get('/api/projects/:id/export/word', async (req, res) => {
    try {
      const project = getProject(req.params.id);
      if (!project) {
        res.status(404).json({ error: 'Project report not found' });
        return;
      }
      const settings = getSettings();
      const output = runFinancialEngine(project);
      const themeId = typeof req.query.theme === 'string' ? req.query.theme : undefined;
      const buffer = await generateProjectWord(project, output, settings, themeId);
      const fname = `${sanitizeDownloadName(project.business.name || project.title)}_Project_Report.docx`;
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
      res.setHeader('Content-Disposition', `attachment; filename="${fname}"`);
      res.send(buffer);
    } catch (err) {
      console.error('Word export failed:', err);
      res.status(500).json({ error: 'Failed to generate Word document.' });
    }
  });

  // Backup & Restore
  app.get('/api/backup', (_req, res) => {
    const bundle = createBackupBundle();
    const fname = `arthareport_backup_${new Date().toISOString().slice(0, 10)}.json`;
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="${fname}"`);
    res.send(JSON.stringify(bundle));
  });

  app.post('/api/restore', (req, res) => {
    try {
      const result = restoreBackupBundle(req.body);
      res.json({ ok: true, restored: result });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Restore failed.' });
    }
  });

  // Vite middleware in dev / static dist in production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get(/^(?!\/api).*/, (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`ArthaReport local server running on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
