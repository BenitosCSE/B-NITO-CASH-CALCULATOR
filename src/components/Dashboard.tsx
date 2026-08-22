import React, { useState, useMemo } from 'react';
import {
  Calendar,
  Clock,
  Car,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Plus,
  TrendingUp,
  Coins,
  ShoppingBag,
  Check,
  Trash2,
  Info,
  ChevronRight,
  ArrowUpRight,
  Flame,
  Zap
} from 'lucide-react';
import { Category, DailyWorkLogEntry, PlannedPurchase, Transaction, UserSettings } from '../types';
import {
  calculateDetailedMonthEarnings,
  calculateVehicleTripCompensation,
  calculateWorkRates,
  formatWorkTime
} from '../lib/calculations';

interface DashboardProps {
  transactions: Transaction[];
  categories: Category[];
  settings: UserSettings;
  plannedPurchases?: PlannedPurchase[];
  onOpenAddModal: () => void;
  onEditTransaction: (tx: Transaction) => void;
  onDeleteTransaction: (id: string) => void;
  onNavigateToTab: (tab: 'budget' | 'analytics' | 'wishlist' | 'settings') => void;
  onSaveSettings?: (newSettings: UserSettings) => Promise<void>;
  onSavePlannedPurchase?: (item: PlannedPurchase) => Promise<void>;
  onDeletePlannedPurchase?: (id: string) => Promise<void>;
  onConvertToTransaction?: (item: PlannedPurchase) => Promise<void>;
}

