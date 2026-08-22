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
 * Parameters for vehicle compensation calculation (based on the official methodology)
 */
export interface VehicleTripCompensationParams {
  monthlySalary: number; // W (грн)
  workingDaysInMonth: number; // D (робочих днів у місяці)
  tripMinutes: number; // T (фактичний час завдання у хвилинах)
  riskCoeff: number; // K_risk (коефіцієнт суміщення та підвищеної небезпеки, default 1.5)
  fuelConsumptionNorm: number; // N (паспортна норма витрати пального л/100 км, default 9.0)
  coldStartCoeff: number; // K_cold (коефіцієнт холодного пуску, default 1.5)
  coldDistanceLimitKm: number; // S_cold ліміт прогріву (км, default 3.0)
  gasolinePrice: number; // P_benz (вартість 1 л бензину, грн)
  normalFuelPrice: number; // P_norm (вартість 1 л штатного пального газ/бензин, грн)
  totalDistanceKm: number; // S_total (фактичний кілометраж поїздки, км)
  vehicleValue: number; // V (ринкова/балансова вартість ТЗ, грн)
  vehicleResourceKm: number; // R (ресурс до капремонту, км, default 250 000)
  coldStartWearKm: number; // S_start (еквівалент зносу холодного пуску, км, default 10)
}

export interface VehicleTripCompensationResult {
  cTime: number; // Компенсація робочого часу з урахуванням ризиків (грн)
  cFuel: number; // Компенсація витраченого пального (грн)
  cWear: number; // Компенсація амортизаційного зносу (грн)
  cTotal: number; // Загальна компенсація C_total (грн)
  minuteRate: number; // Базова вартість 1 хвилини W / (D * 8 * 60)
  sCold: number; // Фактична дистанція прогріву (км)
  sNorm: number; // Маршова дистанція (км)
  fuelColdCost: number; // Вартість пального на прогрів
  fuelNormCost: number; // Вартість пального в маршовому режимі
  wearPerKm: number; // Вартість зносу на 1 км ідеального пробігу (V / R)
  effectiveWearKm: number; // Розрахунковий знос з урахуванням пуску (S_total + S_start)
}

/**
 * Розрахунок компенсації за використання особистого авто в службових цілях
 * Формула: C_total = C_time + C_fuel + C_wear
 */
