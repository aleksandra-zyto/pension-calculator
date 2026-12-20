import { ageInCompletedYears, earningsBase, estimateTakeHomeAnnual, ownGrossAnnual } from 'engine';
import type { AssumptionsConfig } from 'shared';
import { parseDobIso } from './dob.ts';
import type { FieldMessages, RawFormState, ValidationResult } from './formTypes.ts';

function toNumber(value: string): number | null {
  if (value.trim() === '') {
    return null;
  }
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

export function validateForm(
  raw: RawFormState,
  assumptions: AssumptionsConfig,
  today: string,
): ValidationResult {
  const errors: FieldMessages = {};
  const warnings: FieldMessages = {};

  // Date of birth.
  const dobIso = parseDobIso(raw);
  let currentAge: number | null = null;
  if (dobIso === null) {
    errors.dob = 'Enter a valid date of birth. You must be 18 or over.';
  } else if (dobIso > today) {
    errors.dob = 'Enter a valid date of birth. You must be 18 or over.';
  } else {
    currentAge = ageInCompletedYears(dobIso, today);
    if (currentAge < 18) {
      errors.dob = 'Enter a valid date of birth. You must be 18 or over.';
    }
  }

  // Region.
  if (raw.region === '') {
    errors.region = 'Choose where you live.';
  }

  // Salary.
  const salary = toNumber(raw.salary);
  if (salary === null || salary <= 0) {
    errors.salary = 'Enter your yearly salary before tax, more than £0.';
  } else {
    if (raw.earningsBasis === 'qualifying_earnings' && salary < assumptions.pension.autoEnrolment.lowerLimit) {
      warnings.salary =
        'Below the qualifying earnings lower limit, so contributions on this basis would be £0.';
    } else if (salary < assumptions.pension.autoEnrolment.trigger) {
      warnings.salary = "Below the auto-enrolment threshold, so you may not be enrolled automatically.";
    }
  }

  // Current pot.
  const currentPot = toNumber(raw.currentPot);
  if (currentPot === null || currentPot < 0) {
    errors.currentPot = 'Enter your current pension pot. Use £0 if you have none.';
  } else if (salary !== null && salary > 0 && currentPot > 40 * salary) {
    warnings.currentPot = 'That pot looks unusually large compared to your salary — check it is correct.';
  }

  // Own contribution percent.
  const ownPercent = toNumber(raw.ownContributionPercent);
  if (ownPercent === null || ownPercent < 0 || ownPercent > 100) {
    errors.ownContributionPercent = 'Enter a percentage between 0 and 100.';
  } else if (ownPercent > 30) {
    warnings.ownContributionPercent = 'That is a high percentage of your salary — check it is correct.';
  }

  // Employer fixed percent.
  const employerFixedPercent = toNumber(raw.employerFixedPercent);
  if (employerFixedPercent === null || employerFixedPercent < 0 || employerFixedPercent > 100) {
    errors.employerFixedPercent = 'Enter a percentage between 0 and 100.';
  }

  // Match cap percent (only relevant when matching is enabled).
  let employerMatchCapPercent: number | null = null;
  if (raw.employerMatchEnabled) {
    employerMatchCapPercent = toNumber(raw.employerMatchCapPercent);
    if (employerMatchCapPercent === null || employerMatchCapPercent < 0 || employerMatchCapPercent > 100) {
      errors.employerMatchCapPercent = 'Enter a percentage between 0 and 100.';
    }
  }

  // Combined annual allowance check (only once the inputs it depends on are individually valid).
  if (
    !errors.ownContributionPercent &&
    !errors.employerFixedPercent &&
    !errors.employerMatchCapPercent &&
    salary !== null &&
    salary > 0 &&
    ownPercent !== null &&
    employerFixedPercent !== null
  ) {
    const basis = raw.earningsBasis;
    const B = earningsBase(
      salary,
      basis,
      assumptions.pension.autoEnrolment.lowerLimit,
      assumptions.pension.autoEnrolment.upperLimit,
    );
    const matchPercentValue = raw.employerMatchEnabled
      ? Math.min(ownPercent * (toNumber(raw.employerMatchRatio) ?? 1), employerMatchCapPercent ?? 0)
      : 0;
    const ownGross = ownGrossAnnual(ownPercent, B);
    const employerGross = ((employerFixedPercent + matchPercentValue) / 100) * B;
    if (ownGross + employerGross > assumptions.pension.annualAllowance) {
      errors.ownContributionPercent = `Total pension contributions can't exceed the £${assumptions.pension.annualAllowance.toLocaleString()} yearly allowance.`;
    }
  }

  // Retirement age.
  const retirementAge = toNumber(raw.retirementAge);
  if (retirementAge === null || !Number.isInteger(retirementAge)) {
    errors.retirementAge = "Retirement age must be 57 or older. Pensions can't normally be accessed earlier.";
  } else if (retirementAge < assumptions.pension.minimumRetirementAge) {
    errors.retirementAge = "Retirement age must be 57 or older. Pensions can't normally be accessed earlier.";
  } else if (retirementAge > assumptions.pension.maximumRetirementAge) {
    errors.retirementAge = `Choose a retirement age of ${assumptions.pension.maximumRetirementAge} or younger.`;
  } else if (currentAge !== null && retirementAge <= currentAge) {
    errors.retirementAge = "You're already at or past this retirement age. This calculator is for planning ahead.";
  }

  // Target income.
  const targetIncomeAmount = toNumber(raw.targetIncomeAmount);
  const targetIncomeAnnual =
    targetIncomeAmount === null ? null : raw.targetIncomePeriod === 'month' ? targetIncomeAmount * 12 : targetIncomeAmount;
  if (targetIncomeAnnual === null || targetIncomeAnnual <= 0) {
    errors.targetIncomeAnnual = "Enter the yearly income you'd like after tax.";
  } else {
    const fullStatePension = assumptions.pension.statePensionWeekly * assumptions.pension.weeksPerYear;
    if (targetIncomeAnnual < fullStatePension) {
      warnings.targetIncomeAnnual = 'That is below the full State Pension amount — check this is what you meant.';
    } else if (salary !== null && salary > 0 && ownPercent !== null && !errors.salary) {
      const basis = raw.earningsBasis;
      const B = earningsBase(
        salary,
        basis,
        assumptions.pension.autoEnrolment.lowerLimit,
        assumptions.pension.autoEnrolment.upperLimit,
      );
      const takeHome = estimateTakeHomeAnnual(
        salary,
        ownGrossAnnual(ownPercent, B),
        assumptions.tax.personalAllowance,
        assumptions.tax.regions[raw.region === '' ? 'rest_of_uk' : raw.region],
      );
      if (targetIncomeAnnual > takeHome) {
        warnings.targetIncomeAnnual = 'That is above your estimated current take-home pay.';
      }
    }
  }

  // Plan-end age (advanced).
  const planEndAge = toNumber(raw.planEndAge);
  if (planEndAge !== null && retirementAge !== null && planEndAge <= retirementAge) {
    errors.planEndAge = 'The plan must end after you retire.';
  }

  // Advanced growth/fee sanity warnings.
  const inflation = toNumber(raw.inflation) ?? assumptions.economics.inflation;
  const annualFee = toNumber(raw.annualFee) ?? assumptions.economics.annualFee;
  const growthFields: Array<['growthCautious' | 'growthCentral' | 'growthOptimistic', string]> = [
    ['growthCautious', raw.growthCautious],
    ['growthCentral', raw.growthCentral],
    ['growthOptimistic', raw.growthOptimistic],
  ];
  for (const [key, value] of growthFields) {
    const growth = toNumber(value);
    if (growth === null) {
      continue;
    }
    const realReturn = (1 + growth - annualFee) / (1 + inflation) - 1;
    if (realReturn < 0) {
      warnings[key] = 'This assumes a negative real return after fees and inflation.';
    } else if (annualFee > growth) {
      warnings[key] = 'The fee is higher than the growth rate for this scenario.';
    }
  }

  return { errors, warnings };
}
