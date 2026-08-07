import { Category, DailyWorkLogEntry, PlannedPurchase, Transaction, UserSettings, WorkTimeCalculation } from '../types';

/**
 * Calculate hourly and daily rate based on user salary settings or custom override
 */
export function calculateWorkRates(settings: UserSettings): WorkTimeCalculation {
  const salary = Math.max(0, settings.monthlySalary || 0);
  const days = Math.max(1, settings.workingDaysInMonth || 21);
  const hoursPerDay = Math.max(1, settings.workingHoursPerDay || 8);

  const calculatedDailyRate = salary / days;
  const calculatedHourlyRate = calculatedDailyRate / hoursPerDay;

  const hourlyRate = settings.customHourlyRate && settings.customHourlyRate > 0
    ? settings.customHourlyRate
    : calculatedHourlyRate;

  const dailyRate = hourlyRate * hoursPerDay;

  return {
    monthlySalary: salary,
    workingDays: days,
    workingHoursPerDay: hoursPerDay,
    dailyRate,
    hourlyRate
  };
}

/**
 * Detailed Monthly Earnings breakdown including Overtime, Sick Leave, and Trip Amortization
 */
export interface DetailedMonthEarnings {
  regularHoursTotal: number;
  regularEarnings: number;
  overtimeHoursTotal: number;
  overtimeEarnings: number;
  weekendHoursTotal: number;
  weekendEarnings: number;
  sickLeaveDaysTotal: number;
  sickLeaveEarnings: number;
  absenceHoursTotal: number;
  absenceDeduction: number;
  totalTripKm: number;
  totalTripHours: number;
  totalTripAllowanceEarnings: number;
  amortizationKmEarnings: number;
  amortizationTimeEarnings: number;
  totalAmortizationEarnings: number;
  totalCalculatedEarnings: number;
  tripEntries: DailyWorkLogEntry[];
}

export function calculateDetailedMonthEarnings(
  settings: UserSettings,
  monthStr: string // 'YYYY-MM'
): DetailedMonthEarnings {
  const rates = calculateWorkRates(settings);
  const overtimeMult = settings.overtimeMultiplier || 1.5;
  const weekendMult = settings.weekendMultiplier || 2.0;
  const kmRate = settings.amortizationRatePerKm || 5.0;
  const tripAllowanceRate = settings.tripDailyAllowance || 0;
  const detailedLogs = settings.dailyWorkLogsDetailed || {};
  const simpleLogs = settings.dailyWorkLogs || {};

  let regularHoursTotal = 0;
  let overtimeHoursTotal = 0;
  let weekendHoursTotal = 0;
  let sickLeaveDaysTotal = 0;
  let sickLeaveEarnings = 0;
  let absenceHoursTotal = 0;
  let totalTripKm = 0;
  let totalTripHours = 0;
  let totalTripAllowanceEarnings = 0;
  let amortizationTimeEarnings = 0;
  const tripEntries: DailyWorkLogEntry[] = [];

  // Iterate over all keys matching monthStr YYYY-MM
  const allDates = Array.from(new Set([
    ...Object.keys(detailedLogs),
    ...Object.keys(simpleLogs)
  ])).filter(d => d.startsWith(monthStr));

  allDates.forEach(dateKey => {
    const detail = detailedLogs[dateKey];
    if (detail) {
      regularHoursTotal += detail.regularHours || 0;
      overtimeHoursTotal += detail.overtimeHours || 0;
      weekendHoursTotal += detail.weekendHours || 0;
      absenceHoursTotal += detail.absenceHours || 0;

      if (detail.sickLeave) {
        sickLeaveDaysTotal += 1;
        const defaultSickPercent = settings.sickLeaveDefaultPercent ?? 80;
        const percent = (detail.sickLeavePercent ?? defaultSickPercent) / 100;
        sickLeaveEarnings += rates.dailyRate * percent;
      }

      const hasTrip = (detail.tripKm && detail.tripKm > 0) || (detail.tripHours && detail.tripHours > 0) || (detail.tripDays && detail.tripDays > 0);
      if (hasTrip) {
        totalTripKm += detail.tripKm || 0;
        totalTripHours += detail.tripHours || 0;
        if (tripAllowanceRate > 0) {
          const daysCount = detail.tripDays || 1;
          totalTripAllowanceEarnings += daysCount * tripAllowanceRate;
        }
        if (detail.tripHours && detail.tripHours > 0) {
          amortizationTimeEarnings += detail.tripHours * rates.hourlyRate;
        }
        tripEntries.push(detail);
      }
    } else if (simpleLogs[dateKey]) {
      // Fallback for simple daily hours
      regularHoursTotal += simpleLogs[dateKey];
    }
  });

  const regularEarnings = regularHoursTotal * rates.hourlyRate;
  const overtimeEarnings = overtimeHoursTotal * rates.hourlyRate * overtimeMult;
  const weekendEarnings = weekendHoursTotal * rates.hourlyRate * weekendMult;
  const absenceDeduction = absenceHoursTotal * rates.hourlyRate;
  const amortizationKmEarnings = totalTripKm * kmRate;
  const totalAmortizationEarnings = amortizationKmEarnings + amortizationTimeEarnings + totalTripAllowanceEarnings;

  const totalCalculatedEarnings = Math.max(
    0,
    regularEarnings + overtimeEarnings + weekendEarnings + sickLeaveEarnings + totalAmortizationEarnings - absenceDeduction
  );

  return {
    regularHoursTotal,
    regularEarnings,
    overtimeHoursTotal,
    overtimeEarnings,
    weekendHoursTotal,
    weekendEarnings,
    sickLeaveDaysTotal,
    sickLeaveEarnings,
    absenceHoursTotal,
    absenceDeduction,
    totalTripKm,
    totalTripHours,
    totalTripAllowanceEarnings,
    amortizationKmEarnings,
    amortizationTimeEarnings,
    totalAmortizationEarnings,
    totalCalculatedEarnings,
    tripEntries
  };
}

