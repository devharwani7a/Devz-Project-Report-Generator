import type {
  AssetInput,
  DepreciationAssetYearRow,
  DepreciationYearSchedule,
  DSCRYearRow,
  HistoricalBS,
  HistoricalBSComputed,
  HistoricalPL,
  HistoricalPLComputed,
  LoanInput,
  LoanPeriodRow,
  LoanYearSummary,
  ProjectedBSYear,
  ProjectedPLYear,
  ProjectionOutput,
  ProjectReportData,
  ValidationIssue,
  ValidationResult,
} from '../types';
import { formatFYLabel, formatFYMonth, round2 } from '../formatting/indian';
import { isExistingBusinessProposal } from '../templates/sectors';

const BALANCE_TOLERANCE = 1; // ₹1 tolerance for display rounding edge cases

/**
 * Pure helper: computes totals and derived subtotals for a Historical Profit & Loss statement.
 */
export function computeHistoricalPL(pl: HistoricalPL): HistoricalPLComputed {
  const totalRevenue = pl.useDirectTotals && pl.directTotalRevenue !== undefined
    ? Number(pl.directTotalRevenue) || 0
    : (Number(pl.sales) || 0) +
      (Number(pl.serviceIncome) || 0) +
      (Number(pl.otherOperatingIncome) || 0);

  const otherIncome = Number(pl.otherIncome) || 0;

  const totalDirectCost = pl.useDirectTotals && pl.directTotalDirectCost !== undefined
    ? Number(pl.directTotalDirectCost) || 0
    : (Number(pl.openingStock) || 0) +
      (Number(pl.purchases) || 0) +
      (Number(pl.directMaterialConsumption) || 0) +
      (Number(pl.directLabour) || 0) +
      (Number(pl.manufacturingExpenses) || 0) -
      (Number(pl.closingStock) || 0);

  const grossProfit = totalRevenue - totalDirectCost;

  const totalOperatingExpenses = pl.useDirectTotals && pl.directTotalOperatingExp !== undefined
    ? Number(pl.directTotalOperatingExp) || 0
    : (Number(pl.salaries) || 0) +
      (Number(pl.rent) || 0) +
      (Number(pl.electricity) || 0) +
      (Number(pl.repairsMaintenance) || 0) +
      (Number(pl.adminExpenses) || 0) +
      (Number(pl.sellingExpenses) || 0) +
      (Number(pl.transportation) || 0) +
      (Number(pl.insurance) || 0) +
      (Number(pl.otherOperatingExpenses) || 0);

  const ebitda = grossProfit + otherIncome - totalOperatingExpenses;
  const depreciation = Number(pl.depreciation) || 0;
  const ebit = ebitda - depreciation;
  const interest = Number(pl.interest) || 0;
  const otherNonOp = Number(pl.otherNonOperatingExpenses) || 0;
  const pbt = ebit - interest - otherNonOp;
  const incomeTax = Number(pl.incomeTax) || 0;
  const pat = pbt - incomeTax;

  return {
    ...pl,
    totalRevenue,
    totalDirectCost,
    grossProfit,
    totalOperatingExpenses,
    ebitda,
    ebit,
    pbt,
    pat,
  };
}

/**
 * Pure helper: computes totals and difference for a Historical Balance Sheet.
 * Never silently adjusts retained earnings or any other line to force balance.
 */
export function computeHistoricalBS(bs: HistoricalBS): HistoricalBSComputed {
  const netFixedAssets = (Number(bs.grossFixedAssets) || 0) - (Number(bs.accumulatedDepreciation) || 0);
  const totalCurrentAssets =
    (Number(bs.inventory) || 0) +
    (Number(bs.tradeReceivables) || 0) +
    (Number(bs.cashAndBank) || 0) +
    (Number(bs.loansAndAdvances) || 0) +
    (Number(bs.otherCurrentAssets) || 0);

  const totalAssets =
    netFixedAssets +
    (Number(bs.investments) || 0) +
    totalCurrentAssets +
    (Number(bs.otherAssets) || 0) +
    (Number(bs.adjustmentAmount) || 0);

  const totalEquity = (Number(bs.capital) || 0) + (Number(bs.reservesAndSurplus) || 0);
  const totalCurrentLiabilities =
    (Number(bs.shortTermBorrowings) || 0) +
    (Number(bs.tradePayables) || 0) +
    (Number(bs.otherCurrentLiabilities) || 0);

  const totalEquityAndLiabilities =
    totalEquity +
    (Number(bs.longTermBorrowings) || 0) +
    totalCurrentLiabilities +
    (Number(bs.otherLiabilities) || 0);

  const difference = totalAssets - totalEquityAndLiabilities;

  return {
    ...bs,
    netFixedAssets,
    totalCurrentAssets,
    totalAssets,
    totalEquity,
    totalCurrentLiabilities,
    totalEquityAndLiabilities,
    difference,
    isBalanced: Math.abs(difference) <= BALANCE_TOLERANCE,
  };
}

/**
 * Calculates revenue for a single projection year using either Growth-Rate or Operational Capacity method.
 */
export function computeRevenueForYear(params: {
  yearIndex: number;
  method: ProjectReportData['assumptions']['revenueMethod'];
  baseYearRevenue: number;
  prevYearRevenue: number;
  growthRatePct: number;
  manualOverride: number | null | undefined;
  items: ProjectReportData['technical']['items'];
}): { revenue: number; overridden: boolean; formulaNote: string; totalUnits: number } {
  const { yearIndex, method, baseYearRevenue, prevYearRevenue, growthRatePct, manualOverride, items } = params;

  if (manualOverride !== null && manualOverride !== undefined && Number.isFinite(manualOverride)) {
    return {
      revenue: Math.max(0, manualOverride),
      overridden: true,
      formulaNote: 'Manual override applied',
      totalUnits: 0,
    };
  }

  if (method === 'OPERATIONAL_CAPACITY' && items.length > 0) {
    let totalRevenue = 0;
    let totalUnits = 0;
    for (const item of items) {
      const cap = Math.max(0, Number(item.capacityPerYear) || 0);
      const util = Math.max(0, Number(item.utilisationByYear?.[yearIndex] ?? item.utilisationByYear?.[0] ?? 0)) / 100;
      const escalation = Math.max(-99, Number(item.priceEscalationPct) || 0) / 100;
      const basePrice = Math.max(0, Number(item.sellingPricePerUnit) || 0);
      const effectivePrice = basePrice * Math.pow(1 + escalation, yearIndex);
      const effectiveUnits = cap * util;
      totalUnits += effectiveUnits;
      totalRevenue += effectiveUnits * effectivePrice;
    }
    return {
      revenue: Math.max(0, totalRevenue),
      overridden: false,
      formulaNote: 'Sum of (Capacity × Utilisation % × Selling Price)',
      totalUnits,
    };
  }

  const base = yearIndex === 0 ? Math.max(0, Number(baseYearRevenue) || 0) : Math.max(0, prevYearRevenue);
  const g = (Number(growthRatePct) || 0) / 100;
  const computed = Math.max(0, base * (1 + g));
  return {
    revenue: computed,
    overridden: false,
    formulaNote:
      yearIndex === 0
        ? `Base Year (${base.toFixed(0)}) × (1 + ${growthRatePct || 0}%)`
        : `Prior Year × (1 + ${growthRatePct || 0}%)`,
    totalUnits: 0,
  };
}

/**
 * Pure helper: Computes SLM or WDV depreciation schedule across all projection years.
 * Clearly tracks opening block, incremental additions, disposals (at WDV), and closing block.
 */
