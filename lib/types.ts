export type BusinessCategory =
  | 'MANUFACTURING'
  | 'TRADING'
  | 'SERVICES'
  | 'AGRICULTURE'
  | 'CONSTRUCTION'
  | 'TRANSPORT'
  | 'HOSPITALITY'
  | 'HEALTHCARE'
  | 'EDUCATION'
  | 'REAL_ESTATE'
  | 'OTHER';

export type ConstitutionType =
  | 'PROPRIETORSHIP'
  | 'PARTNERSHIP'
  | 'LLP'
  | 'PRIVATE_LIMITED'
  | 'PUBLIC_LIMITED'
  | 'OPC'
  | 'HUF'
  | 'SOCIETY'
  | 'TRUST'
  | 'OTHER';

export type ProposalNature =
  | 'NEW_BUSINESS'
  | 'EXPANSION'
  | 'MODERNISATION_DIVERSIFICATION'
  | 'WORKING_CAPITAL'
  | 'TERM_LOAN'
  | 'TERM_LOAN_AND_WC';

export type ReportStatus = 'DRAFT' | 'IN_REVIEW' | 'COMPLETED';

export type CurrencyScale = 'RUPEES' | 'THOUSANDS' | 'LAKHS' | 'CRORES';

export type DepreciationMethod = 'SLM' | 'WDV';

export type RepaymentFrequency = 'MONTHLY' | 'QUARTERLY' | 'HALF_YEARLY' | 'ANNUAL';

export type RepaymentMethod = 'EMI' | 'EQUAL_PRINCIPAL' | 'CUSTOM';

export type SubsidyStatus = 'SANCTIONED' | 'PROPOSED' | 'ANTICIPATED';

export type ValueSource = 'MANUAL' | 'CALCULATED' | 'IMPORTED' | 'OVERRIDE';

export type ExpenseMethod = 'PERCENT_OF_REVENUE' | 'FIXED_AMOUNT' | 'GROWTH_RATE' | 'PER_UNIT';

export type RevenueMethod = 'GROWTH_RATE' | 'OPERATIONAL_CAPACITY';

export type HistoricalStatementStatus = 'ACTUAL' | 'PROVISIONAL';

export interface AppSettings {
  consultantName: string;
  firmName: string;
  address: string;
  phone: string;
  email: string;
  registrationDetails: string;
  logoFilename: string | null;
  defaultProjectionYears: number;
  defaultCurrencyScale: CurrencyScale;
  defaultDepreciationMethod: DepreciationMethod;
  defaultReportFormat: 'PDF' | 'EXCEL' | 'WORD';
  defaultFirstFinancialYear: number;
  coverSubtitle: string;
  footerText: string;
  disclaimerText: string;
}

export interface BusinessLocation {
  id: string;
  label: string;
  address: string;
  district: string;
  state: string;
  pinCode: string;
  ownershipStatus: 'OWNED' | 'LEASED' | 'RENTED' | 'PROPOSED';
}

export interface Promoter {
  id: string;
  name: string;
  designation: string;
  residentialAddress: string;
  educationalQualification: string;
  professionalQualification: string;
  workExperience: string;
  relevantBusinessExperience: string;
  existingBusinessInterests: string;
  netWorth: number;
  capitalContribution: number;
  ownershipPercentage: number;
  profileNarrative: string;
  includeInReport: boolean;
}

export interface BusinessProfile {
  id: string;
  name: string;
  tradeName: string;
  constitution: ConstitutionType;
  category: BusinessCategory;
  registeredAddress: string;
  premisesAddress: string;
  district: string;
  state: string;
  pinCode: string;
  phone: string;
  email: string;
  pan: string;
  gstin: string;
  udyamNumber: string;
  establishmentDate: string;
  natureOfActivity: string;
  nicCode: string;
  website: string;
  locations: BusinessLocation[];
  promoters: Promoter[];
  createdAt?: string;
  updatedAt?: string;
}

