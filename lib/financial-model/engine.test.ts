import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeDepreciationSchedule,
  computeDSCRRow,
  computeHistoricalBS,
  computeHistoricalPL,
  computeLoanSchedule,
  computeRevenueForYear,
  runFinancialEngine,
  validateProjectReport,
} from './engine';
import { buildManufacturingTestFixture } from './sample-fixture';
import type { LoanInput } from '../types';

test('Full manufacturing project reconciles P&L, Balance Sheet, Depreciation, Loan, and DSCR to ₹0 difference', () => {
  const project = buildManufacturingTestFixture();
  const out = runFinancialEngine(project);

  // Project cost = Means of finance = ₹1,00,00,000
  assert.equal(out.totalProjectCost, 10000000);
  assert.equal(out.totalAssuredMeansOfFinance, 10000000);
  assert.equal(out.isProjectCostBalanced, true);

  // Year 1 Revenue = ₹2,00,00,000; Direct Costs = (55% + 5%) = 60% = ₹1,20,00,000 -> GP = ₹80,00,000
  const y1 = out.projectedPL[0];
  assert.equal(y1.fyLabel, 'FY 2026-27');
  assert.equal(y1.revenueFromOperations, 20000000);
  assert.equal(y1.directCosts, 12000000);
  assert.equal(y1.grossProfit, 8000000);
  // Employee = 24L, Admin = 12L -> EBITDA = 80L - 36L = 44L
  assert.equal(y1.ebitda, 4400000);

  // Year 1 Depreciation: Building SLM (25L/25=1L) + Machinery WDV (55L*15%=8.25L) + Furniture SLM (5L/10=0.5L) = 9.75L
  assert.ok(Math.abs(y1.depreciation - 975000) < 0.01, `Expected 975000 dep, got ${y1.depreciation}`);
  // Prelim amort = 5L/5 = 1L
  assert.ok(Math.abs(y1.preliminaryAmortisation - 100000) < 0.01);

  // Year 2 Revenue = 2Cr * 1.10 = 2.2Cr
  assert.ok(Math.abs(out.projectedPL[1].revenueFromOperations - 22000000) < 0.01);

  // Term Loan: ₹50L, 60m Equal Principal monthly -> ₹10L principal/year, fully repaid at end of Year 5!
  const y1Loan = out.loanSchedulesByYear.find((l) => l.financialYear === 2026)!;
  const y5Loan = out.loanSchedulesByYear.find((l) => l.financialYear === 2030)!;
  assert.ok(Math.abs(y1Loan.principal - 1000000) < 0.5);
  assert.ok(Math.abs(y5Loan.closingBalance) < 0.5, `Loan should be fully repaid, got ${y5Loan.closingBalance}`);

  // Working Capital estimates Year 1
  const bs1 = out.projectedBS[0];
  assert.ok(Math.abs(bs1.inventory - (12000000 * 30) / 365) < 0.5);
  assert.ok(Math.abs(bs1.tradeReceivables - (20000000 * 30) / 365) < 0.5);
  assert.ok(Math.abs(bs1.tradeCreditors - (12000000 * 20) / 365) < 0.5);

  // Critical accounting rule: ALL 5 projected Balance Sheets must reconcile strictly to ₹0!
  for (const bs of out.projectedBS) {
    assert.equal(bs.isBalanced, true, `${bs.fyLabel} unbalanced by ${bs.difference}`);
    assert.ok(Math.abs(bs.difference) < 0.01, `${bs.fyLabel} diff=${bs.difference}`);
  }

  // DSCR check
  assert.equal(out.dscrRepaymentYearsCount, 5);
  assert.ok(out.averageDSCR !== null && out.averageDSCR > 0);
  const val = validateProjectReport(project, out);
  assert.equal(val.errors.length, 0, `Expected 0 errors, got: ${JSON.stringify(val.errors)}`);
});

test('Operational capacity revenue calculation respects price escalation and overrides', () => {
  const items = [
    {
      id: 'i1',
      name: 'Widget A',
      unit: 'Units',
      capacityPerYear: 10000,
      utilisationByYear: [60, 75],
      sellingPricePerUnit: 500,
      priceEscalationPct: 10,
      directCostPerUnit: 250,
    },
  ];
  const r0 = computeRevenueForYear({
    yearIndex: 0,
    method: 'OPERATIONAL_CAPACITY',
    baseYearRevenue: 0,
    prevYearRevenue: 0,
    growthRatePct: 0,
    manualOverride: null,
    items,
  });
  assert.equal(r0.revenue, 3000000); // 6000 * 500

  const r1 = computeRevenueForYear({
    yearIndex: 1,
    method: 'OPERATIONAL_CAPACITY',
    baseYearRevenue: 0,
    prevYearRevenue: r0.revenue,
    growthRatePct: 0,
    manualOverride: null,
    items,
  });
  assert.ok(Math.abs(r1.revenue - 4125000) < 0.01); // 7500 * 550

  const rOverride = computeRevenueForYear({
    yearIndex: 1,
    method: 'OPERATIONAL_CAPACITY',
    baseYearRevenue: 0,
    prevYearRevenue: r0.revenue,
    growthRatePct: 0,
    manualOverride: 5000000,
    items,
  });
  assert.equal(rOverride.revenue, 5000000);
  assert.equal(rOverride.overridden, true);
});