export function computeDepreciationSchedule(
  assets: AssetInput[],
  years: number[],
  options: { isNewBusiness: boolean; firstProjectionYear: number; openingProjectCostFixedTotal: number }
): {
  schedule: DepreciationYearSchedule[];
  cashCapexByYear: number[];
  disposalBookValueByYear: number[];
  disposalGrossByYear: number[];
  disposalAccumDepByYear: number[];
  openingGrossFromAssets: number;
  openingAccumFromAssets: number;
} {
  // Maintain mutable per-asset rolling state inside this pure function
  interface AssetState {
    asset: AssetInput;
    grossCost: number;
    accumDep: number;
    wdv: number;
    active: boolean;
  }

  const firstYear = options.firstProjectionYear;
  const states: AssetState[] = assets.map((asset) => {
    const isOpening = asset.isExistingAsset || asset.acquisitionYear < firstYear || (options.isNewBusiness && asset.acquisitionYear === firstYear);
    if (isOpening) {
      const accum = Math.max(0, Math.min(Number(asset.cost) || 0, Number(asset.openingAccumulatedDepreciation) || 0));
      return {
        asset,
        grossCost: Math.max(0, Number(asset.cost) || 0),
        accumDep: accum,
        wdv: Math.max(0, (Number(asset.cost) || 0) - accum),
        active: true,
      };
    }
    return {
      asset,
      grossCost: 0,
      accumDep: 0,
      wdv: 0,
      active: false,
    };
  });

  const openingGrossFromAssets = states.reduce((s, st) => s + st.grossCost, 0);
  const openingAccumFromAssets = states.reduce((s, st) => s + st.accumDep, 0);

  const schedule: DepreciationYearSchedule[] = [];
  const cashCapexByYear: number[] = [];
  const disposalBookValueByYear: number[] = [];
  const disposalGrossByYear: number[] = [];
  const disposalAccumDepByYear: number[] = [];

  for (let yi = 0; yi < years.length; yi++) {
    const fy = years[yi];
    let openingGrossBlock = 0;
    let additions = 0;
    let disposalsGross = 0;
    let disposalsAccumDep = 0;
    let disposalsBookValue = 0;
    let openingAccumulatedDep = 0;
    let totalDepreciation = 0;
    const rows: DepreciationAssetYearRow[] = [];

    for (const st of states) {
      const a = st.asset;
      const cost = Math.max(0, Number(a.cost) || 0);
      const salvage = Math.max(0, Math.min(cost, Number(a.salvageValue) || 0));

      // Check if disposed prior to this year
      if (a.disposalYear && a.disposalYear < fy) {
        st.active = false;
        continue;
      }

      let addedThisYear = 0;
      const acquiredThisYearAsNewCapex =
        !st.active &&
        !a.isExistingAsset &&
        a.acquisitionYear === fy;

      if (acquiredThisYearAsNewCapex) {
        addedThisYear = cost;
        st.grossCost = cost;
        st.accumDep = 0;
        st.wdv = cost;
        st.active = true;
      }

      if (!st.active) continue;

      const openGross = acquiredThisYearAsNewCapex ? 0 : st.grossCost;
      const openAccum = acquiredThisYearAsNewCapex ? 0 : st.accumDep;
      const openWDV = acquiredThisYearAsNewCapex ? 0 : st.wdv;

      openingGrossBlock += openGross;
      openingAccumulatedDep += openAccum;
      additions += addedThisYear;

      // Disposal in this FY
      if (a.disposalYear && a.disposalYear === fy) {
        disposalsGross += st.grossCost;
        disposalsAccumDep += st.accumDep;
        disposalsBookValue += st.wdv;
        rows.push({
          assetId: a.id,
          description: a.description || a.category,
          category: a.category,
          method: a.depreciationMethod,
          rateOrLifeLabel: a.depreciationMethod === 'SLM' ? `${a.usefulLifeYears} yrs` : `${a.depreciationRatePct}% WDV`,
          openingWDV: openWDV,
          addition: addedThisYear,
          disposal: st.wdv,
          depreciation: 0,
          closingWDV: 0,
        });
        st.grossCost = 0;
        st.accumDep = 0;
        st.wdv = 0;
        st.active = false;
        continue;
      }

      // Calculate annual depreciation
      let dep = 0;
      const basisForDep = openWDV + addedThisYear;
      const maxDep = Math.max(0, basisForDep - salvage);

      if (a.category === 'LAND' || maxDep <= 0) {
        dep = 0;
      } else if (a.depreciationMethod === 'SLM') {
        const depreciableBase = Math.max(0, cost - salvage);
        if (Number(a.usefulLifeYears) > 0) {
          dep = depreciableBase / Number(a.usefulLifeYears);
        } else if (Number(a.depreciationRatePct) > 0) {
          dep = depreciableBase * (Number(a.depreciationRatePct) / 100);
        }
      } else {
        // WDV
        const rate = Math.max(0, Number(a.depreciationRatePct) || 0) / 100;
        dep = basisForDep * rate;
      }

      if (acquiredThisYearAsNewCapex && a.halfYearRuleOnAddition) {
        dep = dep * 0.5;
      }

      dep = Math.min(maxDep, Math.max(0, dep));
      st.accumDep += dep;
      st.wdv = Math.max(0, st.grossCost - st.accumDep);
      totalDepreciation += dep;

      rows.push({
        assetId: a.id,
        description: a.description || a.category,
        category: a.category,
        method: a.depreciationMethod,
        rateOrLifeLabel:
          a.category === 'LAND'
            ? 'Non-depreciable'
            : a.depreciationMethod === 'SLM'
              ? `${a.usefulLifeYears > 0 ? `${a.usefulLifeYears} yrs` : `${a.depreciationRatePct}%`} SLM`
              : `${a.depreciationRatePct}% WDV`,
        openingWDV: openWDV,
        addition: addedThisYear,
        disposal: 0,
        depreciation: dep,
        closingWDV: st.wdv,
      });
    }

    const closingGrossBlock = openingGrossBlock + additions - disposalsGross;
    const closingAccumulatedDep = openingAccumulatedDep + totalDepreciation - disposalsAccumDep;
    const closingNetBlock = closingGrossBlock - closingAccumulatedDep;

    cashCapexByYear.push(additions);
    disposalBookValueByYear.push(disposalsBookValue);
    disposalGrossByYear.push(disposalsGross);
    disposalAccumDepByYear.push(disposalsAccumDep);

    schedule.push({
      financialYear: fy,
      fyLabel: formatFYLabel(fy),
      openingGrossBlock,
      additions,
      disposals: disposalsGross,
      closingGrossBlock,
      openingAccumulatedDep,
      totalDepreciation,
      closingAccumulatedDep,
      closingNetBlock,
      assets: rows,
    });
  }

  return {
    schedule,
    cashCapexByYear,
    disposalBookValueByYear,
    disposalGrossByYear,
    disposalAccumDepByYear,
    openingGrossFromAssets,
    openingAccumFromAssets,
  };
}

function getFrequencyMonths(freq: LoanInput['repaymentFrequency']): number {
  switch (freq) {
    case 'MONTHLY':
      return 1;
    case 'QUARTERLY':
      return 3;
    case 'HALF_YEARLY':
      return 6;
    case 'ANNUAL':
    default:
      return 12;
  }
}

/**
 * Pure helper: Month-by-month deterministic loan repayment schedule aggregated to Indian FYs.
 * Supports EMI, Equal Principal, and Custom repayment, moratorium, mid-year disbursement,
 * zero interest, zero tenure, and multiple frequencies.
 */