export interface ProjectCostItem {
  id: string;
  category:
    | 'LAND_BUILDING'
    | 'PLANT_MACHINERY'
    | 'OTHER_FIXED_ASSETS'
    | 'OTHER_PROJECT_EXPENSES'
    | 'WORKING_CAPITAL'
    | 'CUSTOM';
  subCategory: string;
  description: string;
  amount: number;
}

export interface FinanceSource {
  id: string;
  sourceType:
    | 'PROMOTER_CONTRIBUTION'
    | 'PARTNER_DIRECTOR_CONTRIBUTION'
    | 'TERM_LOAN'
    | 'WORKING_CAPITAL_LOAN'
    | 'UNSECURED_LOAN'
    | 'SUBSIDY'
    | 'OTHER';
  description: string;
  amount: number;
  status: SubsidyStatus;
}

export interface ImplementationMilestone {
  id: string;
  milestone: string;
  targetDate: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';
  remarks: string;
}

export interface OperationalItem {
  id: string;
  name: string;
  unit: string;
  capacityPerYear: number;
  utilisationByYear: number[]; // % 0-100 per projection year
  sellingPricePerUnit: number;
  priceEscalationPct: number;
  directCostPerUnit: number;
  secondaryValue?: number; // e.g. trips/month, rooms/seats, acreage, credit days
  purchasePricePerUnit?: number;
  notes?: string;
}

export interface TechnicalOperationalData {
  descriptionOfActivity: string;
  productsOrServicesSummary: string;
  targetCustomers: string;
  targetGeographicalMarket: string;
  marketingStrategy: string;
  salesChannels: string;
  existingCompetition: string;
  competitiveAdvantages: string;
  expectedDemand: string;
  rawMaterialAvailability: string;
  labourAvailability: string;
  utilitiesRequired: string;
  infrastructureSummary: string;
  operationalRequirements: string;
  // Sector-specific structured fields
  customFields: Array<{ key: string; label: string; value: string }>;
  items: OperationalItem[];
  // Land / building / manpower details
  landDetails: string;
  buildingDetails: string;
  premisesStatus: 'OWNED' | 'LEASED' | 'RENTED' | 'PROPOSED';
  totalEmployees: number;
  skilledEmployees: number;
  unskilledEmployees: number;
  // Trading / Manufacturing cycle helpers
  productionCycleDays: number;
  inventoryHoldingDays: number;
  supplierCreditDays: number;
  customerCreditDays: number;
  // Agriculture / Real Estate / Sector notes
  landAreaNote: string;
  leaseOrOwnershipNote: string;
  implementationMilestones: ImplementationMilestone[];
}

export interface BusinessBackground {
  historyNarrative: string;
  existingProductsServices: string;
  existingCustomerBase: string;
  existingInfrastructure: string;
  existingTurnoverSummary: string;
  reasonForFinance: string;
  businessOpportunity: string;
  projectObjectives: string;
  proposedCommencementDate: string;
  commercialOperationsDate: string;
  originalCommencementDate: string;
  yearsOfOperation: number;
}

export interface HistoricalPL {
  sales: number;
  serviceIncome: number;
  otherOperatingIncome: number;
  otherIncome: number;
  openingStock: number;
  purchases: number;
  directMaterialConsumption: number;
  directLabour: number;
  manufacturingExpenses: number;
  closingStock: number;
  salaries: number;
  rent: number;
  electricity: number;
  repairsMaintenance: number;
  adminExpenses: number;
  sellingExpenses: number;
  transportation: number;
  insurance: number;
  otherOperatingExpenses: number;
  interest: number;
  depreciation: number;
  otherNonOperatingExpenses: number;
  incomeTax: number;
  useDirectTotals: boolean;
  directTotalRevenue?: number;
  directTotalDirectCost?: number;
  directTotalOperatingExp?: number;
  source?: ValueSource;
}