test('Loan EMI, zero interest, moratorium, mid-year disbursement, and zero tenure edge cases', () => {
  // 1. Standard EMI ₹12,00,000 @ 12% p.a. for 12 months monthly
  const emiLoan: LoanInput = {
    id: 'l-emi',
    name: 'EMI Loan',
    amount: 1200000,
    interestRatePct: 12,
    disbursementYear: 2026,
    disbursementMonth: 1,
    moratoriumMonths: 0,
    repaymentTenureMonths: 12,
    repaymentFrequency: 'MONTHLY',
    repaymentMethod: 'EMI',
    customPrincipalByYear: {},
    treatInterestInMoratoriumAsExpense: true,
  };
  const emiRes = computeLoanSchedule(emiLoan, [2026, 2027]);
  assert.ok(Math.abs(emiRes.yearSummaries[0].principal - 1200000) < 0.5);
  assert.ok(Math.abs(emiRes.yearSummaries[0].closingBalance) < 0.01);
  // Hand-calculated EMI for P=12L, r=1%/mo, n=12: ~106618.55/mo => total payment ~1279422.58
  assert.ok(Math.abs(emiRes.yearSummaries[0].totalDebtService - 1279422.58) < 2);

  // 2. Zero interest rate
  const zeroInt = computeLoanSchedule({ ...emiLoan, interestRatePct: 0 }, [2026]);
  assert.equal(zeroInt.yearSummaries[0].interest, 0);
  assert.ok(Math.abs(zeroInt.yearSummaries[0].principal - 1200000) < 0.01);

  // 3. Moratorium 6 months + mid-year disbursement (month 7 = Oct 2026)
  const midMor = computeLoanSchedule(
    { ...emiLoan, disbursementMonth: 7, moratoriumMonths: 6, repaymentTenureMonths: 12 },
    [2026, 2027]
  );
  // First 6 months (Oct 2026 - Mar 2027) in FY 2026-27 are all moratorium -> zero principal repaid
  assert.equal(midMor.yearSummaries[0].principal, 0);
  // Interest charged only for 6 months (not before Oct 2026!)
  assert.ok(Math.abs(midMor.yearSummaries[0].interest - 72000) < 1);
  // All principal repaid in FY 2027-28
  assert.ok(Math.abs(midMor.yearSummaries[1].closingBalance) < 0.01);

  // 4. Zero repayment tenure (interest-only, no division by zero)
  const zeroTen = computeLoanSchedule({ ...emiLoan, repaymentTenureMonths: 0 }, [2026]);
  assert.equal(zeroTen.yearSummaries[0].principal, 0);
  assert.ok(Math.abs(zeroTen.yearSummaries[0].interest - 144000) < 1);
  assert.equal(zeroTen.yearSummaries[0].closingBalance, 1200000);
});

test('Depreciation handles WDV, SLM, additions, half-year rule, salvage floor, and disposals', () => {
  const res = computeDepreciationSchedule(
    [
      {
        id: 'm1',
        category: 'PLANT_MACHINERY',
        description: 'Machine 1',
        acquisitionYear: 2026,
        cost: 1000000,
        openingAccumulatedDepreciation: 0,
        depreciationMethod: 'WDV',
        depreciationRatePct: 20,
        usefulLifeYears: 0,
        salvageValue: 0,
        halfYearRuleOnAddition: false,
        isExistingAsset: true,
      },
      {
        id: 'm2',
        category: 'VEHICLES',
        description: 'Delivery Van',
        acquisitionYear: 2027,
        cost: 800000,
        openingAccumulatedDepreciation: 0,
        depreciationMethod: 'SLM',
        depreciationRatePct: 0,
        usefulLifeYears: 8,
        salvageValue: 0,
        disposalYear: 2028,
        halfYearRuleOnAddition: true,
        isExistingAsset: false,
      },
    ],
    [2026, 2027, 2028],
    { isNewBusiness: false, firstProjectionYear: 2026, openingProjectCostFixedTotal: 0 }
  );

  // FY 2026-27: only m1 => 10L * 20% = 2L
  assert.equal(res.schedule[0].totalDepreciation, 200000);
  assert.equal(res.schedule[0].additions, 0);

  // FY 2027-28: m1 (8L * 20% = 1.6L) + m2 half-year SLM (8L/8 * 0.5 = 0.5L) = 2.1L
  assert.equal(res.schedule[1].additions, 800000);
  assert.equal(res.schedule[1].totalDepreciation, 210000);

  // FY 2028-29: m2 disposed (gross removed = 8L), only m1 (6.4L * 20% = 1.28L)
  assert.equal(res.schedule[2].disposals, 800000);
  assert.equal(res.schedule[2].totalDepreciation, 128000);
});