/**
 * Convert monetary amount to hours/days of work
 */
export function formatWorkTime(amount: number, hourlyRate: number): string {
  if (!hourlyRate || hourlyRate <= 0 || amount <= 0) return '0 год';
  
  const totalHours = amount / hourlyRate;
  
  if (totalHours < 1) {
    const minutes = Math.round(totalHours * 60);
    return `${minutes} хв`;
  }
  
  if (totalHours < 8) {
    return `${totalHours.toFixed(1)} год`;
  }

  const workDays = (totalHours / 8).toFixed(1);
  return `${totalHours.toFixed(1)} год (~${workDays} дн)`;
}

/**
 * Calculate Rationality Index (0-100%) for a given set of transactions and categories.
 * Rationality Index = (Essential Expenses / Total Expenses) * 100
 */
export function calculateRationalityIndex(
  transactions: Transaction[],
  categories: Category[]
): { score: number; essentialSum: number; excessiveSum: number; totalSum: number } {
  const expenseTx = transactions.filter(t => t.type === 'expense');
  if (expenseTx.length === 0) {
    return { score: 100, essentialSum: 0, excessiveSum: 0, totalSum: 0 };
  }

  const categoryMap = new Map<string, Category>();
  categories.forEach(c => categoryMap.set(c.id, c));

  let essentialSum = 0;
  let excessiveSum = 0;

  expenseTx.forEach(t => {
    const cat = categoryMap.get(t.categoryId);
    const isTagExcessive = t.tags.some(tag => 
      ['непотрібне', 'надлишкове', 'імпульсивна_покупка', 'імпульсивне', 'зайве'].includes(tag.toLowerCase())
    );

    // If category is non-essential OR tagged as excessive
    if ((cat && !cat.isEssential) || isTagExcessive) {
      excessiveSum += t.amount;
    } else {
      essentialSum += t.amount;
    }
  });

  const totalSum = essentialSum + excessiveSum;
  if (totalSum === 0) return { score: 100, essentialSum: 0, excessiveSum: 0, totalSum: 0 };

  const score = Math.round((essentialSum / totalSum) * 100);
  return {
    score,
    essentialSum,
    excessiveSum,
    totalSum
  };
}

/**
 * Calculate budget adherence streak
 */
export function updateBudgetStreak(
  transactions: Transaction[],
  settings: UserSettings,
  categories: Category[]
): { currentStreak: number; bestStreak: number; todayStatus: 'under' | 'over' | 'none' } {
  const rates = calculateWorkRates(settings);
  if (rates.dailyRate <= 0) {
    return { currentStreak: settings.currentStreak || 0, bestStreak: settings.bestStreak || 0, todayStatus: 'none' };
  }

  // Group expense transactions by date string YYYY-MM-DD
  const dailyExpensesMap = new Map<string, number>();
  transactions.filter(t => t.type === 'expense').forEach(t => {
    const dateKey = t.date.split('T')[0];
    dailyExpensesMap.set(dateKey, (dailyExpensesMap.get(dateKey) || 0) + t.amount);
  });

  const todayStr = new Date().toISOString().split('T')[0];
  const todayExpense = dailyExpensesMap.get(todayStr) || 0;
  const todayStatus: 'under' | 'over' | 'none' = todayExpense === 0 ? 'none' : todayExpense <= rates.dailyRate ? 'under' : 'over';

  // Sort dates descending
  const dates = Array.from(dailyExpensesMap.keys()).sort().reverse();
  
  let currentStreak = 0;
  for (const d of dates) {
    const exp = dailyExpensesMap.get(d) || 0;
    if (exp <= rates.dailyRate) {
      currentStreak++;
    } else {
      break;
    }
  }

  const bestStreak = Math.max(settings.bestStreak || 0, currentStreak);

  return {
    currentStreak,
    bestStreak,
    todayStatus
  };
}

