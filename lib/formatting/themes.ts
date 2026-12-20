export type ReportThemeId = 'green' | 'blue' | 'purple' | 'teal' | 'burgundy' | 'slate';

export interface ReportTheme {
  id: ReportThemeId;
  label: string;
  accent: string;     // Main brand accent (headings, rules, cover bar)
  headerBg: string;   // Table header background
  subBg: string;      // Subtotal/total row light tint
  totalBg: string;    // Emphasised grand total tint
  swatch: string;     // UI swatch display hex
}

export const REPORT_THEMES: ReportTheme[] = [
  {
    id: 'green',
    label: 'Forest Green',
    accent: '#1B4332',
    headerBg: '#111B2B',
    subBg: '#ECF3EF',
    totalBg: '#D9E5DE',
    swatch: '#1B4332',
  },
  {
    id: 'blue',
    label: 'Royal Blue',
    accent: '#1E3A8A',
    headerBg: '#172554',
    subBg: '#EFF6FF',
    totalBg: '#DBEAFE',
    swatch: '#1E3A8A',
  },
  {
    id: 'purple',
    label: 'Deep Purple',
    accent: '#5B21B6',
    headerBg: '#2E1065',
    subBg: '#F5F3FF',
    totalBg: '#EDE9FE',
    swatch: '#5B21B6',
  },
  {
    id: 'teal',
    label: 'Classic Teal',
    accent: '#0F766E',
    headerBg: '#134E4A',
    subBg: '#F0FDFA',
    totalBg: '#CCFBF1',
    swatch: '#0F766E',
  },
  {
    id: 'burgundy',
    label: 'Burgundy',
    accent: '#7F1D1D',
    headerBg: '#450A0A',
    subBg: '#FEF2F2',
    totalBg: '#FEE2E2',
    swatch: '#7F1D1D',
  },
  {
    id: 'slate',
    label: 'Charcoal Slate',
    accent: '#334155',
    headerBg: '#0F172A',
    subBg: '#F1F5F9',
    totalBg: '#E2E8F0',
    swatch: '#334155',
  },
];

export function resolveReportTheme(id?: string | null): ReportTheme {
  return REPORT_THEMES.find((t) => t.id === id) || REPORT_THEMES[0];
}

export function hexNoHash(hex: string): string {
  return hex.replace(/^#/, '').toUpperCase();
}
