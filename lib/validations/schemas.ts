import { z } from 'zod';

export const businessCategorySchema = z.enum([
  'MANUFACTURING',
  'TRADING',
  'SERVICES',
  'AGRICULTURE',
  'CONSTRUCTION',
  'TRANSPORT',
  'HOSPITALITY',
  'HEALTHCARE',
  'EDUCATION',
  'REAL_ESTATE',
  'OTHER',
]);

export const constitutionSchema = z.enum([
  'PROPRIETORSHIP',
  'PARTNERSHIP',
  'LLP',
  'PRIVATE_LIMITED',
  'PUBLIC_LIMITED',
  'OPC',
  'HUF',
  'SOCIETY',
  'TRUST',
  'OTHER',
]);

export const proposalNatureSchema = z.enum([
  'NEW_BUSINESS',
  'EXPANSION',
  'MODERNISATION_DIVERSIFICATION',
  'WORKING_CAPITAL',
  'TERM_LOAN',
  'TERM_LOAN_AND_WC',
]);

export const settingsSchema = z.object({
  consultantName: z.string().max(150).default(''),
  firmName: z.string().max(200).default(''),
  address: z.string().max(500).default(''),
  phone: z.string().max(50).default(''),
  email: z.string().max(150).default(''),
  registrationDetails: z.string().max(200).default(''),
  logoFilename: z.string().max(200).nullable().default(null),
  defaultProjectionYears: z.number().int().min(1).max(10).default(5),
  defaultCurrencyScale: z.enum(['RUPEES', 'THOUSANDS', 'LAKHS', 'CRORES']).default('LAKHS'),
  defaultDepreciationMethod: z.enum(['SLM', 'WDV']).default('WDV'),
  defaultReportFormat: z.enum(['PDF', 'EXCEL', 'WORD']).default('PDF'),
  defaultFirstFinancialYear: z.number().int().min(2000).max(2100).default(2026),
  coverSubtitle: z.string().max(300).default('Bank Loan Project Report'),
  footerText: z.string().max(300).default('Prepared strictly from applicant-supplied information and assumptions.'),
  disclaimerText: z.string().max(2000).default(
    'This Project Report has been compiled solely on the basis of information, data, and financial assumptions provided by the applicant. Actual and provisional figures are distinguished from projections. Projections are estimates only and are not audited, certified, or guaranteed to receive financing.'
  ),
});

export const businessCreateSchema = z.object({
  name: z.string().min(1, 'Business name is required').max(200),
  tradeName: z.string().max(200).optional().default(''),
  constitution: constitutionSchema,
  category: businessCategorySchema,
  registeredAddress: z.string().max(500).optional().default(''),
  premisesAddress: z.string().max(500).optional().default(''),
  district: z.string().max(100).optional().default(''),
  state: z.string().max(100).optional().default(''),
  pinCode: z.string().max(12).optional().default(''),
  phone: z.string().max(30).optional().default(''),
  email: z.string().max(150).optional().default(''),
  pan: z.string().max(20).optional().default(''),
  gstin: z.string().max(25).optional().default(''),
  udyamNumber: z.string().max(30).optional().default(''),
  establishmentDate: z.string().max(30).optional().default(''),
  natureOfActivity: z.string().max(300).optional().default(''),
  nicCode: z.string().max(30).optional().default(''),
  website: z.string().max(200).optional().default(''),
  locations: z.array(z.any()).optional().default([]),
  promoters: z.array(z.any()).optional().default([]),
});

export const projectCreateSchema = z.object({
  businessId: z.string().optional(),
  title: z.string().min(1, 'Report title is required').max(250),
  businessName: z.string().min(1, 'Business name is required').max(200),
  category: businessCategorySchema,
  constitution: constitutionSchema,
  proposalNatures: z.array(proposalNatureSchema).min(1, 'Select at least one proposal nature'),
  projectLocation: z.string().max(300).optional().default(''),
  firstProjectionYear: z.number().int().min(2000).max(2100).default(2026),
  projectionYears: z.number().int().min(1).max(10).default(5),
});
