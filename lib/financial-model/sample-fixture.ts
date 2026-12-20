import type { ProjectReportData } from '../types';
import { createBlankProjectReport } from '../templates/sectors';

/**
 * Deterministic test fixture for automated financial engine verification ONLY.
 * Never automatically seeded into the production application database.
 */
export function buildManufacturingTestFixture(): ProjectReportData {
  const base = createBlankProjectReport({
    id: 'test-mfg-001',
    businessId: 'biz-mfg-001',
    title: 'Precision Packaging Unit Expansion — Test Fixture',
    businessName: 'Bharat Corrugators Pvt Ltd',
    category: 'MANUFACTURING',
    constitution: 'PRIVATE_LIMITED',
    proposalNatures: ['NEW_BUSINESS', 'TERM_LOAN_AND_WC'],
    projectLocation: 'MIDC Chakan, Pune, Maharashtra',
    firstProjectionYear: 2026,
    projectionYears: 5,
  });

  base.business.pan = 'AABCB1234D';
  base.business.promoters = [
    {
      id: 'p1',
      name: 'Rohan Deshmukh',
      designation: 'Managing Director',
      residentialAddress: 'Pune',
      educationalQualification: 'B.E. Mechanical',
      professionalQualification: '',
      workExperience: '12 years in industrial packaging',
      relevantBusinessExperience: '10 years',
      existingBusinessInterests: 'None',
      netWorth: 12000000,
      capitalContribution: 4000000,
      ownershipPercentage: 100,
      profileNarrative: 'Experienced manufacturing entrepreneur.',
      includeInReport: true,
    },
  ];

  // Project Cost = ₹1,00,00,000 (1 Crore)
  base.projectCosts = [
    { id: 'c1', category: 'LAND_BUILDING', subCategory: 'Building', description: 'Factory Shed', amount: 2500000 },
    { id: 'c2', category: 'PLANT_MACHINERY', subCategory: 'Machinery', description: 'Corrugation Line', amount: 5500000 },
    { id: 'c3', category: 'OTHER_FIXED_ASSETS', subCategory: 'Furniture', description: 'Office & Electricals', amount: 500000 },
    { id: 'c4', category: 'OTHER_PROJECT_EXPENSES', subCategory: 'Pre-op', description: 'Preliminary Expenses', amount: 500000 },
    { id: 'c5', category: 'WORKING_CAPITAL', subCategory: 'Initial WC', description: 'Initial Cash & WC Margin', amount: 1000000 },
  ];

  // Means of Finance = ₹1,00,00,000 (balanced!)
  base.financeSources = [
    { id: 'f1', sourceType: 'PROMOTER_CONTRIBUTION', description: 'Equity Share Capital', amount: 4000000, status: 'SANCTIONED' },
    { id: 'f2', sourceType: 'TERM_LOAN', description: 'Bank Term Loan', amount: 5000000, status: 'PROPOSED' },
    { id: 'f3', sourceType: 'WORKING_CAPITAL_LOAN', description: 'Cash Credit Limit', amount: 1000000, status: 'PROPOSED' },
  ];

  // Assets match fixed project costs (₹85,00,000)
  base.assumptions.assets = [
    {
      id: 'a1',
      category: 'BUILDING',
      description: 'Factory Shed',
      acquisitionYear: 2026,
      cost: 2500000,
      openingAccumulatedDepreciation: 0,
      depreciationMethod: 'SLM',
      depreciationRatePct: 0,
      usefulLifeYears: 25,
      salvageValue: 0,
      halfYearRuleOnAddition: false,
      isExistingAsset: false,
    },
    {
      id: 'a2',
      category: 'PLANT_MACHINERY',
      description: 'Corrugation Line',
      acquisitionYear: 2026,
      cost: 5500000,
      openingAccumulatedDepreciation: 0,
      depreciationMethod: 'WDV',
      depreciationRatePct: 15,
      usefulLifeYears: 0,
      salvageValue: 0,
      halfYearRuleOnAddition: false,
      isExistingAsset: false,
    },
    {
      id: 'a3',
      category: 'FURNITURE_FIXTURES',
      description: 'Office & Electricals',
      acquisitionYear: 2026,
      cost: 500000,
      openingAccumulatedDepreciation: 0,
      depreciationMethod: 'SLM',
      depreciationRatePct: 0,
      usefulLifeYears: 10,
      salvageValue: 0,
      halfYearRuleOnAddition: false,
      isExistingAsset: false,
    },
  ];

  // Term Loan: ₹50,00,000 @ 10% p.a., 60 months, 0 moratorium, Equal Principal, Monthly
  base.assumptions.loans = [
    {
      id: 'l1',
      name: 'Term Loan — Corrugation Line',
      amount: 5000000,
      interestRatePct: 10,
      disbursementYear: 2026,
      disbursementMonth: 1,
      moratoriumMonths: 0,
      repaymentTenureMonths: 60,
      repaymentFrequency: 'MONTHLY',
      repaymentMethod: 'EQUAL_PRINCIPAL',
      customPrincipalByYear: {},
      treatInterestInMoratoriumAsExpense: true,
    },
  ];

  // Revenue: Growth-rate method (base = 2,00,00,000, Year 1 growth = 0% -> 2 Cr, then 10% each year)
  base.assumptions.revenueMethod = 'GROWTH_RATE';
  base.assumptions.baseYearRevenue = 20000000;
  base.assumptions.revenueGrowthByYear = [0, 10, 10, 10, 10];
  base.assumptions.taxRatePctByYear = [25, 25, 25, 25, 25];
  base.assumptions.workingCapital = {
    inventoryDays: 30,
    debtorDays: 30,
    creditorDays: 20,
    workingCapitalLoanLimit: 1000000,
    workingCapitalInterestPct: 9.5,
    workingCapitalUtilisationPctByYear: [100, 100, 100, 100, 100],
    otherCurrentLiabilitiesByYear: [0, 0, 0, 0, 0],
    otherCurrentAssetsByYear: [0, 0, 0, 0, 0],
    loansAndAdvancesByYear: [0, 0, 0, 0, 0],
    investmentsByYear: [0, 0, 0, 0, 0],
    otherLiabilitiesByYear: [0, 0, 0, 0, 0],
    preliminaryExpenseAmortYears: 5,
  };

  base.assumptions.expenses = [
    { id: 'e1', key: 'rawMaterial', label: 'Raw Material', group: 'DIRECT', method: 'PERCENT_OF_REVENUE', baseValue: 55, growthRatePct: 0, byYear: [55, 55, 55, 55, 55], isManualOverrideByYear: [false, false, false, false, false] },
    { id: 'e2', key: 'power', label: 'Power & Fuel', group: 'DIRECT', method: 'PERCENT_OF_REVENUE', baseValue: 5, growthRatePct: 0, byYear: [5, 5, 5, 5, 5], isManualOverrideByYear: [false, false, false, false, false] },
    { id: 'e3', key: 'salaries', label: 'Salaries & Wages', group: 'EMPLOYEE', method: 'GROWTH_RATE', baseValue: 2400000, growthRatePct: 8, byYear: [2400000, 0, 0, 0, 0], isManualOverrideByYear: [false, false, false, false, false] },
    { id: 'e4', key: 'admin', label: 'Admin & Overheads', group: 'OPERATING', method: 'FIXED_AMOUNT', baseValue: 1200000, growthRatePct: 0, byYear: [1200000, 1200000, 1200000, 1200000, 1200000], isManualOverrideByYear: [false, false, false, false, false] },
  ];

  return base;
}
