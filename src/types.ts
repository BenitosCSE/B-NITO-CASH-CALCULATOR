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
  tripKm?: number; // trip distance in km
  tripHours?: number; // trip duration in hours
  tripDays?: number; // trip duration in days
  tripNote?: string; // purpose / notes for accounting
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