/**
 * Wishlist Coverage Calculator
 */
export function evaluateWishlistCoverage(
  plannedPurchases: PlannedPurchase[],
  monthlyFreeAllowance: number
): Array<PlannedPurchase & { isCovered: boolean; percentCovered: number; remainingNeeded: number }> {
  let accumBudget = Math.max(0, monthlyFreeAllowance);

  return plannedPurchases
    .filter(p => !p.convertedToTransaction)
    .sort((a, b) => {
      const pMap = { high: 1, medium: 2, low: 3 };
      return pMap[a.priority] - pMap[b.priority];
    })
    .map(item => {
      let isCovered = false;
      let percentCovered = 0;
      let remainingNeeded = item.amount;

      if (accumBudget >= item.amount) {
        isCovered = true;
        percentCovered = 100;
        remainingNeeded = 0;
        accumBudget -= item.amount;
      } else if (accumBudget > 0) {
        percentCovered = Math.round((accumBudget / item.amount) * 100);
        remainingNeeded = item.amount - accumBudget;
        accumBudget = 0;
      }

      return {
        ...item,
        isCovered,
        percentCovered,
        remainingNeeded
      };
    });
}

/**
 * What-If Simulator Result
 */
export interface WhatIfSimulation {
  categoryId?: string;
  categoryName?: string;
  reductionPercent: number; // 25, 50, 100
  monthlyCurrentSpent: number;
  monthlySaved: number;
  yearlySaved: number;
  affordableWishlistItems: PlannedPurchase[];
}

export function simulateCategoryReduction(
  categoryId: string,
  reductionPercent: number,
  transactions: Transaction[],
  categories: Category[],
  wishlist: PlannedPurchase[]
): WhatIfSimulation {
  const cat = categories.find(c => c.id === categoryId);
  const now = new Date();
  const currentMonthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  const currentMonthTx = transactions.filter(t => 
    t.type === 'expense' && 
    t.categoryId === categoryId && 
    t.date.startsWith(currentMonthStr)
  );

  const monthlySpent = currentMonthTx.reduce((sum, t) => sum + t.amount, 0);
  const monthlySaved = (monthlySpent * reductionPercent) / 100;
  const yearlySaved = monthlySaved * 12;

  const affordableWishlistItems = wishlist.filter(item => 
    !item.convertedToTransaction && item.amount <= yearlySaved
  );

  return {
    categoryId,
    categoryName: cat?.name || 'Всі нераціональні',
    reductionPercent,
    monthlyCurrentSpent: monthlySpent,
    monthlySaved,
    yearlySaved,
    affordableWishlistItems
  };
}

/**
 * Pattern Analysis helper
 */
export interface TagPatternObservation {
  tag: string;
  occurrences: number;
  totalAmount: number;
  hoursSpent: number;
  recommendation: string;
}

export function detectTagPatterns(
  transactions: Transaction[],
  hourlyRate: number
): TagPatternObservation[] {
  const tagStats = new Map<string, { count: number; sum: number }>();

  transactions.filter(t => t.type === 'expense').forEach(t => {
    t.tags.forEach(tag => {
      const cleanTag = tag.trim().toLowerCase();
      if (!cleanTag) return;
      const current = tagStats.get(cleanTag) || { count: 0, sum: 0 };
      tagStats.set(cleanTag, {
        count: current.count + 1,
        sum: current.sum + t.amount
      });
    });
  });

  const results: TagPatternObservation[] = [];

  tagStats.forEach((stat, tag) => {
    if (stat.count >= 3) {
      const hours = hourlyRate > 0 ? stat.sum / hourlyRate : 0;
      results.push({
        tag: tag.startsWith('#') ? tag : `#${tag}`,
        occurrences: stat.count,
        totalAmount: stat.sum,
        hoursSpent: hours,
        recommendation: stat.sum > 1500 
          ? `Тег "${tag}" зустрічається ${stat.count} разів (${stat.sum.toLocaleString('uk-UA')} ₴ / ~${hours.toFixed(1)} год). Розгляньте винесення в окрему категорію або встановлення ліміту.`
          : `Регулярна витрата за тегом "${tag}" (${stat.count} разів, ${stat.sum.toLocaleString('uk-UA')} ₴).`
      });
    }
  });

  return results.sort((a, b) => b.totalAmount - a.totalAmount);
}