test('Balance sheet never silently plugs manual overrides or anticipated subsidies', () => {
  const project = buildManufacturingTestFixture();
  // Add anticipated subsidy (must NOT count as assured!)
  project.financeSources.push({
    id: 'f-sub',
    sourceType: 'SUBSIDY',
    description: 'Anticipated State Subsidy',
    amount: 500000,
    status: 'ANTICIPATED',
  });
  // Increase project cost by 5L so mismatch appears
  project.projectCosts.push({
    id: 'c-extra',
    category: 'CUSTOM',
    subCategory: 'Misc',
    description: 'Additional Equipment',
    amount: 500000,
  });
  const out = runFinancialEngine(project);
  assert.equal(out.anticipatedSubsidyAmount, 500000);
  assert.equal(out.isProjectCostBalanced, false);
  assert.equal(out.projectCostFinanceDifference, 500000);
  assert.equal(out.projectedBS[0].isBalanced, false);
  assert.ok(out.projectedBS[0].unbalancedCauses.length > 0);
  const val = validateProjectReport(project, out);
  assert.ok(val.errors.some((e) => e.id === 'cost-finance-mismatch'));
  assert.ok(val.warnings.some((w) => w.id === 'anticipated-subsidy'));

  // Manual override on Trade Receivables without offsetting entry must expose difference
  const project2 = buildManufacturingTestFixture();
  project2.assumptions.manualBalanceSheetOverrides = {
    tradeReceivables: [5000000, null, null, null, null],
  };
  const out2 = runFinancialEngine(project2);
  assert.equal(out2.projectedBS[0].isBalanced, false);
  assert.ok(out2.projectedBS[0].overriddenLines.includes('Trade Receivables'));
});

test('Edge cases: zero revenue, negative profit, negative growth, drawings exceeding profit, zero DSCR denominator', () => {
  const project = buildManufacturingTestFixture();
  project.assumptions.baseYearRevenue = 0;
  project.assumptions.revenueGrowthByYear = [-10, -10, 0, 0, 0];
  project.assumptions.drawingsOrDividendsByYear = [5000000, 0, 0, 0, 0];
  project.assumptions.loans = [];
  project.assumptions.assets = [];
  const out = runFinancialEngine(project);

  assert.equal(out.projectedPL[0].revenueFromOperations, 0);
  assert.ok(out.projectedPL[0].pat < 0); // loss situation
  assert.equal(out.projectedPL[0].incomeTax, 0); // zero tax on loss
  assert.equal(out.dscrSchedule[0].dscr, null); // zero denominator
  assert.equal(out.averageDSCR, null);
  assert.ok(out.projectedBS[0].reservesAndSurplus < -5000000); // drawings exceed profit
  // Even with losses and huge drawings, double-entry still reconciles cleanly!
  assert.equal(out.projectedBS[0].isBalanced, true);
  assert.equal(computeDSCRRow({ financialYear: 2026, pat: -500000, depreciation: 100000, interestOnTermLoans: 100000, principalRepayment: 200000 }).dscr, -1);
});

test('Historical P&L and Balance Sheet detect imbalance without silently adjusting', () => {
  const pl = computeHistoricalPL({
    sales: 1000000,
    serviceIncome: 0,
    otherOperatingIncome: 0,
    otherIncome: 50000,
    openingStock: 100000,
    purchases: 500000,
    directMaterialConsumption: 0,
    directLabour: 50000,
    manufacturingExpenses: 0,
    closingStock: 150000,
    salaries: 100000,
    rent: 60000,
    electricity: 20000,
    repairsMaintenance: 0,
    adminExpenses: 20000,
    sellingExpenses: 0,
    transportation: 0,
    insurance: 0,
    otherOperatingExpenses: 0,
    interest: 30000,
    depreciation: 40000,
    otherNonOperatingExpenses: 0,
    incomeTax: 50000,
    useDirectTotals: false,
  });
  assert.equal(pl.totalRevenue, 1000000);
  assert.equal(pl.totalDirectCost, 500000);
  assert.equal(pl.grossProfit, 500000);
  assert.equal(pl.ebitda, 350000); // 500k + 50k - 200k
  assert.equal(pl.ebit, 310000);
  assert.equal(pl.pbt, 280000);
  assert.equal(pl.pat, 230000);

  const bsUnbal = computeHistoricalBS({
    capital: 500000,
    reservesAndSurplus: 0,
    longTermBorrowings: 0,
    shortTermBorrowings: 0,
    tradePayables: 100000,
    otherCurrentLiabilities: 0,
    otherLiabilities: 0,
    grossFixedAssets: 400000,
    accumulatedDepreciation: 50000,
    investments: 0,
    inventory: 100000,
    tradeReceivables: 100000,
    cashAndBank: 100000,
    loansAndAdvances: 0,
    otherCurrentAssets: 0,
    otherAssets: 0,
    adjustmentAmount: 0,
    adjustmentNote: '',
  });
  // Assets = 350k + 300k = 650k; E&L = 600k -> diff = +50k
  assert.equal(bsUnbal.totalAssets, 650000);
  assert.equal(bsUnbal.totalEquityAndLiabilities, 600000);
  assert.equal(bsUnbal.difference, 50000);
  assert.equal(bsUnbal.isBalanced, false);
});