export interface HistoricalBS {
  capital: number;
  reservesAndSurplus: number;
  longTermBorrowings: number;
  shortTermBorrowings: number;
  tradePayables: number;
  otherCurrentLiabilities: number;
  otherLiabilities: number;
  grossFixedAssets: number;
  accumulatedDepreciation: number;
  investments: number;
  inventory: number;
  tradeReceivables: number;
  cashAndBank: number;
  loansAndAdvances: number;
  otherCurrentAssets: number;
  otherAssets: number;
  adjustmentAmount: number;
  adjustmentNote: string;
  source?: ValueSource;
}

export interface HistoricalFinancialYear {
  id: string;
  financialYear: number; // e.g., 2025 represents FY 2025-26
  status: HistoricalStatementStatus;
  pl: HistoricalPL;
  bs: HistoricalBS;
}

export interface LoanInput {
  id: string;
  name: string;
  amount: number;
  interestRatePct: number; // annual %
  disbursementYear: number; // e.g. 2026
  disbursementMonth: number; // 1 = Apr, ..., 12 = Mar (Indian FY month index)
  moratoriumMonths: number;
  repaymentTenureMonths: number;
  repaymentFrequency: RepaymentFrequency;
  repaymentMethod: RepaymentMethod;
  customPrincipalByYear: Record<number, number>; // FY start year -> principal paid
  isWorkingCapital?: boolean;
  treatInterestInMoratoriumAsExpense: boolean;
}

export interface AssetInput {
  id: string;
  category:
    | 'LAND'
    | 'BUILDING'
    | 'PLANT_MACHINERY'
    | 'FURNITURE_FIXTURES'
    | 'VEHICLES'
    | 'COMPUTERS'
    | 'ELECTRICAL'
    | 'OTHER';
  description: string;
  acquisitionYear: number; // FY start year; < firstProjectionYear means existing opening asset
  cost: number;
  openingAccumulatedDepreciation: number;
  depreciationMethod: DepreciationMethod;
  depreciationRatePct: number; // used for WDV (or if user prefers rate for SLM)
  usefulLifeYears: number; // used for SLM
  salvageValue: number;
  disposalYear?: number | null;
  disposalProceeds?: number;
  halfYearRuleOnAddition: boolean;
  isExistingAsset: boolean;
}

export interface ExpenseLineAssumption {
  id: string;
  key: string;
  label: string;
  group: 'DIRECT' | 'EMPLOYEE' | 'OPERATING';
  method: ExpenseMethod;
  baseValue: number; // % if PERCENT_OF_REVENUE, INR if FIXED/GROWTH/PER_UNIT
  growthRatePct: number; // used when method = GROWTH_RATE
  byYear: number[]; // explicit year-wise value (overrides default formula when populated)
  isManualOverrideByYear: boolean[];
}

export interface FinancialAssumptions {
  revenueMethod: RevenueMethod;
  baseYearRevenue: number;
  revenueBaseSource: 'MANUAL' | 'HISTORICAL';
  revenueGrowthByYear: number[]; // % per projection year
  revenueOverrides: Array<number | null>; // manual override per year
  otherIncomeByYear: number[];
  expenses: ExpenseLineAssumption[];
  taxRatePctByYear: number[];
  taxOverrides: Array<number | null>;
  carryForwardLoss: boolean;
  drawingsOrDividendsByYear: number[];
  additionalCapitalByYear: number[];
  workingCapital: {
    inventoryDays: number;
    debtorDays: number;
    creditorDays: number;
    workingCapitalLoanLimit: number;
    workingCapitalInterestPct: number;
    workingCapitalUtilisationPctByYear: number[];
    otherCurrentLiabilitiesByYear: number[];
    otherCurrentAssetsByYear: number[];
    loansAndAdvancesByYear: number[];
    investmentsByYear: number[];
    otherLiabilitiesByYear: number[];
    preliminaryExpenseAmortYears: number; // 0 = do not amortise
  };
  useOpeningFromHistorical: boolean;
  openingOverrides: {
    cashAndBank: number | null;
    capital: number | null;
    reservesAndSurplus: number | null;
  };
  // Manual overrides keyed by lineKey -> array of nullable overrides per year
  manualBalanceSheetOverrides: Record<string, Array<number | null>>;
  manualAdjustmentByYear: number[];
  manualAdjustmentNotesByYear: string[];
  loans: LoanInput[];
  assets: AssetInput[];
}