export function computeLoanSchedule(
  loan: LoanInput,
  years: number[]
): { yearSummaries: LoanYearSummary[]; periodRows: LoanPeriodRow[] } {
  const principalAmount = Math.max(0, Number(loan.amount) || 0);
  const annualRate = Math.max(0, Number(loan.interestRatePct) || 0) / 100;
  const monthlyRate = annualRate / 12;
  const freqMonths = getFrequencyMonths(loan.repaymentFrequency);
  const moratoriumMonths = Math.max(0, Math.round(Number(loan.moratoriumMonths) || 0));
  const tenureMonths = Math.max(0, Math.round(Number(loan.repaymentTenureMonths) || 0));
  const disbYear = Number(loan.disbursementYear) || years[0];
  const disbMonth = Math.min(12, Math.max(1, Math.round(Number(loan.disbursementMonth) || 1)));

  const totalPeriods = tenureMonths > 0 ? Math.max(1, Math.ceil(tenureMonths / freqMonths)) : 0;
  const periodicRate = annualRate * (freqMonths / 12);

  // Compute EMI per repayment period if EMI method
  let emiPerPeriod = 0;
  if (loan.repaymentMethod === 'EMI' && totalPeriods > 0 && principalAmount > 0) {
    if (periodicRate === 0) {
      emiPerPeriod = principalAmount / totalPeriods;
    } else {
      const factor = Math.pow(1 + periodicRate, totalPeriods);
      emiPerPeriod = (principalAmount * periodicRate * factor) / (factor - 1);
    }
  }
  const equalPrincipalPerPeriod =
    loan.repaymentMethod === 'EQUAL_PRINCIPAL' && totalPeriods > 0 ? principalAmount / totalPeriods : 0;

  const firstSimYear = Math.min(disbYear, years[0]);
  const lastSimYear = years[years.length - 1];

  let balance = 0;
  let disbursed = false;
  let monthsSinceDisb = 0;
  let accruedInterestInPeriod = 0;
  let repaymentPeriodCount = 0;

  const periodRows: LoanPeriodRow[] = [];
  const fyAgg = new Map<
    number,
    { opening: number | null; disbursement: number; interest: number; principal: number; closing: number; periods: LoanPeriodRow[] }
  >();

  for (const fy of years) {
    fyAgg.set(fy, { opening: null, disbursement: 0, interest: 0, principal: 0, closing: 0, periods: [] });
  }

  let globalIdx = 0;
  for (let fy = firstSimYear; fy <= lastSimYear; fy++) {
    for (let m = 1; m <= 12; m++) {
      globalIdx++;
      const isDisbMonth = !disbursed && fy === disbYear && m === disbMonth;
      const openingBefore = balance;
      let disbursementThisMonth = 0;

      if (isDisbMonth && principalAmount > 0) {
        disbursed = true;
        disbursementThisMonth = principalAmount;
        balance += principalAmount;
        monthsSinceDisb = 0;
      }

      if (!disbursed || (balance <= 0.0001 && disbursementThisMonth === 0)) {
        if (fyAgg.has(fy)) {
          const agg = fyAgg.get(fy)!;
          if (agg.opening === null) agg.opening = balance;
          agg.closing = balance;
        }
        continue;
      }

      monthsSinceDisb += 1;
      const inMoratorium = monthsSinceDisb <= moratoriumMonths;
      const monthInterest = balance * monthlyRate;
      accruedInterestInPeriod += monthInterest;

      let interestReported = 0;
      let principalPaid = 0;

      if (inMoratorium) {
        if (loan.treatInterestInMoratoriumAsExpense) {
          interestReported = monthInterest;
          accruedInterestInPeriod = 0;
        } else {
          // Interest capitalised into balance
          interestReported = monthInterest;
          balance += monthInterest;
          accruedInterestInPeriod = 0;
        }
      } else if (loan.repaymentMethod === 'CUSTOM') {
        interestReported = monthInterest;
        accruedInterestInPeriod = 0;
        const yearlyCustom = Math.max(0, Number(loan.customPrincipalByYear?.[fy]) || 0);
        const monthlyCustom = yearlyCustom / 12;
        principalPaid = Math.min(balance, monthlyCustom);
        balance = Math.max(0, balance - principalPaid);
      } else if (tenureMonths === 0) {
        // Interest-only facility when tenure is 0
        interestReported = monthInterest;
        accruedInterestInPeriod = 0;
      } else {
        // Repayment phase
        const monthsIntoRepayment = monthsSinceDisb - moratoriumMonths;
        interestReported = monthInterest;
        const isBoundary = monthsIntoRepayment % freqMonths === 0 || monthsIntoRepayment === tenureMonths;
        if (isBoundary && balance > 0) {
          repaymentPeriodCount += 1;
          if (repaymentPeriodCount >= totalPeriods) {
            // Final instalment clears residual balance cleanly
            principalPaid = balance;
          } else if (loan.repaymentMethod === 'EMI') {
            principalPaid = Math.min(balance, Math.max(0, emiPerPeriod - accruedInterestInPeriod));
          } else {
            principalPaid = Math.min(balance, equalPrincipalPerPeriod);
          }
          balance = Math.max(0, balance - principalPaid);
          accruedInterestInPeriod = 0;
        }
      }

      const row: LoanPeriodRow = {
        periodIndex: globalIdx,
        financialYear: fy,
        fyLabel: formatFYLabel(fy),
        monthIndexInFY: m,
        dateLabel: formatFYMonth(fy, m),
        openingBalance: openingBefore,
        disbursement: disbursementThisMonth,
        interest: interestReported,
        principal: principalPaid,
        totalPayment: interestReported + principalPaid,
        closingBalance: balance,
        isMoratorium: inMoratorium,
      };

      if (years.includes(fy)) {
        periodRows.push(row);
        const agg = fyAgg.get(fy)!;
        if (agg.opening === null) agg.opening = openingBefore;
        agg.disbursement += disbursementThisMonth;
        agg.interest += interestReported;
        agg.principal += principalPaid;
        agg.closing = balance;
        agg.periods.push(row);
      }
    }
  }

  const yearSummaries: LoanYearSummary[] = years.map((fy) => {
    const agg = fyAgg.get(fy)!;
    return {
      loanId: loan.id,
      loanName: loan.name || 'Term Loan',
      financialYear: fy,
      fyLabel: formatFYLabel(fy),
      openingBalance: agg.opening ?? 0,
      disbursement: agg.disbursement,
      interest: agg.interest,
      principal: agg.principal,
      totalDebtService: agg.interest + agg.principal,
      closingBalance: agg.closing,
      periods: agg.periods,
    };
  });

  return { yearSummaries, periodRows };
}

/**
 * Pure helper: computes DSCR from PAT, depreciation, term loan interest, and principal repayment.
 * Formula: DSCR = (PAT + Depreciation + Interest on Term Loans) / (Principal Repayment + Interest on Term Loans)
 */
export function computeDSCRRow(params: {
  financialYear: number;
  pat: number;
  depreciation: number;
  interestOnTermLoans: number;
  principalRepayment: number;
}): DSCRYearRow {
  const cashAccrualAvailable = params.pat + params.depreciation + params.interestOnTermLoans;
  const totalDebtService = params.principalRepayment + params.interestOnTermLoans;
  let dscr: number | null = null;
  let statusNote = 'Calculated';

  if (totalDebtService <= 0.0001) {
    dscr = null;
    statusNote = 'No term debt servicing in year (excluded from average)';
  } else if (cashAccrualAvailable < 0) {
    dscr = cashAccrualAvailable / totalDebtService;
    statusNote = 'Negative cash accrual — review profitability and repayment structure';
  } else {
    dscr = cashAccrualAvailable / totalDebtService;
    statusNote = 'Calculated';
  }

  return {
    financialYear: params.financialYear,
    fyLabel: formatFYLabel(params.financialYear),
    pat: params.pat,
    depreciation: params.depreciation,
    interestOnTermLoans: params.interestOnTermLoans,
    cashAccrualAvailable,
    principalRepayment: params.principalRepayment,
    totalDebtService,
    dscr,
    statusNote,
  };
}

/**
 * Main deterministic financial projection engine.
 * Accepts complete ProjectReportData and outputs all financial schedules, statements, and reconciliation diagnostics.
 */
