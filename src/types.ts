export type TransactionType = 'expense' | 'income';

export interface Transaction {
  id: string;
  amount: number;
  currency: string;
  type: TransactionType;
  categoryId: string;
  tags: string[];
  note: string;
  date: string; // ISO string YYYY-MM-DDTHH:mm
  createdAt: string;
  isRecurring?: boolean;
  recurringRuleId?: string | null;
}

export interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
  monthlyLimit: number; // 0 means no limit
  isEssential: boolean; // true = необхідне, false = надлишкове / імпульсивне
  type: TransactionType;
}

export interface RecurringRule {
  id: string;
  categoryId: string;
  amount: number;
  type: TransactionType;
  note: string;
  frequency: 'weekly' | 'monthly';
  dayOfMonth: number; // 1-31
  active: boolean;
  lastExecuted?: string;
}

export interface PlannedPurchase {
  id: string;
  title: string;
  amount: number;
  savedAmount?: number;
  monthlyContribution?: number;
  priority: 'low' | 'medium' | 'high';
  categoryId: string;
  deadline?: string;
  note?: string;
  convertedToTransaction: boolean;
  createdAt: string;
}

export interface DailyWorkLogEntry {
  date: string; // YYYY-MM-DD
  regularHours: number;
  overtimeHours: number;
  weekendHours?: number; // hours worked on weekends / holidays
  sickLeave: boolean;
  sickLeavePercent?: number; // e.g., 50, 80 or 100%
  absenceHours?: number; // hours away during shift
  tripKm?: number; // trip distance in km (S_total)
  tripHours?: number; // trip duration in hours
  tripMinutes?: number; // trip duration in minutes (T)
  tripDays?: number; // trip duration in days
  tripNote?: string; // purpose / notes for accounting
  tripCompensationCalculated?: number; // C_total
  tripBreakdown?: {
    cTime: number; // Компенсація робочого часу з ризиком
    cFuel: number; // Компенсація пального
    cWear: number; // Компенсація зносу та амортизації
  };
}

export interface UserSettings {
  pinHash: string;
  currency: string;
  lockTimeoutMinutes: number; // -1: off, 0: immediate, 1, 5, 15
  theme: string;
  monthlySalary: number; // e.g., 45000 ₴
  workingDaysInMonth: number; // e.g., 21
  workingHoursPerDay: number; // e.g., 8
  loggedWorkedHoursMonth?: number; // actual logged worked hours this month
  dailyWorkLogs?: Record<string, number>; // YYYY-MM-DD -> hours worked
  dailyWorkLogsDetailed?: Record<string, DailyWorkLogEntry>; // detailed YYYY-MM-DD log
  customHourlyRate?: number; // optional manual override
  overtimeMultiplier?: number; // default e.g. 1.5
  weekendMultiplier?: number; // default e.g. 2.0 (робота у вихідні / святкові)
  sickLeaveDefaultPercent?: number; // default e.g. 80 або 100%
  tripDailyAllowance?: number; // добові за відрядження грн/день
  amortizationRatePerKm?: number; // default e.g. 5.0 UAH/km
  defaultAmortizationTimeCompensation?: boolean; // compensate hourly rate during trip

  // Налаштування розрахунку витрат на службове авто (за методикою)
  vehicleValue?: number; // V: вартість ТЗ (грн), наприклад 200000
  vehicleResourceKm?: number; // R: ресурс авто до капремонту (км), наприклад 250000
  vehicleStartWearKm?: number; // S_start: еквівалент зносу холодного пуску (км), default 10
  vehicleFuelConsumption?: number; // N: витрата пального у міському циклі (л/100 км), default 9.0
  vehicleColdKm?: number; // S_cold: ліміт дистанції прогріву (км), default 3
  vehicleColdCoeff?: number; // K_cold: коефіцієнт холодного пуску, default 1.5
  vehicleGasPrice?: number; // P_benz: вартість 1л бензину (грн), default 58.0
  vehicleFuelPrice?: number; // P_norm: вартість 1л штатного пального газ/бензин (грн), default 58.0
  vehicleRiskCoeff?: number; // K_risk: коефіцієнт підвищеної небезпеки та суміщення, default 1.5

  enableNotifications: boolean;
  eveningReminderTime?: string; // e.g., "21:00"
  lastBackupDate?: string;
  currentStreak: number;
  bestStreak: number;
  lastStreakCheckDate?: string;
}

export interface DatabaseSchema {
  transactions: Transaction[];
  categories: Category[];
  recurringRules: RecurringRule[];
  plannedPurchases: PlannedPurchase[];
  settings: UserSettings;
}

export interface DatabaseExport {
  app: string;
  version: number;
  exportDate: string;
  data: DatabaseSchema;
}

export type DatePeriod = 'today' | 'week' | 'month' | 'quarter' | 'year' | 'custom';

export interface FilterOptions {
  period: DatePeriod;
  startDate?: string;
  endDate?: string;
  categoryId?: string;
  onlyExcessive?: boolean;
  searchQuery?: string;
}

export interface WorkTimeCalculation {
  hourlyRate: number;
  dailyRate: number;
  monthlySalary: number;
  workingDays: number;
  workingHoursPerDay: number;
}