export interface NarrativeChapter {
  id: string;
  sectionKey: string;
  title: string;
  content: string;
  sortOrder: number;
  included: boolean;
  isOptional: boolean;
  customTable?: {
    headers: string[];
    rows: string[][];
  } | null;
  imageFilename?: string | null;
}

export interface SupportingDocument {
  id: string;
  fileName: string;
  storedName: string;
  fileType: string;
  docCategory: string;
  fileSize: number;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  projectReportId: string;
  entityType: string;
  entityId: string;
  fieldName: string;
  oldValue: string;
  newValue: string;
  reason?: string;
  updatedAt: string;
}

export interface ProjectReportData {
  id: string;
  businessId: string;
  title: string;
  businessCategory: BusinessCategory;
  proposalNatures: ProposalNature[];
  constitution: ConstitutionType;
  projectLocation: string;
  firstProjectionYear: number; // e.g. 2026 => FY 2026-27
  projectionYears: number; // default 5
  status: ReportStatus;
  business: BusinessProfile;
  background: BusinessBackground;
  technical: TechnicalOperationalData;
  projectCosts: ProjectCostItem[];
  financeSources: FinanceSource[];
  historicalFinancials: HistoricalFinancialYear[];
  assumptions: FinancialAssumptions;
  narratives: NarrativeChapter[];
  documents: SupportingDocument[];
  createdAt?: string;
  updatedAt?: string;
}

// ============================================================
// Calculation Engine Outputs
// ============================================================

export interface HistoricalPLComputed extends HistoricalPL {
  totalRevenue: number;
  totalDirectCost: number;
  grossProfit: number;
  totalOperatingExpenses: number;
  ebitda: number;
  ebit: number;
  pbt: number;
  pat: number;
}

export interface HistoricalBSComputed extends HistoricalBS {
  netFixedAssets: number;
  totalCurrentAssets: number;
  totalAssets: number;
  totalEquity: number;
  totalCurrentLiabilities: number;
  totalEquityAndLiabilities: number;
  difference: number; // Assets - Equity & Liabilities (0 when balanced)
  isBalanced: boolean;
}

export interface DepreciationAssetYearRow {
  assetId: string;
  description: string;
  category: string;
  method: DepreciationMethod;
  rateOrLifeLabel: string;
  openingWDV: number;
  addition: number;
  disposal: number;
  depreciation: number;
  closingWDV: number;
}

export interface DepreciationYearSchedule {
  financialYear: number;
  fyLabel: string;
  openingGrossBlock: number;
  additions: number;
  disposals: number;
  closingGrossBlock: number;
  openingAccumulatedDep: number;
  totalDepreciation: number;
  closingAccumulatedDep: number;
  closingNetBlock: number;
  assets: DepreciationAssetYearRow[];
}

export interface LoanPeriodRow {
  periodIndex: number;
  financialYear: number;
  fyLabel: string;
  monthIndexInFY: number; // 1..12
  dateLabel: string;
  openingBalance: number;
  disbursement: number;
  interest: number;
  principal: number;
  totalPayment: number;
  closingBalance: number;
  isMoratorium: boolean;
}

export interface LoanYearSummary {
  loanId: string;
  loanName: string;
  financialYear: number;
  fyLabel: string;
  openingBalance: number;
  disbursement: number;
  interest: number;
  principal: number;
  totalDebtService: number;
  closingBalance: number;
  periods: LoanPeriodRow[];
}