export function runFinancialEngine(project: ProjectReportData): ProjectionOutput {
  const n = Math.max(1, Math.min(10, Math.round(project.projectionYears || 5)));
  const firstFY = Math.round(project.firstProjectionYear || 2026);
  const years = Array.from({ length: n }, (_, i) => firstFY + i);
  const fyLabels = years.map(formatFYLabel);
  const isExisting = isExistingBusinessProposal(project.proposalNatures);

  // 1. Project Cost & Means of Finance
  const projectCostByCategory: Record<string, number> = {
    LAND_BUILDING: 0,
    PLANT_MACHINERY: 0,
    OTHER_FIXED_ASSETS: 0,
    OTHER_PROJECT_EXPENSES: 0,
    WORKING_CAPITAL: 0,
    CUSTOM: 0,
  };
  for (const item of project.projectCosts) {
    const amt = Math.max(0, Number(item.amount) || 0);
    projectCostByCategory[item.category] = (projectCostByCategory[item.category] || 0) + amt;
  }
  const totalProjectCost = Object.values(projectCostByCategory).reduce((a, b) => a + b, 0);

  const financeByType: Record<string, number> = {
    PROMOTER_CONTRIBUTION: 0,
    PARTNER_DIRECTOR_CONTRIBUTION: 0,
    TERM_LOAN: 0,
    WORKING_CAPITAL_LOAN: 0,
    UNSECURED_LOAN: 0,
    SUBSIDY: 0,
    OTHER: 0,
  };
  let anticipatedSubsidyAmount = 0;
  let totalAssuredMeansOfFinance = 0;
  for (const src of project.financeSources) {
    const amt = Math.max(0, Number(src.amount) || 0);
    financeByType[src.sourceType] = (financeByType[src.sourceType] || 0) + amt;
    if (src.sourceType === 'SUBSIDY' && src.status === 'ANTICIPATED') {
      anticipatedSubsidyAmount += amt;
    } else {
      totalAssuredMeansOfFinance += amt;
    }
  }
  const totalMeansOfFinance = Object.values(financeByType).reduce((a, b) => a + b, 0);
  const projectCostFinanceDifference = totalProjectCost - totalAssuredMeansOfFinance;
  const isProjectCostBalanced = Math.abs(projectCostFinanceDifference) <= BALANCE_TOLERANCE;

  // 2. Historical Financials
  const sortedHist = [...project.historicalFinancials].sort((a, b) => a.financialYear - b.financialYear);
  const historicalPL = sortedHist.map((h) => ({
    financialYear: h.financialYear,
    fyLabel: formatFYLabel(h.financialYear),
    status: h.status,
    data: computeHistoricalPL(h.pl),
  }));
  const historicalBS = sortedHist.map((h) => ({
    financialYear: h.financialYear,
    fyLabel: formatFYLabel(h.financialYear),
    status: h.status,
    data: computeHistoricalBS(h.bs),
  }));

  const latestHistBS = historicalBS.length > 0 ? historicalBS[historicalBS.length - 1].data : null;

  // 3. Depreciation Schedule
  const projectCostFixedTotal =
    (projectCostByCategory.LAND_BUILDING || 0) +
    (projectCostByCategory.PLANT_MACHINERY || 0) +
    (projectCostByCategory.OTHER_FIXED_ASSETS || 0);

  const depResult = computeDepreciationSchedule(project.assumptions.assets || [], years, {
    isNewBusiness: !isExisting,
    firstProjectionYear: firstFY,
    openingProjectCostFixedTotal: projectCostFixedTotal,
  });

  // 4. Loan Repayment Schedules (Term Loans)
  const termLoans = (project.assumptions.loans || []).filter((l) => !l.isWorkingCapital);
  const loanSchedulesByYear: LoanYearSummary[] = [];
  const allLoanPeriodRows: Record<string, LoanPeriodRow[]> = {};
  const termLoanInterestByYear = Array(n).fill(0);
  const termLoanPrincipalByYear = Array(n).fill(0);
  const termLoanClosingByYear = Array(n).fill(0);
  const termLoanOpeningBeforeYear0 = { value: 0 };

  for (const loan of termLoans) {
    const res = computeLoanSchedule(loan, years);
    allLoanPeriodRows[loan.id] = res.periodRows;
    res.yearSummaries.forEach((ys, yi) => {
      loanSchedulesByYear.push(ys);
      termLoanInterestByYear[yi] += ys.interest;
      termLoanPrincipalByYear[yi] += ys.principal;
      termLoanClosingByYear[yi] += ys.closingBalance;
      if (yi === 0 && ys.disbursement === 0) {
        termLoanOpeningBeforeYear0.value += ys.openingBalance;
      }
    });
  }

  // 5. Opening Balance Sheet (Day 0 before Year 1 operations)
  const useHistOpening = Boolean(project.assumptions.useOpeningFromHistorical && latestHistBS);
  const openingFixedGross = useHistOpening
    ? Math.max(0, Number(latestHistBS!.grossFixedAssets) || 0)
    : projectCostFixedTotal > 0
      ? projectCostFixedTotal
      : depResult.openingGrossFromAssets;
  const openingFixedAccum = useHistOpening
    ? Math.max(0, Number(latestHistBS!.accumulatedDepreciation) || 0)
    : depResult.openingAccumFromAssets;
  const openingPrelim = useHistOpening ? 0 : projectCostByCategory.OTHER_PROJECT_EXPENSES || 0;

  // For a new project where term loans are already entered inside loans schedule AND disbursed during Year 1:
  // Avoid double counting Term Loan in Opening BS AND Year 1 disbursement!
  const loanDisbursedInYear0 = loanSchedulesByYear
    .filter((s) => s.financialYear === firstFY)
    .reduce((acc, s) => acc + s.disbursement, 0);

  const openShareCapRaw = useHistOpening
    ? latestHistBS!.capital
    : (financeByType.PROMOTER_CONTRIBUTION || 0) + (financeByType.PARTNER_DIRECTOR_CONTRIBUTION || 0);
  const openShareCapital =
    project.assumptions.openingOverrides.capital !== null && project.assumptions.openingOverrides.capital !== undefined
      ? project.assumptions.openingOverrides.capital
      : openShareCapRaw;

  const openReservesRaw = useHistOpening ? latestHistBS!.reservesAndSurplus : 0;
  const openReserves =
    project.assumptions.openingOverrides.reservesAndSurplus !== null &&
    project.assumptions.openingOverrides.reservesAndSurplus !== undefined
      ? project.assumptions.openingOverrides.reservesAndSurplus
      : openReservesRaw;

  const assuredSubsidy = (financeByType.SUBSIDY || 0) - anticipatedSubsidyAmount;
  const openTermLoan = useHistOpening
    ? latestHistBS!.longTermBorrowings
    : loanDisbursedInYear0 > 0
      ? 0 // will arrive in Year 1 via loan schedule disbursement cashflow!
      : financeByType.TERM_LOAN || 0;

  const openUnsecured = useHistOpening ? 0 : financeByType.UNSECURED_LOAN || 0;
  const openSubsidy = useHistOpening ? 0 : Math.max(0, assuredSubsidy);
  const openOtherNCL = useHistOpening ? latestHistBS!.otherLiabilities : financeByType.OTHER || 0;
  const openWC = useHistOpening ? latestHistBS!.shortTermBorrowings : financeByType.WORKING_CAPITAL_LOAN || 0;
  const openCreditors = useHistOpening ? latestHistBS!.tradePayables : 0;
  const openOtherCL = useHistOpening ? latestHistBS!.otherCurrentLiabilities : 0;
  const openInventory = useHistOpening ? latestHistBS!.inventory : 0;
  const openReceivables = useHistOpening ? latestHistBS!.tradeReceivables : 0;
  const openLoansAdv = useHistOpening ? latestHistBS!.loansAndAdvances : 0;
  const openOtherCA = useHistOpening ? latestHistBS!.otherCurrentAssets : projectCostByCategory.CUSTOM || 0;
  const openInvestments = useHistOpening ? latestHistBS!.investments : 0;

  // For a new business whose term loan is disbursed during Year 1 via loanSchedules:
  // Opening cash = Working Capital component MINUS term loan still awaiting Year 1 disbursement
  // so that Day-0 BS balances strictly with Assured Means of Finance (excluding undisbursed loan)
  // and Year 1 cash inflow brings the loan in when disbursed!
  const defaultOpenCash = useHistOpening
    ? latestHistBS!.cashAndBank
    : (projectCostByCategory.WORKING_CAPITAL || 0) - (loanDisbursedInYear0 > 0 ? loanDisbursedInYear0 : 0);

  const openCash =
    project.assumptions.openingOverrides.cashAndBank !== null &&
    project.assumptions.openingOverrides.cashAndBank !== undefined
      ? project.assumptions.openingOverrides.cashAndBank
      : defaultOpenCash;

  const openTotalEquity = openShareCapital + openReserves;
  const openTotalCL = openWC + openCreditors + openOtherCL;
  const openTotalEL = openTotalEquity + openTermLoan + openUnsecured + openSubsidy + openOtherNCL + openTotalCL;
  const openNetFixed = openingFixedGross - openingFixedAccum;
  const openTotalCA = openInventory + openReceivables + openCash + openLoansAdv + openOtherCA;
  const openTotalAssets = openNetFixed + openInvestments + openingPrelim + openTotalCA + (useHistOpening ? latestHistBS!.otherAssets : 0);

  const openingBalanceSheet: ProjectedBSYear = {
    financialYear: firstFY - 1,
    fyLabel: `Opening (${formatFYLabel(firstFY - 1)})`,
    shareCapital: openShareCapital,
    additionalCapitalCumulative: 0,
    reservesAndSurplus: openReserves,
    totalEquity: openTotalEquity,
    termLoansClosing: openTermLoan,
    unsecuredLoans: openUnsecured,
    subsidyReserve: openSubsidy,
    otherNonCurrentLiabilities: openOtherNCL,
    workingCapitalBorrowings: openWC,
    tradeCreditors: openCreditors,
    otherCurrentLiabilities: openOtherCL,
    totalCurrentLiabilities: openTotalCL,
    totalEquityAndLiabilities: openTotalEL,
    grossFixedAssets: openingFixedGross,
    accumulatedDepreciation: openingFixedAccum,
    netFixedAssets: openNetFixed,
    investments: openInvestments,
    preliminaryExpensesClosing: openingPrelim,
    inventory: openInventory,
    tradeReceivables: openReceivables,
    cashAndBank: openCash,
    loansAndAdvances: openLoansAdv,
    otherCurrentAssets: openOtherCA + (useHistOpening ? latestHistBS!.otherAssets : 0),
    totalCurrentAssets: openTotalCA + (useHistOpening ? latestHistBS!.otherAssets : 0),
    manualAdjustment: 0,
    manualAdjustmentNote: '',
    totalAssets: openTotalAssets,
    difference: openTotalAssets - openTotalEL,
    isBalanced: Math.abs(openTotalAssets - openTotalEL) <= BALANCE_TOLERANCE,
    unbalancedCauses:
      Math.abs(openTotalAssets - openTotalEL) > BALANCE_TOLERANCE
        ? [
            useHistOpening
              ? 'Latest historical Balance Sheet is not balanced.'
              : 'Total Project Cost does not equal Total Assured Means of Finance (check anticipated subsidy exclusion or missing funding sources).',
          ]
        : [],
    overriddenLines: [],
  };

  // 6. Projected Profit & Loss, Balance Sheet Roll-forward, and DSCR
  const projectedPL: ProjectedPLYear[] = [];
  const projectedBS: ProjectedBSYear[] = [];
  const dscrSchedule: DSCRYearRow[] = [];
  const totalUnitsByYear: number[] = [];

  let prevRevenue = Number(project.assumptions.baseYearRevenue) || 0;
  let prevBS = openingBalanceSheet;
  let carryForwardLossPool = 0;

  const prevExpenseAmountByKey: Record<string, number> = {};
  const wcCfg = project.assumptions.workingCapital;
  const amortYears = Math.max(0, Math.round(Number(wcCfg.preliminaryExpenseAmortYears) || 0));
  const annualPrelimAmortDefault = amortYears > 0 ? openingPrelim / amortYears : 0;

  for (let yi = 0; yi < n; yi++) {
    const fy = years[yi];
    const growthPct = Number(project.assumptions.revenueGrowthByYear?.[yi]) || 0;
    const revOverride = project.assumptions.revenueOverrides?.[yi] ?? null;
    const revRes = computeRevenueForYear({
      yearIndex: yi,
      method: project.assumptions.revenueMethod,
      baseYearRevenue: Number(project.assumptions.baseYearRevenue) || 0,
      prevYearRevenue: prevRevenue,
      growthRatePct: growthPct,
      manualOverride: revOverride,
      items: project.technical.items || [],
    });
    const revenue = revRes.revenue;
    prevRevenue = revenue;
    totalUnitsByYear.push(revRes.totalUnits);

    const otherIncome = Math.max(0, Number(project.assumptions.otherIncomeByYear?.[yi]) || 0);
    const totalIncome = revenue + otherIncome;

    // Expenses
    let directCosts = 0;
    let employeeExpenses = 0;
    let otherOperatingExpenses = 0;
    const expenseBreakdown: ProjectedPLYear['expenseBreakdown'] = [];

    for (const exp of project.assumptions.expenses || []) {
      const isOverridden = Boolean(exp.isManualOverrideByYear?.[yi]);
      let amount = 0;
      if (isOverridden) {
        amount = Math.max(0, Number(exp.byYear?.[yi]) || 0);
      } else {
        switch (exp.method) {
          case 'PERCENT_OF_REVENUE': {
            const pct = Number(exp.byYear?.[yi] ?? exp.baseValue) || 0;
            const effectivePct = yi === 0 && exp.byYear?.[0] ? exp.byYear[0] : (exp.byYear?.[yi] !== undefined && exp.byYear[yi] !== 0 ? exp.byYear[yi] : exp.baseValue);
            amount = revenue * ((Number(effectivePct) || Number(pct) || 0) / 100);
            break;
          }
          case 'FIXED_AMOUNT': {
            const val = exp.byYear?.[yi] && exp.byYear[yi] !== 0 ? exp.byYear[yi] : exp.baseValue;
            amount = Math.max(0, Number(val) || 0);
            break;
          }
          case 'GROWTH_RATE': {
            if (yi === 0) {
              const baseAmt = exp.byYear?.[0] && exp.byYear[0] !== 0 ? exp.byYear[0] : exp.baseValue;
              amount = Math.max(0, Number(baseAmt) || 0);
            } else {
              const prevAmt = prevExpenseAmountByKey[exp.key] ?? (Number(exp.baseValue) || 0);
              const gPct = Number(exp.growthRatePct) || 0;
              amount = Math.max(0, prevAmt * (1 + gPct / 100));
            }
            break;
          }
          case 'PER_UNIT': {
            const perUnit = exp.byYear?.[yi] && exp.byYear[yi] !== 0 ? exp.byYear[yi] : exp.baseValue;
            const units = revRes.totalUnits > 0 ? revRes.totalUnits : 0;
            amount = Math.max(0, units * (Number(perUnit) || 0));
            break;
          }
        }
      }
      prevExpenseAmountByKey[exp.key] = amount;
      expenseBreakdown.push({ key: exp.key, label: exp.label, group: exp.group, amount, overridden: isOverridden });
      if (exp.group === 'DIRECT') directCosts += amount;
      else if (exp.group === 'EMPLOYEE') employeeExpenses += amount;
      else otherOperatingExpenses += amount;
    }

    const grossProfit = revenue - directCosts;
    const ebitda = grossProfit + otherIncome - employeeExpenses - otherOperatingExpenses;
    const depreciation = depResult.schedule[yi].totalDepreciation;
    const preliminaryAmortisation = Math.min(prevBS.preliminaryExpensesClosing, annualPrelimAmortDefault);
    const ebit = ebitda - depreciation - preliminaryAmortisation;

    // Finance costs
    const termLoanInterest = termLoanInterestByYear[yi] || 0;
    const wcLimit = Number(wcCfg.workingCapitalLoanLimit) || 0;
    const wcUtilPct = Number(wcCfg.workingCapitalUtilisationPctByYear?.[yi] ?? 100) / 100;
    const wcBorrowing = wcLimit > 0 ? Math.max(0, wcLimit * wcUtilPct) : prevBS.workingCapitalBorrowings;
    const wcRate = Math.max(0, Number(wcCfg.workingCapitalInterestPct) || 0) / 100;
    const workingCapitalInterest = wcBorrowing * wcRate;
    const totalFinanceCosts = termLoanInterest + workingCapitalInterest;

    const pbt = ebit - totalFinanceCosts;

    // Tax computation
    let taxableIncome = pbt;
    if (project.assumptions.carryForwardLoss) {
      if (pbt < 0) {
        carryForwardLossPool += Math.abs(pbt);
        taxableIncome = 0;
      } else {
        const offset = Math.min(carryForwardLossPool, pbt);
        carryForwardLossPool -= offset;
        taxableIncome = pbt - offset;
      }
    } else {
      taxableIncome = Math.max(0, pbt);
    }

    const taxRatePct = Math.max(0, Number(project.assumptions.taxRatePctByYear?.[yi]) || 0);
    const taxOverride = project.assumptions.taxOverrides?.[yi] ?? null;
    const isTaxOverridden = taxOverride !== null && taxOverride !== undefined && Number.isFinite(taxOverride);
    const incomeTax = isTaxOverridden
      ? Math.max(0, Number(taxOverride))
      : taxableIncome > 0
        ? taxableIncome * (taxRatePct / 100)
        : 0;

    const pat = pbt - incomeTax;

    const plYear: ProjectedPLYear = {
      financialYear: fy,
      fyLabel: formatFYLabel(fy),
      revenueFromOperations: revenue,
      isRevenueOverridden: revRes.overridden,
      revenueFormulaNote: revRes.formulaNote,
      otherIncome,
      totalIncome,
      directCosts,
      grossProfit,
      grossProfitMarginPct: revenue > 0 ? (grossProfit / revenue) * 100 : 0,
      employeeExpenses,
      otherOperatingExpenses,
      expenseBreakdown,
      ebitda,
      ebitdaMarginPct: revenue > 0 ? (ebitda / revenue) * 100 : 0,
      depreciation,
      preliminaryAmortisation,
      ebit,
      termLoanInterest,
      workingCapitalInterest,
      totalFinanceCosts,
      pbt,
      taxableIncome,
      taxRatePct,
      incomeTax,
      isTaxOverridden,
      pat,
      netProfitMarginPct: revenue > 0 ? (pat / revenue) * 100 : 0,
    };
    projectedPL.push(plYear);

    // Balance Sheet Roll-forward
    const bsOverrides = project.assumptions.manualBalanceSheetOverrides || {};
    const getOverride = (key: string): number | null => {
      const val = bsOverrides[key]?.[yi];
      return val !== null && val !== undefined && Number.isFinite(val) ? Number(val) : null;
    };
    const overriddenLines: string[] = [];

    const depYr = depResult.schedule[yi];
    const grossFixedAssets = prevBS.grossFixedAssets + depYr.additions - depYr.disposals;
    const accumulatedDepreciation = prevBS.accumulatedDepreciation + depYr.totalDepreciation - depResult.disposalAccumDepByYear[yi];
    const netFixedAssets = grossFixedAssets - accumulatedDepreciation;
    const preliminaryExpensesClosing = Math.max(0, prevBS.preliminaryExpensesClosing - preliminaryAmortisation);

    const addCapThisYear = Math.max(0, Number(project.assumptions.additionalCapitalByYear?.[yi]) || 0);
    const drawingsThisYear = Math.max(0, Number(project.assumptions.drawingsOrDividendsByYear?.[yi]) || 0);

    const shareCapitalOv = getOverride('shareCapital');
    const shareCapital = shareCapitalOv ?? prevBS.shareCapital;
    if (shareCapitalOv !== null) overriddenLines.push('Share / Proprietor Capital');

    const additionalCapitalCumulative = prevBS.additionalCapitalCumulative + addCapThisYear;

    const reservesOv = getOverride('reservesAndSurplus');
    const reservesAndSurplus = reservesOv ?? prevBS.reservesAndSurplus + pat - drawingsThisYear;
    if (reservesOv !== null) overriddenLines.push('Reserves & Surplus');

    const totalEquity = shareCapital + additionalCapitalCumulative + reservesAndSurplus;

    const termLoanOv = getOverride('termLoansClosing');
    const termLoansFromSchedule =
      termLoans.length > 0 ? termLoanClosingByYear[yi] : prevBS.termLoansClosing;
    const termLoansClosing = termLoanOv ?? termLoansFromSchedule;
    if (termLoanOv !== null) overriddenLines.push('Term Loans');

    const unsecuredOv = getOverride('unsecuredLoans');
    const unsecuredLoans = unsecuredOv ?? prevBS.unsecuredLoans;
    if (unsecuredOv !== null) overriddenLines.push('Unsecured Loans');

    const subsidyReserve = prevBS.subsidyReserve;
    const otherNCLInput = Number(wcCfg.otherLiabilitiesByYear?.[yi]) || 0;
    const otherNonCurrentLiabilities = otherNCLInput > 0 ? otherNCLInput : prevBS.otherNonCurrentLiabilities;

    const wcOv = getOverride('workingCapitalBorrowings');
    const workingCapitalBorrowings = wcOv ?? wcBorrowing;
    if (wcOv !== null) overriddenLines.push('Working Capital Borrowings');

    const invDefault = wcCfg.inventoryDays > 0 ? directCosts * (wcCfg.inventoryDays / 365) : prevBS.inventory;
    const invOv = getOverride('inventory');
    const inventory = invOv ?? invDefault;
    if (invOv !== null) overriddenLines.push('Inventory');

    const recDefault = wcCfg.debtorDays > 0 ? revenue * (wcCfg.debtorDays / 365) : prevBS.tradeReceivables;
    const recOv = getOverride('tradeReceivables');
    const tradeReceivables = recOv ?? recDefault;
    if (recOv !== null) overriddenLines.push('Trade Receivables');

    const credDefault = wcCfg.creditorDays > 0 ? directCosts * (wcCfg.creditorDays / 365) : prevBS.tradeCreditors;
    const credOv = getOverride('tradeCreditors');
    const tradeCreditors = credOv ?? credDefault;
    if (credOv !== null) overriddenLines.push('Trade Creditors');

    const otherCLInput = Number(wcCfg.otherCurrentLiabilitiesByYear?.[yi]) || 0;
    const otherCurrentLiabilities = otherCLInput > 0 ? otherCLInput : prevBS.otherCurrentLiabilities;

    const loansAdvInput = Number(wcCfg.loansAndAdvancesByYear?.[yi]) || 0;
    const loansAndAdvances = loansAdvInput > 0 ? loansAdvInput : prevBS.loansAndAdvances;

    const otherCAInput = Number(wcCfg.otherCurrentAssetsByYear?.[yi]) || 0;
    const otherCurrentAssets = otherCAInput > 0 ? otherCAInput : prevBS.otherCurrentAssets;

    const investInput = Number(wcCfg.investmentsByYear?.[yi]) || 0;
    const investments = investInput > 0 ? investInput : prevBS.investments;

    // Exact double-entry cash identity (never a silent balancing plug!)
    const cashFromOperating =
      pat +
      depreciation +
      preliminaryAmortisation -
      (invDefault - prevBS.inventory) -
      (recDefault - prevBS.tradeReceivables) -
      (loansAndAdvances - prevBS.loansAndAdvances) -
      (otherCurrentAssets - prevBS.otherCurrentAssets) +
      (credDefault - prevBS.tradeCreditors) +
      (otherCurrentLiabilities - prevBS.otherCurrentLiabilities);

    const cashFromInvesting =
      -depResult.cashCapexByYear[yi] +
      depResult.disposalBookValueByYear[yi] -
      (investments - prevBS.investments);

    const cashFromFinancing =
      addCapThisYear -
      drawingsThisYear +
      (termLoansFromSchedule - prevBS.termLoansClosing) +
      (wcBorrowing - prevBS.workingCapitalBorrowings) +
      (prevBS.unsecuredLoans - prevBS.unsecuredLoans) +
      (subsidyReserve - prevBS.subsidyReserve) +
      (otherNonCurrentLiabilities - prevBS.otherNonCurrentLiabilities);

    const computedCash = prevBS.cashAndBank + cashFromOperating + cashFromInvesting + cashFromFinancing;
    const cashOv = getOverride('cashAndBank');
    const cashAndBank = cashOv ?? computedCash;
    if (cashOv !== null) overriddenLines.push('Cash & Bank Balance');

    const manualAdjustment = Number(project.assumptions.manualAdjustmentByYear?.[yi]) || 0;
    const manualAdjustmentNote = project.assumptions.manualAdjustmentNotesByYear?.[yi] || '';

    const totalCurrentLiabilities = workingCapitalBorrowings + tradeCreditors + otherCurrentLiabilities;
    const totalEquityAndLiabilities =
      totalEquity + termLoansClosing + unsecuredLoans + subsidyReserve + otherNonCurrentLiabilities + totalCurrentLiabilities;

    const totalCurrentAssets = inventory + tradeReceivables + cashAndBank + loansAndAdvances + otherCurrentAssets;
    const totalAssets = netFixedAssets + investments + preliminaryExpensesClosing + totalCurrentAssets + manualAdjustment;

    const difference = totalAssets - totalEquityAndLiabilities;
    const isBalanced = Math.abs(difference) <= BALANCE_TOLERANCE;

    const unbalancedCauses: string[] = [];
    if (!isBalanced) {
      if (!prevBS.isBalanced) {
        unbalancedCauses.push(`Prior period (${prevBS.fyLabel}) carried forward a difference of ₹${round2(prevBS.difference)}.`);
      }
      if (!isProjectCostBalanced && yi === 0 && !useHistOpening) {
        unbalancedCauses.push('Project Cost and Total Assured Means of Finance do not match.');
      }
      if (overriddenLines.length > 0) {
        unbalancedCauses.push(`Manual override applied to: ${overriddenLines.join(', ')}. Ensure a corresponding offsetting entry.`);
      }
      if (manualAdjustment !== 0) {
        unbalancedCauses.push('A labelled manual adjustment is present on the Balance Sheet.');
      }
      if (unbalancedCauses.length === 0) {
        unbalancedCauses.push('Check Loan Schedule opening balance vs Opening Balance Sheet, or Capital/Reserves roll-forward.');
      }
    }

    const bsYear: ProjectedBSYear = {
      financialYear: fy,
      fyLabel: formatFYLabel(fy),
      shareCapital,
      additionalCapitalCumulative,
      reservesAndSurplus,
      totalEquity,
      termLoansClosing,
      unsecuredLoans,
      subsidyReserve,
      otherNonCurrentLiabilities,
      workingCapitalBorrowings,
      tradeCreditors,
      otherCurrentLiabilities,
      totalCurrentLiabilities,
      totalEquityAndLiabilities,
      grossFixedAssets,
      accumulatedDepreciation,
      netFixedAssets,
      investments,
      preliminaryExpensesClosing,
      inventory,
      tradeReceivables,
      cashAndBank,
      loansAndAdvances,
      otherCurrentAssets,
      totalCurrentAssets,
      manualAdjustment,
      manualAdjustmentNote,
      totalAssets,
      difference,
      isBalanced,
      unbalancedCauses,
      overriddenLines,
    };

    projectedBS.push(bsYear);
    prevBS = bsYear;

    // DSCR
    const dscrRow = computeDSCRRow({
      financialYear: fy,
      pat,
      depreciation,
      interestOnTermLoans: termLoanInterest,
      principalRepayment: termLoanPrincipalByYear[yi] || 0,
    });
    dscrSchedule.push(dscrRow);
  }

  // Average DSCR excluding zero debt-service years
  const repaymentYears = dscrSchedule.filter((r) => r.totalDebtService > 0.0001);
  const sumCashAccrual = repaymentYears.reduce((s, r) => s + r.cashAccrualAvailable, 0);
  const sumDebtService = repaymentYears.reduce((s, r) => s + r.totalDebtService, 0);
  const averageDSCR = sumDebtService > 0 ? sumCashAccrual / sumDebtService : null;
  const simpleAverageDSCR =
    repaymentYears.length > 0
      ? repaymentYears.reduce((s, r) => s + (r.dscr ?? 0), 0) / repaymentYears.length
      : null;

  return {
    years,
    fyLabels,
    totalProjectCost,
    totalMeansOfFinance,
    totalAssuredMeansOfFinance,
    anticipatedSubsidyAmount,
    projectCostFinanceDifference,
    isProjectCostBalanced,
    projectCostByCategory,
    financeByType,
    openingBalanceSheet,
    historicalPL,
    historicalBS,
    depreciationSchedule: depResult.schedule,
    loanSchedulesByYear,
    allLoanPeriodRows,
    projectedPL,
    projectedBS,
    dscrSchedule,
    averageDSCR,
    simpleAverageDSCR,
    dscrRepaymentYearsCount: repaymentYears.length,
    dscrFormulaNote:
      'DSCR = (Profit After Tax + Depreciation + Interest on Term Loans) ÷ (Principal Repayment + Interest on Term Loans). Average DSCR is calculated over years with positive debt servicing only. Figures are analytical estimates and not bank-approved benchmarks.',
    totalUnitsByYear,
  };
}