export function calculateVehicleTripCompensation(
  params: Partial<VehicleTripCompensationParams> & { totalDistanceKm: number; tripMinutes?: number; tripHours?: number }
): VehicleTripCompensationResult {
  const W = Math.max(0, params.monthlySalary ?? 45000);
  const D = Math.max(1, params.workingDaysInMonth ?? 21);
  const rawMinutes = (params.tripMinutes && params.tripMinutes > 0)
    ? params.tripMinutes
    : (params.tripHours ? Math.round(params.tripHours * 60) : 0);
  const T = Math.max(0, rawMinutes);
  const K_risk = params.riskCoeff ?? 1.5;

  const N = params.fuelConsumptionNorm ?? 9.0;
  const K_cold = params.coldStartCoeff ?? 1.5;
  const S_cold_limit = params.coldDistanceLimitKm ?? 3.0;
  const P_benz = params.gasolinePrice ?? 58.0;
  const P_norm = params.normalFuelPrice ?? 58.0;

  const S_total = Math.max(0, params.totalDistanceKm || 0);
  const V = params.vehicleValue ?? 200000;
  const R = Math.max(1, params.vehicleResourceKm ?? 250000);
  const S_start = params.coldStartWearKm ?? 10.0;

  // Блок 1. Розрахунок вартості робочого часу та суміщення посад (C_time)
  // Оклад вже покриває базову вартість робочого часу, тому компенсується лише надбавка понад оклад:
  // C_time = (W / (D * 8 * 60)) * T * (K_risk - 1)
  const minuteRate = W > 0 ? W / (D * 8 * 60) : 0;
  const timeCoeff = Math.max(0, K_risk - 1);
  const cTime = minuteRate * T * timeCoeff;

  // Блок 2. Розрахунок витрат пального (C_fuel)
  // C_fuel = ( (N * K_cold / 100) * S_cold * P_benz ) + ( (N / 100) * S_norm * P_norm )
  const sCold = S_total > 0 ? Math.min(S_total, S_cold_limit) : 0;
  const sNorm = S_total > 0 ? Math.max(0, S_total - sCold) : 0;
  const fuelColdCost = (N * K_cold / 100) * sCold * P_benz;
  const fuelNormCost = (N / 100) * sNorm * P_norm;
  const cFuel = S_total > 0 ? (fuelColdCost + fuelNormCost) : 0;

  // Блок 3. Розрахунок лінійної амортизації та еквівалентного зносу (C_wear)
  // C_wear = (V / R) * (S_total + S_start)
  const wearPerKm = V / R;
  const effectiveWearKm = S_total > 0 ? (S_total + S_start) : 0;
  const cWear = S_total > 0 ? (wearPerKm * effectiveWearKm) : 0;

  const cTotal = cTime + cFuel + cWear;

  return {
    cTime: Math.round(cTime * 100) / 100,
    cFuel: Math.round(cFuel * 100) / 100,
    cWear: Math.round(cWear * 100) / 100,
    cTotal: Math.round(cTotal * 100) / 100,
    minuteRate,
    sCold,
    sNorm,
    fuelColdCost: Math.round(fuelColdCost * 100) / 100,
    fuelNormCost: Math.round(fuelNormCost * 100) / 100,
    wearPerKm: Math.round(wearPerKm * 1000) / 1000,
    effectiveWearKm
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
  totalTripMinutes: number;
  totalTripAllowanceEarnings: number;
  vehicleTimeEarnings: number; // C_time total
  vehicleFuelEarnings: number; // C_fuel total
  vehicleWearEarnings: number; // C_wear total
  totalVehicleCompensation: number; // C_total sum
  amortizationKmEarnings: number; // Legacy or direct alias
  amortizationTimeEarnings: number; // Legacy alias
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
  let totalTripMinutes = 0;
  let totalTripAllowanceEarnings = 0;
  let vehicleTimeEarnings = 0;
  let vehicleFuelEarnings = 0;
  let vehicleWearEarnings = 0;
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

      const tripKm = detail.tripKm || 0;
      const tripHours = detail.tripHours || 0;
      const tripMinutes = (detail.tripMinutes && detail.tripMinutes > 0)
        ? detail.tripMinutes
        : Math.round(tripHours * 60);

      const hasTrip = tripKm > 0 || tripMinutes > 0 || (detail.tripDays && detail.tripDays > 0);
      if (hasTrip) {
        totalTripKm += tripKm;
        totalTripHours += tripMinutes > 0 ? (tripMinutes / 60) : tripHours;
        totalTripMinutes += tripMinutes;

        if (tripAllowanceRate > 0) {
          const daysCount = detail.tripDays || 1;
          totalTripAllowanceEarnings += daysCount * tripAllowanceRate;
        }

        // Розраховуємо компенсацію за формулою з методички
        const compensation = calculateVehicleTripCompensation({
          monthlySalary: settings.monthlySalary,
          workingDaysInMonth: settings.workingDaysInMonth,
          tripMinutes: tripMinutes,
          riskCoeff: settings.vehicleRiskCoeff ?? 1.5,
          fuelConsumptionNorm: settings.vehicleFuelConsumption ?? 9.0,
          coldStartCoeff: settings.vehicleColdCoeff ?? 1.5,
          coldDistanceLimitKm: settings.vehicleColdKm ?? 3.0,
          gasolinePrice: settings.vehicleGasPrice ?? 58.0,
          normalFuelPrice: settings.vehicleFuelPrice ?? 58.0,
          totalDistanceKm: tripKm,
          vehicleValue: settings.vehicleValue ?? 200000,
          vehicleResourceKm: settings.vehicleResourceKm ?? 250000,
          coldStartWearKm: settings.vehicleStartWearKm ?? 10.0
        });

        vehicleTimeEarnings += compensation.cTime;
        vehicleFuelEarnings += compensation.cFuel;
        vehicleWearEarnings += compensation.cWear;

        tripEntries.push({
          ...detail,
          tripMinutes,
          tripCompensationCalculated: compensation.cTotal,
          tripBreakdown: {
            cTime: compensation.cTime,
            cFuel: compensation.cFuel,
            cWear: compensation.cWear
          }
        });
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

  const totalVehicleCompensation = vehicleTimeEarnings + vehicleFuelEarnings + vehicleWearEarnings;
  const totalAmortizationEarnings = totalVehicleCompensation + totalTripAllowanceEarnings;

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
    totalTripHours: Math.round(totalTripHours * 10) / 10,
    totalTripMinutes,
    totalTripAllowanceEarnings,
    vehicleTimeEarnings: Math.round(vehicleTimeEarnings * 100) / 100,
    vehicleFuelEarnings: Math.round(fuelFormat(vehicleFuelEarnings)),
    vehicleWearEarnings: Math.round(vehicleWearEarnings * 100) / 100,
    totalVehicleCompensation: Math.round(totalVehicleCompensation * 100) / 100,
    amortizationKmEarnings: Math.round(vehicleWearEarnings * 100) / 100,
    amortizationTimeEarnings: Math.round(vehicleTimeEarnings * 100) / 100,
    totalAmortizationEarnings: Math.round(totalAmortizationEarnings * 100) / 100,
    totalCalculatedEarnings: Math.round(totalCalculatedEarnings * 100) / 100,
    tripEntries
  };
}

function fuelFormat(val: number): number {
  return Math.round(val * 100) / 100;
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