export interface ProjectedPLYear {
  financialYear: number;
  fyLabel: string;
  revenueFromOperations: number;
  isRevenueOverridden: boolean;
  revenueFormulaNote: string;
  otherIncome: number;
  totalIncome: number;
  directCosts: number;
  grossProfit: number;
  grossProfitMarginPct: number;
  employeeExpenses: number;
  otherOperatingExpenses: number;
  expenseBreakdown: Array<{ key: string; label: string; group: string; amount: number; overridden: boolean }>;
  ebitda: number;
  ebitdaMarginPct: number;
  depreciation: number;
  preliminaryAmortisation: number;
  ebit: number;
  termLoanInterest: number;
  workingCapitalInterest: number;
  totalFinanceCosts: number;
  pbt: number;
  taxableIncome: number;
  taxRatePct: number;
  incomeTax: number;
  isTaxOverridden: boolean;
  pat: number;
  netProfitMarginPct: number;
}

export interface ProjectedBSYear {
  financialYear: number;
  fyLabel: string;
  // Equity & Liabilities
  shareCapital: number;
  additionalCapitalCumulative: number;
  reservesAndSurplus: number;
  totalEquity: number;
  termLoansClosing: number;
  unsecuredLoans: number;
  subsidyReserve: number;
  otherNonCurrentLiabilities: number;
  workingCapitalBorrowings: number;
  tradeCreditors: number;
  otherCurrentLiabilities: number;
  totalCurrentLiabilities: number;
  totalEquityAndLiabilities: number;
  // Assets
  grossFixedAssets: number;
  accumulatedDepreciation: number;
  netFixedAssets: number;
  investments: number;
  preliminaryExpensesClosing: number;
  inventory: number;
  tradeReceivables: number;
  cashAndBank: number;
  loansAndAdvances: number;
  otherCurrentAssets: number;
  totalCurrentAssets: number;
  manualAdjustment: number;
  manualAdjustmentNote: string;
  totalAssets: number;
  // Reconciliation
  difference: number; // totalAssets - totalEquityAndLiabilities
  isBalanced: boolean;
  unbalancedCauses: string[];
  overriddenLines: string[];
}

export interface DSCRYearRow {
  financialYear: number;
  fyLabel: string;
  pat: number;
  depreciation: number;
  interestOnTermLoans: number;
  cashAccrualAvailable: number;
  principalRepayment: number;
  totalDebtService: number;
  dscr: number | null; // null if totalDebtService === 0
  statusNote: string;
}

export interface ProjectionOutput {
  years: number[];
  fyLabels: string[];
  totalProjectCost: number;
  totalMeansOfFinance: number;
  totalAssuredMeansOfFinance: number;
  anticipatedSubsidyAmount: number;
  projectCostFinanceDifference: number;
  isProjectCostBalanced: boolean;
  projectCostByCategory: Record<string, number>;
  financeByType: Record<string, number>;
  openingBalanceSheet: ProjectedBSYear;
  historicalPL: Array<{ financialYear: number; fyLabel: string; status: HistoricalStatementStatus; data: HistoricalPLComputed }>;
  historicalBS: Array<{ financialYear: number; fyLabel: string; status: HistoricalStatementStatus; data: HistoricalBSComputed }>;
  depreciationSchedule: DepreciationYearSchedule[];
  loanSchedulesByYear: LoanYearSummary[];
  allLoanPeriodRows: Record<string, LoanPeriodRow[]>;
  projectedPL: ProjectedPLYear[];
  projectedBS: ProjectedBSYear[];
  dscrSchedule: DSCRYearRow[];
  averageDSCR: number | null; // Weighted: sum(cash accrual) / sum(debt service) over debt service years
  simpleAverageDSCR: number | null;
  dscrRepaymentYearsCount: number;
  dscrFormulaNote: string;
  totalUnitsByYear: number[];
}

export interface ValidationIssue {
  id: string;
  severity: 'ERROR' | 'WARNING' | 'RECOMMENDATION';
  section: string;
  title: string;
  detail: string;
  stepKey: string;
}

export interface ValidationResult {
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
  recommendations: ValidationIssue[];
  completenessPercent: number;
  completedSections: number;
  totalSections: number;
}