/**
 * Deterministic validation & completeness analyzer separating Errors, Warnings, and Recommendations.
 */
export function validateProjectReport(project: ProjectReportData, output: ProjectionOutput): ValidationResult {
  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];
  const recommendations: ValidationIssue[] = [];
  const isExisting = isExistingBusinessProposal(project.proposalNatures);

  // 1. Setup & Business Info
  if (!project.title.trim()) {
    errors.push({ id: 'missing-title', severity: 'ERROR', section: 'Project Setup', title: 'Missing report title', detail: 'Enter a clear report title before generating the final report.', stepKey: 'setup' });
  }
  if (!project.business.name.trim()) {
    errors.push({ id: 'missing-biz-name', severity: 'ERROR', section: 'Business Information', title: 'Missing business name', detail: 'Enterprise name is required for cover page and financial headings.', stepKey: 'business' });
  }
  if (!project.projectLocation.trim()) {
    warnings.push({ id: 'missing-location', severity: 'WARNING', section: 'Project Setup', title: 'Missing project location', detail: 'Add city, district, and state for the project location.', stepKey: 'setup' });
  }
  if (!project.business.pan.trim() && !project.business.gstin.trim()) {
    recommendations.push({ id: 'missing-tax-ids', severity: 'RECOMMENDATION', section: 'Business Information', title: 'Tax registrations blank', detail: 'Consider recording PAN, GSTIN, or Udyam registration if available (optional).', stepKey: 'business' });
  }

  // 2. Promoters
  if (project.business.promoters.length === 0) {
    warnings.push({ id: 'missing-promoters', severity: 'WARNING', section: 'Promoter Information', title: 'No promoters added', detail: 'Add at least one proprietor, partner, or director for the bank appraisal report.', stepKey: 'promoters' });
  } else {
    const totalShare = project.business.promoters.reduce((s, p) => s + (Number(p.ownershipPercentage) || 0), 0);
    if (totalShare > 0 && Math.abs(totalShare - 100) > 0.5) {
      warnings.push({ id: 'ownership-sum', severity: 'WARNING', section: 'Promoter Information', title: 'Ownership percentages do not total 100%', detail: `Combined ownership is currently ${totalShare.toFixed(1)}%.`, stepKey: 'promoters' });
    }
  }

  // 3. Project Cost & Means of Finance
  if (output.totalProjectCost <= 0) {
    warnings.push({ id: 'zero-project-cost', severity: 'WARNING', section: 'Project Cost', title: 'Total Project Cost is zero', detail: 'Enter capital outlay and initial working capital items.', stepKey: 'cost' });
  }
  if (!output.isProjectCostBalanced) {
    errors.push({
      id: 'cost-finance-mismatch',
      severity: 'ERROR',
      section: 'Means of Finance',
      title: 'Project Cost and Assured Means of Finance do not match',
      detail: `Difference of ₹${Math.abs(round2(output.projectCostFinanceDifference)).toLocaleString('en-IN')} detected. Anticipated subsidies are excluded from assured sources.`,
      stepKey: 'finance',
    });
  }
  if (output.anticipatedSubsidyAmount > 0) {
    warnings.push({
      id: 'anticipated-subsidy',
      severity: 'WARNING',
      section: 'Means of Finance',
      title: 'Anticipated subsidy entered',
      detail: `Subsidy of ₹${round2(output.anticipatedSubsidyAmount).toLocaleString('en-IN')} is marked Anticipated and excluded from assured funds.`,
      stepKey: 'finance',
    });
  }

  // 4. Historical Financials (existing business)
  if (isExisting && project.historicalFinancials.length === 0) {
    warnings.push({ id: 'no-hist-existing', severity: 'WARNING', section: 'Historical Financials', title: 'No historical financial years entered', detail: 'Existing business proposals should record available actual or provisional financial statements.', stepKey: 'historical' });
  }
  for (const h of output.historicalBS) {
    if (!h.data.isBalanced) {
      errors.push({
        id: `hist-bs-${h.financialYear}`,
        severity: 'ERROR',
        section: 'Historical Financials',
        title: `Historical Balance Sheet mismatch (${h.fyLabel})`,
        detail: `Difference of ₹${Math.abs(round2(h.data.difference)).toLocaleString('en-IN')} (Assets − Equity & Liabilities). Review figures or add an explanatory adjustment.`,
        stepKey: 'historical',
      });
    }
  }

  // 5. Financial Assumptions
  const allZeroRev = output.projectedPL.every((p) => p.revenueFromOperations === 0);
  if (allZeroRev) {
    errors.push({ id: 'missing-revenue-assumptions', severity: 'ERROR', section: 'Financial Assumptions', title: 'Projected revenue is zero across all years', detail: 'Enter base-year turnover/growth rates or operational capacity details.', stepKey: 'assumptions' });
  }
  if (project.assumptions.assets.length === 0 && ((output.projectCostByCategory.PLANT_MACHINERY || 0) > 0 || (output.projectCostByCategory.LAND_BUILDING || 0) > 0)) {
    warnings.push({ id: 'missing-depreciation-assets', severity: 'WARNING', section: 'Financial Assumptions', title: 'Fixed assets listed in Project Cost but Depreciation Schedule is empty', detail: 'Add asset categories with SLM or WDV rates so depreciation flows to P&L and Balance Sheet.', stepKey: 'assumptions' });
  }
  const hasTermLoanSource = (output.financeByType.TERM_LOAN || 0) > 0;
  const termLoans = project.assumptions.loans.filter((l) => !l.isWorkingCapital);
  if (hasTermLoanSource && termLoans.length === 0) {
    errors.push({ id: 'missing-loan-schedule', severity: 'ERROR', section: 'Financial Assumptions', title: 'Term loan in Means of Finance has no repayment schedule', detail: 'Add loan terms (interest rate, moratorium, tenure, frequency, method) under Loans & Interest.', stepKey: 'assumptions' });
  } else if (hasTermLoanSource && termLoans.length > 0) {
    const loanSum = termLoans.reduce((s, l) => s + (Number(l.amount) || 0), 0);
    if (Math.abs(loanSum - output.financeByType.TERM_LOAN) > BALANCE_TOLERANCE) {
      warnings.push({
        id: 'loan-sum-mismatch',
        severity: 'WARNING',
        section: 'Financial Assumptions',
        title: 'Loan schedule principal differs from Means of Finance Term Loan',
        detail: `Means of Finance Term Loan: ₹${round2(output.financeByType.TERM_LOAN).toLocaleString('en-IN')} vs Loan Schedule: ₹${round2(loanSum).toLocaleString('en-IN')}.`,
        stepKey: 'assumptions',
      });
    }
  }

  // 6. Projected Balance Sheet & Cash
  for (const bs of output.projectedBS) {
    if (!bs.isBalanced) {
      errors.push({
        id: `proj-bs-${bs.financialYear}`,
        severity: 'ERROR',
        section: 'Financial Projections',
        title: `Projected Balance Sheet does not balance (${bs.fyLabel})`,
        detail: `Difference: ₹${round2(bs.difference).toLocaleString('en-IN')}. ${bs.unbalancedCauses[0] || ''}`,
        stepKey: 'projections',
      });
    }
    if (bs.cashAndBank < -BALANCE_TOLERANCE) {
      warnings.push({
        id: `neg-cash-${bs.financialYear}`,
        severity: 'WARNING',
        section: 'Financial Projections',
        title: `Negative projected Cash & Bank balance (${bs.fyLabel})`,
        detail: `Closing balance is ₹${round2(bs.cashAndBank).toLocaleString('en-IN')}. Review working capital days, drawings, or loan structure.`,
        stepKey: 'projections',
      });
    }
  }

  // 7. Narrative placeholders check
  const placeholderChapters = project.narratives.filter((c) => c.included && /\[[^\]]{10,}\]/.test(c.content));
  if (placeholderChapters.length > 0) {
    recommendations.push({
      id: 'narrative-placeholders',
      severity: 'RECOMMENDATION',
      section: 'Report Narrative',
      title: `${placeholderChapters.length} narrative chapter(s) still contain bracketed prompts`,
      detail: `Review and complete: ${placeholderChapters.slice(0, 3).map((c) => c.title).join(', ')}${placeholderChapters.length > 3 ? '...' : ''}.`,
      stepKey: 'review',
    });
  }

  if (!project.technical.implementationMilestones.some((m) => m.targetDate.trim())) {
    recommendations.push({
      id: 'missing-milestone-dates',
      severity: 'RECOMMENDATION',
      section: 'Technical & Operational',
      title: 'Implementation schedule dates are blank',
      detail: 'Add indicative target dates for key milestones.',
      stepKey: 'technical',
    });
  }

  // Completeness score (deterministic section checklist)
  const checks = [
    Boolean(project.title.trim() && project.business.name.trim()),
    Boolean(project.projectLocation.trim()),
    project.business.promoters.length > 0,
    Boolean(project.technical.descriptionOfActivity.trim() || project.technical.items.length > 0),
    output.totalProjectCost > 0,
    output.totalAssuredMeansOfFinance > 0 && output.isProjectCostBalanced,
    !isExisting || project.historicalFinancials.length > 0,
    !allZeroRev,
    project.assumptions.expenses.some((e) => e.baseValue > 0 || e.byYear.some((v) => v > 0)),
    output.projectedBS.every((b) => b.isBalanced),
  ];
  const completedSections = checks.filter(Boolean).length;
  const totalSections = checks.length;
  const completenessPercent = Math.round((completedSections / totalSections) * 100);

  return {
    errors,
    warnings,
    recommendations,
    completenessPercent,
    completedSections,
    totalSections,
  };
}