export const Dashboard: React.FC<DashboardProps> = ({
  transactions,
  categories,
  settings,
  plannedPurchases = [],
  onOpenAddModal,
  onEditTransaction,
  onDeleteTransaction,
  onNavigateToTab,
  onSaveSettings,
  onSavePlannedPurchase,
  onDeletePlannedPurchase,
  onConvertToTransaction
}) => {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const currentMonthStr = `${year}-${String(month).padStart(2, '0')}`;
  const todayIsoDate = `${year}-${String(month).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  // State
  const [isDayModalOpen, setIsDayModalOpen] = useState<boolean>(false);
  const [selectedDate, setSelectedDate] = useState<string>(todayIsoDate);
  const [budgetBaseMode, setBudgetBaseMode] = useState<'projected' | 'earned_now'>('projected');
  const [isAddWishlistOpen, setIsAddWishlistOpen] = useState<boolean>(false);
  const [newWishlistTitle, setNewWishlistTitle] = useState<string>('');
  const [newWishlistAmount, setNewWishlistAmount] = useState<string>('');
  const [newWishlistCategory, setNewWishlistCategory] = useState<string>('');
  const [newWishlistPriority, setNewWishlistPriority] = useState<'low' | 'medium' | 'high'>('medium');

  // Day Form State
  const [dayRegularHours, setDayRegularHours] = useState<string>('8.0');
  const [dayOvertimeHours, setDayOvertimeHours] = useState<string>('0.0');
  const [dayWeekendHours, setDayWeekendHours] = useState<string>('0.0');
  const [dayAbsenceHours, setDayAbsenceHours] = useState<string>('0.0');
  const [daySickLeave, setDaySickLeave] = useState<boolean>(false);
  const [daySickLeavePercent, setDaySickLeavePercent] = useState<number>(settings.sickLeaveDefaultPercent || 80);
  const [dayTripKm, setDayTripKm] = useState<string>('0.0');
  const [dayTripMinutes, setDayTripMinutes] = useState<string>('0');
  const [dayTripNote, setDayTripNote] = useState<string>('');

  const rates = calculateWorkRates(settings);
  const detailedEarnings = calculateDetailedMonthEarnings(settings, currentMonthStr);

  // Month progress and days count
  const targetWorkingDays = settings.workingDaysInMonth || 21;
  const detailedLogs = settings.dailyWorkLogsDetailed || {};

  // Count days logged this month
  const currentMonthLogKeys = Object.keys(detailedLogs).filter(k => k.startsWith(currentMonthStr));
  const loggedWorkingDaysCount = currentMonthLogKeys.filter(k => {
    const entry = detailedLogs[k];
    return (
      (entry.regularHours && entry.regularHours > 0) ||
      (entry.overtimeHours && entry.overtimeHours > 0) ||
      (entry.weekendHours && entry.weekendHours > 0) ||
      entry.sickLeave
    );
  }).length;

  const remainingWorkingDays = Math.max(0, targetWorkingDays - loggedWorkingDaysCount);
  const progressPercent = Math.min(100, Math.round((loggedWorkingDaysCount / targetWorkingDays) * 100));

  // Big Metric 1: Earned So Far (Фактично зароблено на зараз)
  const earnedSoFar = detailedEarnings.totalCalculatedEarnings;

  // Big Metric 2: Projected for Month (Скільки маємо заробити з урахуванням закритих днів і залишку)
  // Formula: Зароблено за закриті дні + (Залишкові робочі дні * ставка за 8 годин)
  const projectedMonthTotal = Math.round(earnedSoFar + remainingWorkingDays * rates.dailyRate);

  // Month transactions and expense
  const monthTransactions = transactions.filter(t => t.date.startsWith(currentMonthStr));
  const totalExpense = monthTransactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  // Budget balance based on mode
  const currentBaseIncome = budgetBaseMode === 'projected' ? projectedMonthTotal : earnedSoFar;
  const availableBudgetBalance = Math.max(0, currentBaseIncome - totalExpense);

  // Format ukrainian date
  const formattedTodayDate = useMemo(() => {
    const d = new Date(selectedDate);
    const day = d.getDate();
    const monthsUa = [
      'січня', 'лютого', 'березня', 'квітня', 'травня', 'червня',
      'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня'
    ];
    const weekdaysUa = ['Неділя', 'Понеділок', 'Вівторок', 'Середа', 'Четвер', 'Пʼятниця', 'Субота'];
    return `${day} ${monthsUa[d.getMonth()]} ${d.getFullYear()}, ${weekdaysUa[d.getDay()]}`;
  }, [selectedDate]);

  // Open day modal and prefill data
  const handleOpenDayModal = (dateStr: string = todayIsoDate) => {
    setSelectedDate(dateStr);
    const existing = detailedLogs[dateStr];
    if (existing) {
      setDayRegularHours(String(existing.regularHours ?? 8.0));
      setDayOvertimeHours(String(existing.overtimeHours ?? 0.0));
      setDayWeekendHours(String(existing.weekendHours ?? 0.0));
      setDayAbsenceHours(String(existing.absenceHours ?? 0.0));
      setDaySickLeave(Boolean(existing.sickLeave));
      setDaySickLeavePercent(existing.sickLeavePercent ?? settings.sickLeaveDefaultPercent ?? 80);
      setDayTripKm(String(existing.tripKm ?? 0.0));
      setDayTripMinutes(
        String(
          existing.tripMinutes && existing.tripMinutes > 0
            ? existing.tripMinutes
            : existing.tripHours ? Math.round(existing.tripHours * 60) : 0
        )
      );
      setDayTripNote(existing.tripNote ?? '');
    } else {
      setDayRegularHours('8.0');
      setDayOvertimeHours('0.0');
      setDayWeekendHours('0.0');
      setDayAbsenceHours('0.0');
      setDaySickLeave(false);
      setDaySickLeavePercent(settings.sickLeaveDefaultPercent || 80);
      setDayTripKm('0.0');
      setDayTripMinutes('0');
      setDayTripNote('');
    }
    setIsDayModalOpen(true);
  };

  // Live calculation for vehicle trip inside modal
  const tripKmNum = parseFloat(dayTripKm) || 0;
  const tripMinutesNum = parseInt(dayTripMinutes) || 0;
  const liveTripCalc = useMemo(() => {
    if (tripKmNum <= 0 && tripMinutesNum <= 0) return null;
    return calculateVehicleTripCompensation({
      monthlySalary: settings.monthlySalary,
      workingDaysInMonth: settings.workingDaysInMonth,
      tripMinutes: tripMinutesNum,
      riskCoeff: settings.vehicleRiskCoeff ?? 1.5,
      fuelConsumptionNorm: settings.vehicleFuelConsumption ?? 9.0,
      coldStartCoeff: settings.vehicleColdCoeff ?? 1.5,
      coldDistanceLimitKm: settings.vehicleColdKm ?? 3.0,
      gasolinePrice: settings.vehicleGasPrice ?? 58.0,
      normalFuelPrice: settings.vehicleFuelPrice ?? 58.0,
      totalDistanceKm: tripKmNum,
      vehicleValue: settings.vehicleValue ?? 200000,
      vehicleResourceKm: settings.vehicleResourceKm ?? 250000,
      coldStartWearKm: settings.vehicleStartWearKm ?? 10.0
    });
  }, [tripKmNum, tripMinutesNum, settings]);

  // Save Day Entry
  const handleSaveDayEntry = async () => {
    if (!onSaveSettings) return;

    const regH = parseFloat(dayRegularHours) || 0;
    const overH = parseFloat(dayOvertimeHours) || 0;
    const weekH = parseFloat(dayWeekendHours) || 0;
    const absH = parseFloat(dayAbsenceHours) || 0;
    const km = parseFloat(dayTripKm) || 0;
    const mins = parseInt(dayTripMinutes) || 0;

    const updatedLogs = { ...detailedLogs };

    if (regH === 0 && overH === 0 && weekH === 0 && absH === 0 && !daySickLeave && km === 0 && mins === 0) {
      delete updatedLogs[selectedDate];
    } else {
      const entry: DailyWorkLogEntry = {
        date: selectedDate,
        regularHours: regH,
        overtimeHours: overH,
        weekendHours: weekH,
        absenceHours: absH,
        sickLeave: daySickLeave,
        sickLeavePercent: daySickLeave ? daySickLeavePercent : undefined,
        tripKm: km > 0 ? km : undefined,
        tripMinutes: mins > 0 ? mins : undefined,
        tripHours: mins > 0 ? Math.round((mins / 60) * 10) / 10 : undefined,
        tripNote: dayTripNote.trim() || undefined,
        tripCompensationCalculated: liveTripCalc ? liveTripCalc.cTotal : undefined,
        tripBreakdown: liveTripCalc
          ? {
              cTime: liveTripCalc.cTime,
              cFuel: liveTripCalc.cFuel,
              cWear: liveTripCalc.cWear
            }
          : undefined
      };
      updatedLogs[selectedDate] = entry;
    }

    const updatedSettings: UserSettings = {
      ...settings,
      dailyWorkLogsDetailed: updatedLogs
    };

    await onSaveSettings(updatedSettings);
    setIsDayModalOpen(false);
  };

  // Add planned purchase
  const handleCreatePlannedPurchase = async () => {
    if (!onSavePlannedPurchase || !newWishlistTitle.trim() || !newWishlistAmount) return;
    const amount = parseFloat(newWishlistAmount) || 0;
    if (amount <= 0) return;

    const item: PlannedPurchase = {
      id: `plan_${Date.now()}`,
      title: newWishlistTitle.trim(),
      amount,
      priority: newWishlistPriority,
      categoryId: newWishlistCategory || categories[0]?.id || '',
      convertedToTransaction: false,
      createdAt: new Date().toISOString()
    };

    await onSavePlannedPurchase(item);
    setNewWishlistTitle('');
    setNewWishlistAmount('');
    setIsAddWishlistOpen(false);
  };

  const pendingPurchases = plannedPurchases.filter(p => !p.convertedToTransaction);

  return (
    <div className="space-y-6 pb-20 animate-fade-in">
      {/* 1. TOP HEADER: DATE & QUICK FILL TRIGGER */}
      <button
        type="button"
        onClick={() => handleOpenDayModal(todayIsoDate)}
        className="w-full text-left glass-card rounded-3xl p-5 border border-zinc-800 hover:border-orange-500/50 transition-all duration-200 group relative overflow-hidden shadow-lg"
      >
        <div className="absolute top-0 right-0 w-36 h-36 bg-orange-500/10 rounded-full blur-3xl group-hover:bg-orange-500/20 transition-all pointer-events-none" />

        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-orange-400 uppercase tracking-wider">
              <Calendar className="w-4 h-4" />
              <span>Поточна дата</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              {formattedTodayDate}
            </h2>
            <p className="text-xs text-zinc-400">
              Натисніть для швидкого заповнення зміни та поїздки за цей день
            </p>
          </div>

          <div className="p-3 rounded-2xl bg-orange-500/15 border border-orange-500/30 text-orange-400 group-hover:bg-orange-500 group-hover:text-white transition-all shadow-md">
            <Clock className="w-5 h-5" />
          </div>
        </div>
      </button>

      {/* 2. PROGRESS BAR: WORK MONTH FULFILLMENT */}
      <div className="glass-card rounded-3xl p-5 border border-zinc-800 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-orange-400" />
            <span className="text-xs font-bold text-zinc-300 uppercase tracking-wider">
              Прогрес робочого місяця
            </span>
          </div>
          <span className="text-xs font-extrabold text-orange-400 bg-orange-500/10 px-2.5 py-1 rounded-full border border-orange-500/20">
            {progressPercent}%
          </span>
        </div>

        <div className="flex items-baseline justify-between text-sm">
          <div className="font-extrabold text-white">
            <span className="text-lg text-orange-400 font-black">{loggedWorkingDaysCount}</span> / {targetWorkingDays} повних робочих днів відпрацьовано
          </div>
          <span className="text-xs text-zinc-400">
            Залишилось: <strong className="text-zinc-200">{remainingWorkingDays} дн</strong>
          </span>
        </div>

        <div className="w-full bg-zinc-900 rounded-full h-3 overflow-hidden p-0.5 border border-zinc-800">
          <div
            className="bg-gradient-to-r from-orange-600 to-orange-400 h-full rounded-full transition-all duration-500 shadow-sm"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* 3. TWO BIG METRICS: EARNED SO FAR vs. PROJECTED TOTAL */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Metric 1: Earned So Far */}
        <div className="glass-card rounded-3xl p-5 border border-zinc-800 space-y-2 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
              Фактично зароблено на зараз
            </span>
            <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
              За {loggedWorkingDaysCount} закритих днів
            </span>
          </div>

          <div className="text-3xl sm:text-4xl font-black text-emerald-400 tracking-tight">
            {Math.round(earnedSoFar).toLocaleString('uk-UA')} ₴
          </div>

          <div className="text-[11px] text-zinc-400 space-y-0.5 pt-2 border-t border-zinc-800/80">
            <div className="flex justify-between">
              <span>Основні години ({detailedEarnings.regularHoursTotal}г):</span>
              <span className="font-semibold text-zinc-300">{Math.round(detailedEarnings.regularEarnings).toLocaleString('uk-UA')} ₴</span>
            </div>
            {detailedEarnings.overtimeHoursTotal > 0 && (
              <div className="flex justify-between text-orange-400">
                <span>Надгодини (+{detailedEarnings.overtimeHoursTotal}г):</span>
                <span className="font-semibold">{Math.round(detailedEarnings.overtimeEarnings).toLocaleString('uk-UA')} ₴</span>
              </div>
            )}
            {detailedEarnings.totalVehicleCompensation > 0 && (
              <div className="flex justify-between text-blue-400">
                <span>Компенсація авто ({detailedEarnings.totalTripKm} км):</span>
                <span className="font-semibold">{Math.round(detailedEarnings.totalVehicleCompensation).toLocaleString('uk-UA')} ₴</span>
              </div>
            )}
          </div>
        </div>

        {/* Metric 2: Projected for Month */}
        <div className="glass-card rounded-3xl p-5 border border-zinc-800 space-y-2 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
              Прогноз на місяць
            </span>
            <span className="text-[10px] font-bold text-orange-400 bg-orange-500/10 border border-orange-500/20 px-2 py-0.5 rounded-full">
              Закриті + залишок по 8г
            </span>
          </div>

          <div className="text-3xl sm:text-4xl font-black text-orange-400 tracking-tight">
            {projectedMonthTotal.toLocaleString('uk-UA')} ₴
          </div>

          <div className="text-[11px] text-zinc-400 space-y-0.5 pt-2 border-t border-zinc-800/80">
            <div className="flex justify-between">
              <span>Залишок ({remainingWorkingDays} дн × {Math.round(rates.dailyRate)} ₴):</span>
              <span className="font-semibold text-zinc-300">+{Math.round(remainingWorkingDays * rates.dailyRate).toLocaleString('uk-UA')} ₴</span>
            </div>
            <div className="flex justify-between text-zinc-500 text-[10px]">
              <span>Денна ставка (8 год):</span>
              <span>{Math.round(rates.dailyRate).toLocaleString('uk-UA')} ₴/день</span>
            </div>
          </div>
        </div>
      </div>

      {/* 4. PLANNED PURCHASES / BUDGETING SECTION WITH DYNAMIC BASE TOGGLE */}
      <div className="glass-card rounded-3xl p-5 border border-zinc-800 space-y-4">
        {/* Header & Mode Switcher */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-zinc-800">
          <div>
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-orange-400" />
              <h3 className="text-base font-extrabold text-white tracking-tight">
                Заплановані покупки & Бюджет
              </h3>
            </div>
            <p className="text-xs text-zinc-400 mt-0.5">
              Розрахунок доступності покупок від прогнозу або заробленого
            </p>
          </div>

          {/* Interactive Toggle for Calculation Base */}
          <button
            type="button"
            onClick={() => setBudgetBaseMode(prev => prev === 'projected' ? 'earned_now' : 'projected')}
            className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-zinc-900 border border-zinc-700 hover:border-orange-500/50 text-left transition-all active:scale-95"
            title="Натисніть, щоб змінити базу розрахунку"
          >
            <Coins className="w-4 h-4 text-orange-400 shrink-0" />
            <div>
              <span className="block text-[10px] uppercase font-bold text-zinc-400">
                База розрахунку (клікніть для зміни)
              </span>
              <span className="block text-xs font-black text-white">
                {budgetBaseMode === 'projected' ? 'Від прогнозу місяця' : 'Від заробленого на зараз'}
              </span>
            </div>
          </button>
        </div>

        {/* Interactive Available Balance Card */}
        <button
          type="button"
          onClick={() => setBudgetBaseMode(prev => prev === 'projected' ? 'earned_now' : 'projected')}
          className="w-full text-left p-4 rounded-2xl bg-zinc-950 border border-zinc-800 hover:border-orange-500/40 transition-all group"
        >
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span className="flex items-center gap-1.5">
              <span>Доступний баланс на покупки ({budgetBaseMode === 'projected' ? 'Прогноз' : 'Зароблено'} − Витрати)</span>
              <span className="text-[10px] text-orange-400 underline font-semibold">(змінити базу)</span>
            </span>
            <span className="text-zinc-500">Витрати: {totalExpense.toLocaleString('uk-UA')} ₴</span>
          </div>

          <div className="text-2xl sm:text-3xl font-black text-white mt-1 group-hover:text-orange-400 transition-colors">
            {availableBudgetBalance.toLocaleString('uk-UA')} ₴
          </div>
        </button>

        {/* Planned Purchases List */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between pt-1">
            <span className="text-xs font-bold text-zinc-300">
              Список запланованих покупок ({pendingPurchases.length})
            </span>
            <button
              type="button"
              onClick={() => setIsAddWishlistOpen(true)}
              className="px-3 py-1.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs flex items-center gap-1 shadow-sm transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              Додати покупку
            </button>
          </div>

          {pendingPurchases.length === 0 ? (
            <div className="p-6 text-center rounded-2xl bg-zinc-900/50 border border-dashed border-zinc-800 text-zinc-500 text-xs">
              Немає запланованих покупок. Додайте ціль для планування бюджету!
            </div>
          ) : (
            pendingPurchases.map(item => {
              const isAffordable = availableBudgetBalance >= item.amount;
              const remainingNeeded = Math.max(0, item.amount - availableBudgetBalance);
              const workTime = formatWorkTime(item.amount, rates.hourlyRate);

              return (
                <div
                  key={item.id}
                  className="p-3.5 rounded-2xl bg-zinc-900/80 border border-zinc-800 hover:border-zinc-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-white">{item.title}</span>
                      <span
                        className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase ${
                          item.priority === 'high'
                            ? 'bg-red-500/20 text-red-300 border border-red-500/30'
                            : item.priority === 'medium'
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                            : 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                        }`}
                      >
                        {item.priority === 'high' ? 'Високий' : item.priority === 'medium' ? 'Середній' : 'Низький'}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 text-xs text-zinc-400">
                      <span>Вартість: <strong className="text-white">{item.amount.toLocaleString('uk-UA')} ₴</strong></span>
                      <span>Час роботи: <strong className="text-orange-400">{workTime}</strong></span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center">
                    {isAffordable ? (
                      <span className="flex items-center gap-1 text-xs font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-xl">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Доступно
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-xs font-semibold text-zinc-400 bg-zinc-950 px-2.5 py-1 rounded-xl border border-zinc-800">
                        <AlertCircle className="w-3.5 h-3.5 text-amber-400" />
                        Ще {remainingNeeded.toLocaleString('uk-UA')} ₴
                      </span>
                    )}

                    {onConvertToTransaction && (
                      <button
                        type="button"
                        onClick={() => onConvertToTransaction(item)}
                        className="px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-emerald-600 hover:text-white text-zinc-200 text-xs font-bold flex items-center gap-1 transition-all"
                        title="Купити і списати з бюджету"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Купити
                      </button>
                    )}

                    {onDeletePlannedPurchase && (
                      <button
                        type="button"
                        onClick={() => onDeletePlannedPurchase(item.id)}
                        className="p-1.5 rounded-xl bg-zinc-900 hover:bg-red-500/20 hover:text-red-400 text-zinc-500 transition-all"
                        title="Видалити"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* QUICK DAY LOG & TRIP MODAL (OPENED BY CLICKING DATE) */}
      {isDayModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in overflow-y-auto">
          <div className="bg-zinc-950 border border-zinc-800 w-full max-w-lg rounded-3xl p-5 sm:p-6 space-y-4 shadow-2xl my-8">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-orange-500/20 text-orange-400 flex items-center justify-center">
                  <Calendar className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-white">
                    Заповнення зміни & Експедиції
                  </h3>
                  <p className="text-xs text-zinc-400">{selectedDate}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsDayModalOpen(false)}
                className="p-1.5 rounded-xl bg-zinc-900 text-zinc-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            {/* Date selector */}
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                Дата зміни:
              </label>
              <input
                type="date"
                value={selectedDate}
                onChange={e => handleOpenDayModal(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white font-bold focus:border-orange-500"
              />
            </div>

            {/* Hours Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Основні години (ставка {Math.round(rates.hourlyRate)} ₴/год):
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={dayRegularHours}
                  onChange={e => setDayRegularHours(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white font-bold focus:border-orange-500"
                  placeholder="8.0"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-orange-400 mb-1">
                  Понаднормові години (надгодини, х{settings.overtimeMultiplier || 1.5}):
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={dayOvertimeHours}
                  onChange={e => setDayOvertimeHours(e.target.value)}
                  className="w-full bg-zinc-900 border border-orange-500/30 rounded-xl px-3 py-2 text-sm text-white font-bold focus:border-orange-500"
                  placeholder="0.0"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-amber-400 mb-1">
                  Вихідні / святкові години (х{settings.weekendMultiplier || 2.0}):
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={dayWeekendHours}
                  onChange={e => setDayWeekendHours(e.target.value)}
                  className="w-full bg-zinc-900 border border-amber-500/30 rounded-xl px-3 py-2 text-sm text-white font-bold focus:border-amber-500"
                  placeholder="0.0"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1">
                  Відпрошування / відсутність (години):
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={dayAbsenceHours}
                  onChange={e => setDayAbsenceHours(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white font-bold focus:border-zinc-700"
                  placeholder="0.0"
                />
              </div>
            </div>

            {/* Sick Leave */}
            <div className="p-3 bg-purple-950/20 border border-purple-500/30 rounded-2xl flex items-center justify-between">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="dashSickCheck"
                  checked={daySickLeave}
                  onChange={e => setDaySickLeave(e.target.checked)}
                  className="w-4 h-4 accent-purple-500 rounded"
                />
                <label htmlFor="dashSickCheck" className="text-xs font-bold text-purple-200 cursor-pointer">
                  Лікарняний день
                </label>
              </div>

              {daySickLeave && (
                <select
                  value={daySickLeavePercent}
                  onChange={e => setDaySickLeavePercent(parseInt(e.target.value) || 80)}
                  className="bg-zinc-900 border border-purple-500/40 text-xs text-white rounded-xl px-2.5 py-1 font-bold"
                >
                  <option value={100}>100% оплати</option>
                  <option value={80}>80% оплати</option>
                  <option value={60}>60% оплати</option>
                  <option value={50}>50% оплати</option>
                </select>
              )}
            </div>

            {/* SECTION: EXPEDITION / VEHICLE TRIP (ROZRAKHUNOK ZA METODYKOYU) */}
            <div className="p-4 bg-blue-950/30 border border-blue-500/30 rounded-2xl space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-blue-300">
                  <Car className="w-4 h-4 text-blue-400" />
                  <span>Експедиція / Поїздка на авто (C_total)</span>
                </div>
                {liveTripCalc && liveTripCalc.cTotal > 0 && (
                  <span className="text-xs font-black text-blue-300 bg-blue-500/20 px-2 py-0.5 rounded-lg">
                    +{Math.round(liveTripCalc.cTotal).toLocaleString('uk-UA')} ₴
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">
                    Пробіг поїздки (км, S_total):
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={dayTripKm}
                    onChange={e => setDayTripKm(e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white font-bold focus:border-blue-500"
                    placeholder="0.0"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">
                    Час у дорозі (хвилини, T):
                  </label>
                  <input
                    type="number"
                    step="1"
                    value={dayTripMinutes}
                    onChange={e => setDayTripMinutes(e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white font-bold focus:border-blue-500"
                    placeholder="0"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">
                  Маршрут / примітки експедиції:
                </label>
                <input
                  type="text"
                  value={dayTripNote}
                  onChange={e => setDayTripNote(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white focus:border-blue-500"
                  placeholder="наприклад: Маршрут на склад №2"
                />
              </div>

              {liveTripCalc && liveTripCalc.cTotal > 0 && (
                <div className="p-2.5 bg-zinc-950/70 rounded-xl border border-blue-500/20 text-[11px] space-y-1 text-zinc-300">
                  <div className="flex justify-between">
                    <span>Надбавка за час (C_time):</span>
                    <span className="font-bold text-blue-300">{Math.round(liveTripCalc.cTime * 100) / 100} ₴</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Пальне + прогрів (C_fuel):</span>
                    <span className="font-bold text-blue-300">{Math.round(liveTripCalc.cFuel * 100) / 100} ₴</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Знос + пуск (C_wear):</span>
                    <span className="font-bold text-blue-300">{Math.round(liveTripCalc.cWear * 100) / 100} ₴</span>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-800">
              <button
                type="button"
                onClick={() => setIsDayModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 text-xs font-bold"
              >
                Скасувати
              </button>
              <button
                type="button"
                onClick={handleSaveDayEntry}
                className="px-5 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold shadow-md shadow-orange-500/20"
              >
                Зберегти зміну
              </button>
            </div>
          </div>
        </div>
      )}

      {/* QUICK ADD WISHLIST MODAL */}
      {isAddWishlistOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-zinc-950 border border-zinc-800 w-full max-w-md rounded-3xl p-5 sm:p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-orange-400" />
                Нова запланована покупка
              </h3>
              <button
                type="button"
                onClick={() => setIsAddWishlistOpen(false)}
                className="p-1.5 rounded-xl bg-zinc-900 text-zinc-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                Назва покупки:
              </label>
              <input
                type="text"
                value={newWishlistTitle}
                onChange={e => setNewWishlistTitle(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white font-bold focus:border-orange-500"
                placeholder="наприклад: Новий телефон"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                Вартість (грн):
              </label>
              <input
                type="number"
                step="1"
                value={newWishlistAmount}
                onChange={e => setNewWishlistAmount(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white font-bold focus:border-orange-500"
                placeholder="15000"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Пріоритет:
                </label>
                <select
                  value={newWishlistPriority}
                  onChange={e => setNewWishlistPriority(e.target.value as any)}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white font-bold focus:border-orange-500"
                >
                  <option value="high">Високий</option>
                  <option value="medium">Середній</option>
                  <option value="low">Низький</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Категорія:
                </label>
                <select
                  value={newWishlistCategory}
                  onChange={e => setNewWishlistCategory(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white font-bold focus:border-orange-500"
                >
                  {categories.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-800">
              <button
                type="button"
                onClick={() => setIsAddWishlistOpen(false)}
                className="px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 text-xs font-bold"
              >
                Скасувати
              </button>
              <button
                type="button"
                onClick={handleCreatePlannedPurchase}
                className="px-5 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold shadow-md shadow-orange-500/20"
              >
                Створити
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
