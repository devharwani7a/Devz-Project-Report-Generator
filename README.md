# ArthaReport — Indian Business Project Report Generator

A 100% deterministic, rule-based, local-first web application for Chartered Accountants, accounting firms, tax consultants, and bank loan consultants to prepare bank-submission-ready project reports for Indian businesses.

## Zero-AI & Local-First Guarantee

- No LLM API calls, generative text, or machine learning features.
- No cloud databases, external authentication, or telemetry.
- All financial calculations, validations, narratives, and document exports run locally via deterministic TypeScript logic.
- All user data and uploaded documents remain on the local machine inside `./data/`.

## Technology Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Recharts, Lucide Icons, offline bundled fonts (`Plus Jakarta Sans`, `Public Sans`, `IBM Plex Mono`).
- **Backend & Storage**: Express server (`server.ts`) on Vite runtime, Node.js built-in SQLite (`node:sqlite`, WAL mode, parameterized queries, explicit transactions) stored in `./data/arthareport.sqlite`. A reference Prisma schema matching the tables is provided in `prisma/schema.prisma`.
- **Validation**: Zod schemas across API routes.
- **Document Exports**:
  - **PDF (A4)**: `pdfkit` with embedded `DejaVuSans` / `DejaVuSerif` Unicode fonts (`₹` glyph support), cover page, table of contents, headers/footers, page numbering, repeating table headers, and signature block.
  - **Excel (`.xlsx`)**: `exceljs` 12-sheet workbook with live Excel formulas (`SUM`, `SUMIFS`, subtotals, Balance Sheet check, and DSCR formulas) reconciling with the calculation engine.
  - **Word (`.docx`)**: `docx` editable Word report with styled headings, narrative chapters, editable tables, headers/footers, and page numbers.

> **Runtime Note**: This application runs on the React + Vite + Express App stack on port 3000 with Node.js built-in `node:sqlite` (zero native C++ compilation dependencies).

## Installation & Commands

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Run in development mode**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000` in your browser.

3. **Run unit tests (financial engine & Indian formatting)**
   ```bash
   npm test
   ```

4. **Build and run for production**
   ```bash
   npm run build
   npm start
   ```

5. **Type-check**
   ```bash
   npm run lint
   ```

## Financial Conventions

- **Indian Financial Years**: April–March convention (`FY 2026-27` = 1 April 2026 to 31 March 2027).
- **Indian Number Formatting**: All values are stored in exact INR; rounding occurs strictly at display/export time (`Exact ₹`, `₹ in Thousands`, `₹ in Lakhs`, `₹ in Crores`).
- **Project Cost = Means of Finance**: Anticipated subsidies are separated and excluded from assured means of finance.
- **Balance Sheet Integrity**: Derived via exact double-entry roll-forward. The engine never silently inserts a balancing plug into cash, reserves, or creditors. Any manual override or mismatch displays the exact difference and probable causes.
- **DSCR Formula**: `(Profit After Tax + Depreciation + Interest on Term Loans) ÷ (Principal Repayment + Interest on Term Loans)`. Average DSCR excludes years with zero debt servicing.
- **Disclaimers**: Generated reports clearly distinguish Actual, Provisional, and Projected figures and never apply a CA seal, certification, or UDIN automatically.

## Backup & Restore

Navigate to **Settings → Local Backup & Restore** to export a complete portable JSON bundle containing all businesses, project reports, settings, audit logs, and uploaded supporting files. Before executing any restore, the server automatically creates a safety SQLite snapshot (`./data/pre-restore-<timestamp>.sqlite`).

## Project Structure

- `lib/types.ts` — Shared TypeScript domain models.
- `lib/formatting/indian.ts` — Indian numbering, scaling, and FY utilities.
- `lib/templates/sectors.ts` — All 11 business sector templates & editable non-invented narrative blocks.
- `lib/financial-model/engine.ts` — Pure deterministic financial calculation & validation engine.
- `lib/financial-model/engine.test.ts` — Automated unit tests (`node:test`).
- `lib/db/sqlite.ts` — Local SQLite persistence, transactions, audit trail, safe file path handling, and backup/restore.
- `lib/document-generation/{pdf,excel,word}.ts` — Server-side document generators.
- `server.ts` — Express REST API & Vite server entry point.
- `src/` — React desktop workbench UI.

## Attribution

Developed by **Dev Harwani**
- Phone: [+91 95293 96423](tel:+919529396423)
- Email: [devharwani7a@gmail.com](mailto:devharwani7a@gmail.com)

