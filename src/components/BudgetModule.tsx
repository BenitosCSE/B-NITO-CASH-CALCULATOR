import React, { useState } from 'react';
import {
  Calculator,
  Clock,
  Briefcase,
  Calendar as CalendarIcon,
  AlertTriangle,
  CheckCircle2,
  Layers,
  Save,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Plus,
  Info,
  Check,
  RotateCcw,
  Car,
  FileText,
  Download,
  Percent,
  Sliders
} from 'lucide-react';
import { Category, DailyWorkLogEntry, Transaction, UserSettings } from '../types';
import { calculateDetailedMonthEarnings, calculateWorkRates, formatWorkTime } from '../lib/calculations';

interface BudgetModuleProps {
  settings: UserSettings;
  onSaveSettings: (settings: UserSettings) => void;
  categories: Category[];
  transactions: Transaction[];
  onOpenAddModal: () => void;
}

export const BudgetModule: React.FC<BudgetModuleProps> = ({
  settings,
  onSaveSettings,
  categories,
  transactions,
}) => {
  const [salary, setSalary] = useState<number>(settings.monthlySalary || 45000);
  const [days, setDays] = useState<number>(settings.workingDaysInMonth || 21);
  const [hours, setHours] = useState<number>(settings.workingHoursPerDay || 8);
  const [customHourlyRate, setCustomHourlyRate] = useState<string>(settings.customHourlyRate ? String(settings.customHourlyRate) : '');
  const [overtimeMult, setOvertimeMult] = useState<number>(settings.overtimeMultiplier || 1.5);
  const [weekendMult, setWeekendMult] = useState<number>(settings.weekendMultiplier || 2.0);
  const [sickLeaveDefaultPercent, setSickLeaveDefaultPercent] = useState<number>(settings.sickLeaveDefaultPercent || 80);
  const [tripAllowance, setTripAllowance] = useState<number>(settings.tripDailyAllowance || 0);
  const [amortizationKmRate, setAmortizationKmRate] = useState<number>(settings.amortizationRatePerKm || 5.0);

  // Month navigation for work calendar
  const today = new Date();
  const [viewYear, setViewYear] = useState<number>(today.getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(today.getMonth()); // 0-indexed

  // Modals & UI state
  const [isRatesModalOpen, setIsRatesModalOpen] = useState<boolean>(false);
  const [isCalendarModalOpen, setIsCalendarModalOpen] = useState<boolean>(false);
  const [showEssentialBreakdown, setShowEssentialBreakdown] = useState<boolean>(false);

  // Multi-day selection state for work logs
  const [selectedDayNumbers, setSelectedDayNumbers] = useState<number[]>([]);
  const [isMultiSelectMode, setIsMultiSelectMode] = useState<boolean>(false);

  const [dayRegularHours, setDayRegularHours] = useState<string>('8');
  const [dayOvertimeHours, setDayOvertimeHours] = useState<string>('0');
  const [dayWeekendHours, setDayWeekendHours] = useState<string>('0');
  const [dayAbsenceHours, setDayAbsenceHours] = useState<string>('0');
  const [daySickLeave, setDaySickLeave] = useState<boolean>(false);
  const [daySickLeavePercent, setDaySickLeavePercent] = useState<number>(80);
  const [dayTripKm, setDayTripKm] = useState<string>('0');
  const [dayTripHours, setDayTripHours] = useState<string>('0');
  const [dayTripDays, setDayTripDays] = useState<string>('0');
  const [dayTripNote, setDayTripNote] = useState<string>('');

  const detailedLogs: Record<string, DailyWorkLogEntry> = settings.dailyWorkLogsDetailed || {};

  const currentRates = calculateWorkRates({
    ...settings,
    monthlySalary: salary,
    workingDaysInMonth: days,
    workingHoursPerDay: hours,
    customHourlyRate: parseFloat(customHourlyRate) || undefined
  });

  const currentMonthStr = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}`;
  const totalDaysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDayWeekday = (new Date(viewYear, viewMonth, 1).getDay() + 6) % 7; // Monday=0

  const detailedEarnings = calculateDetailedMonthEarnings(
    {
      ...settings,
      monthlySalary: salary,
      workingDaysInMonth: days,
      workingHoursPerDay: hours,
      customHourlyRate: parseFloat(customHourlyRate) || undefined,
      overtimeMultiplier: overtimeMult,
      weekendMultiplier: weekendMult,
      sickLeaveDefaultPercent,
      tripDailyAllowance: tripAllowance,
      amortizationRatePerKm: amortizationKmRate
    },
    currentMonthStr
  );

  // Current month expense transactions
  const monthExpenseTx = transactions.filter(
    t => t.type === 'expense' && t.date.startsWith(currentMonthStr)
  );
  const totalSpentThisMonth = monthExpenseTx.reduce((sum, t) => sum + t.amount, 0);

  // Essential fixed limits total
  const essentialCategories = categories.filter(c => c.type === 'expense' && c.isEssential);
  const fixedEssentialLimits = essentialCategories.reduce((sum, c) => sum + (c.monthlyLimit || 0), 0);

  // Disposable Free Budget (Reverse Plan)
  const freeDisposableBudget = Math.max(0, salary - fixedEssentialLimits);
  const freeDailyAllowance = freeDisposableBudget / (days || 1);
  const freeWeeklyAllowance = freeDisposableBudget / 4.2;

  // Expected spend as of today
  const isCurrentMonthView = today.getFullYear() === viewYear && today.getMonth() === viewMonth;
  const currentDayOfMonth = isCurrentMonthView ? today.getDate() : totalDaysInMonth;
  const monthProgressRatio = currentDayOfMonth / totalDaysInMonth;
  const expectedPlannedSpentToday = salary * monthProgressRatio;
  const isOverBudget = totalSpentThisMonth > expectedPlannedSpentToday;

  const monthNamesUa = [
    'Січень', 'Лютий', 'Березень', 'Квітень', 'Травень', 'Червень',
    'Липень', 'Серпень', 'Вересень', 'Жовтень', 'Листопад', 'Грудень'
  ];

  const handleSaveRates = () => {
    onSaveSettings({
      ...settings,
      monthlySalary: salary,
      workingDaysInMonth: days,
      workingHoursPerDay: hours,
      customHourlyRate: parseFloat(customHourlyRate) || undefined,
      overtimeMultiplier: overtimeMult,
      weekendMultiplier: weekendMult,
      sickLeaveDefaultPercent,
      tripDailyAllowance: tripAllowance,
      amortizationRatePerKm: amortizationKmRate
    });
    setIsRatesModalOpen(false);
  };

  const handleToggleDaySelection = (dayNum: number, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    
    setSelectedDayNumbers(prev => {
      if (prev.includes(dayNum)) {
        return prev.filter(d => d !== dayNum);
      } else {
        return [...prev, dayNum];
      }
    });
  };

  const handleOpenLogModalForDays = (dayNums: number[]) => {
    if (dayNums.length === 0) return;
    
    // Pre-fill fields from the first selected day if it exists, otherwise default
    const firstDay = dayNums[0];
    const dateKey = `${currentMonthStr}-${String(firstDay).padStart(2, '0')}`;
    const entry = detailedLogs[dateKey];

    if (entry) {
      setDayRegularHours(String(entry.regularHours ?? 0));
      setDayOvertimeHours(String(entry.overtimeHours ?? 0));
      setDayWeekendHours(String(entry.weekendHours ?? 0));
      setDayAbsenceHours(String(entry.absenceHours ?? 0));
      setDaySickLeave(!!entry.sickLeave);
      setDaySickLeavePercent(entry.sickLeavePercent || sickLeaveDefaultPercent);
      setDayTripKm(String(entry.tripKm ?? 0));
      setDayTripHours(String(entry.tripHours ?? 0));
      setDayTripDays(String(entry.tripDays ?? 0));
      setDayTripNote(entry.tripNote || '');
    } else {
      setDayRegularHours(String(hours || 8));
      setDayOvertimeHours('0');
      setDayWeekendHours('0');
      setDayAbsenceHours('0');
      setDaySickLeave(false);
      setDaySickLeavePercent(sickLeaveDefaultPercent);
      setDayTripKm('0');
      setDayTripHours('0');
      setDayTripDays('0');
      setDayTripNote('');
    }
  };

  const handleSaveDayLog = () => {
    if (selectedDayNumbers.length === 0) return;

    const updatedDetailed = { ...detailedLogs };
    const updatedSimple = { ...(settings.dailyWorkLogs || {}) };

    const parsedRegular = parseFloat(dayRegularHours) || 0;
    const parsedOvertime = parseFloat(dayOvertimeHours) || 0;
    const parsedWeekend = parseFloat(dayWeekendHours) || 0;
    const parsedAbsence = parseFloat(dayAbsenceHours) || 0;
    const parsedTripKm = parseFloat(dayTripKm) || 0;
    const parsedTripHours = parseFloat(dayTripHours) || 0;
    const parsedTripDays = parseFloat(dayTripDays) || 0;

    selectedDayNumbers.forEach(dayNum => {
      const dateKey = `${currentMonthStr}-${String(dayNum).padStart(2, '0')}`;
      const entry: DailyWorkLogEntry = {
        date: dateKey,
        regularHours: parsedRegular,
        overtimeHours: parsedOvertime,
        weekendHours: parsedWeekend,
        absenceHours: parsedAbsence,
        sickLeave: daySickLeave,
        sickLeavePercent: daySickLeavePercent,
        tripKm: parsedTripKm,
        tripHours: parsedTripHours,
        tripDays: parsedTripDays,
        tripNote: dayTripNote
      };

      updatedDetailed[dateKey] = entry;
      updatedSimple[dateKey] = parsedRegular;
    });

    onSaveSettings({
      ...settings,
      dailyWorkLogsDetailed: updatedDetailed,
      dailyWorkLogs: updatedSimple
    });

    setSelectedDayNumbers([]);
  };

  const handleClearMonthLogs = () => {
    const updatedDetailed = { ...detailedLogs };
    const updatedSimple = { ...(settings.dailyWorkLogs || {}) };

    for (let d = 1; d <= totalDaysInMonth; d++) {
      const dateKey = `${currentMonthStr}-${String(d).padStart(2, '0')}`;
      delete updatedDetailed[dateKey];
      delete updatedSimple[dateKey];
    }

    onSaveSettings({
      ...settings,
      dailyWorkLogsDetailed: updatedDetailed,
      dailyWorkLogs: updatedSimple
    });
  };

  const handleExportAccountingReport = () => {
    const lines: string[] = [];
    lines.push(`ЗВІТ АМОРТИЗАЦІЇ ТА ОБЛІКУ РОБОЧОГО ЧАСУ`);
    lines.push(`Період: ${monthNamesUa[viewMonth]} ${viewYear}`);
    lines.push(`Дата формування: ${new Date().toLocaleDateString('uk-UA')}`);
    lines.push(`----------------------------------------`);
    lines.push(`Оклад: ${salary} UAH`);
    lines.push(`Годинна ставка: ${currentRates.hourlyRate.toFixed(2)} UAH/год`);
    lines.push(`Тариф амортизації: ${amortizationKmRate} UAH/км`);
    lines.push(`Коефіцієнт понаднормових: x${overtimeMult}`);
    lines.push(`----------------------------------------`);
    lines.push(`ПІДСУМКИ МІСЯЦЯ:`);
    lines.push(`• Відпрацьовано основних годин: ${detailedEarnings.regularHoursTotal} год (${Math.round(detailedEarnings.regularEarnings)} UAH)`);
    lines.push(`• Понаднормові години: ${detailedEarnings.overtimeHoursTotal} год (+${Math.round(detailedEarnings.overtimeEarnings)} UAH)`);
    lines.push(`• Лікарняні дні: ${detailedEarnings.sickLeaveDaysTotal} дн (+${Math.round(detailedEarnings.sickLeaveEarnings)} UAH)`);
    lines.push(`• Відпрошування/відсутність: ${detailedEarnings.absenceHoursTotal} год (-${Math.round(detailedEarnings.absenceDeduction)} UAH)`);
    lines.push(`• Загальний кілометраж поїздок: ${detailedEarnings.totalTripKm} км`);
    lines.push(`• Загальний виплачений дохід амортизації: ${Math.round(detailedEarnings.totalAmortizationEarnings)} UAH`);
    lines.push(`• РАЗОМ РОЗРАХОВАНИЙ ДОХІД: ${Math.round(detailedEarnings.totalCalculatedEarnings)} UAH`);
    lines.push(`----------------------------------------`);
    lines.push(`ДЕТАЛІЗАЦІЯ СЛУЖБОВИХ ПОЇЗДОК ДЛЯ БУХГАЛТЕРІЇ:`);

    if (detailedEarnings.tripEntries.length === 0) {
      lines.push(`Службових поїздок у цьому місяці не зафіксовано.`);
    } else {
      detailedEarnings.tripEntries.forEach(entry => {
        lines.push(`Дата: ${entry.date} | Пробіг: ${entry.tripKm || 0} км | Час: ${entry.tripHours || 0} год | Примітка: ${entry.tripNote || '—'}`);
      });
    }

    const content = lines.join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Accounting_Report_${currentMonthStr}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 pb-20 animate-fade-in">
      {/* Title Header & Main Action Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <Calculator className="w-6 h-6 text-orange-500" />
            Тарифна Ставка, Амортизація & Табель
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Облік годин, амортизації авто та фінансовий розрахунок місяця
          </p>
        </div>

        {/* Buttons Bar */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setIsRatesModalOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-200 font-bold text-xs flex items-center gap-2 border border-zinc-800 shadow-sm transition-all"
          >
            <Sliders className="w-4 h-4 text-orange-400" />
            <span>Тарифи та коефіцієнти</span>
          </button>

          <button
            onClick={() => setIsCalendarModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-xs flex items-center gap-2 shadow-lg shadow-orange-500/25 transition-all active:scale-95"
          >
            <CalendarIcon className="w-4 h-4" />
            <span>Відкрити Календар Табелю</span>
          </button>

          <button
            onClick={handleExportAccountingReport}
            className="p-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-orange-400 border border-zinc-800 transition-all"
            title="Звіт для бухгалтерії"
          >
            <Download className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Overview Dashboard Card */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Current Active Rates Summary */}
        <div className="glass-card rounded-3xl p-5 border border-zinc-800 space-y-3 bg-zinc-950/60">
          <div className="flex items-center justify-between border-b border-zinc-800/80 pb-2.5">
            <h3 className="text-xs font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-2">
              <Sliders className="w-4 h-4 text-orange-500" />
              Діючі тарифні ставки
            </h3>
            <button
              onClick={() => setIsRatesModalOpen(true)}
              className="text-[11px] text-orange-400 font-semibold hover:underline"
            >
              Змінити
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-2.5 bg-zinc-900/60 rounded-2xl border border-zinc-800">
              <span className="text-[10px] text-zinc-500 block font-medium">Оклад / Годинна</span>
              <div className="text-sm font-extrabold text-white mt-0.5">
                {salary.toLocaleString('uk-UA')} ₴
              </div>
              <div className="text-[10px] text-zinc-400 font-semibold mt-0.5">
                ~{Math.round(currentRates.hourlyRate)} ₴/год
              </div>
            </div>

            <div className="p-2.5 bg-zinc-900/60 rounded-2xl border border-zinc-800">
              <span className="text-[10px] text-zinc-500 block font-medium">Коефіцієнти</span>
              <div className="text-xs font-bold text-orange-400 mt-1">
                Надгодини: x{overtimeMult}
              </div>
              <div className="text-xs font-bold text-amber-400 mt-0.5">
                Вихідні: x{weekendMult}
              </div>
            </div>

            <div className="p-2.5 bg-zinc-900/60 rounded-2xl border border-zinc-800">
              <span className="text-[10px] text-zinc-500 block font-medium">Амортизація авто</span>
              <div className="text-sm font-extrabold text-blue-400 mt-0.5">
                {amortizationKmRate} ₴/км
              </div>
            </div>

            <div className="p-2.5 bg-zinc-900/60 rounded-2xl border border-zinc-800">
              <span className="text-[10px] text-zinc-500 block font-medium">Добові / Лікарняний</span>
              <div className="text-xs font-bold text-blue-300 mt-0.5">
                Добові: {tripAllowance} ₴/дн
              </div>
              <div className="text-[10px] text-purple-400 font-semibold mt-0.5">
                Базовий лік.: {sickLeaveDefaultPercent}%
              </div>
            </div>
          </div>
        </div>

        {/* Monthly Earnings Summary Card */}
        <div className="glass-card rounded-3xl p-5 border border-emerald-500/20 bg-emerald-500/5 space-y-3">
          <div className="flex items-center justify-between border-b border-zinc-800/80 pb-2.5">
            <h3 className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-2">
              <CalendarIcon className="w-4 h-4 text-emerald-400" />
              Підсумок табелю: {monthNamesUa[viewMonth]} {viewYear}
            </h3>
            <button
              onClick={() => setIsCalendarModalOpen(true)}
              className="text-[11px] text-emerald-400 font-semibold hover:underline"
            >
              Відкрити табель
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="p-2 bg-zinc-900/80 rounded-xl border border-zinc-800">
              <span className="text-[10px] text-zinc-400 block">Основні & Понаднорм</span>
              <span className="text-xs font-bold text-white">
                {detailedEarnings.regularHoursTotal}г ({detailedEarnings.overtimeHoursTotal}г над)
              </span>
              <div className="text-[10px] text-emerald-400 font-semibold mt-0.5">
                +{Math.round(detailedEarnings.regularEarnings + detailedEarnings.overtimeEarnings).toLocaleString('uk-UA')} ₴
              </div>
            </div>

            <div className="p-2 bg-zinc-900/80 rounded-xl border border-zinc-800">
              <span className="text-[10px] text-zinc-400 block">Вихідні & Лікарняні</span>
              <span className="text-xs font-bold text-amber-400">
                {detailedEarnings.weekendHoursTotal}г вих / {detailedEarnings.sickLeaveDaysTotal}дн лік
              </span>
              <div className="text-[10px] text-amber-300 font-semibold mt-0.5">
                +{Math.round(detailedEarnings.weekendEarnings + detailedEarnings.sickLeaveEarnings).toLocaleString('uk-UA')} ₴
              </div>
            </div>

            <div className="p-2 bg-zinc-900/80 rounded-xl border border-zinc-800">
              <span className="text-[10px] text-zinc-400 block">Відрядження & Амортизація</span>
              <span className="text-xs font-bold text-blue-400">
                {detailedEarnings.totalTripKm} км / {detailedEarnings.totalTripHours}г
              </span>
              <div className="text-[10px] text-blue-300 font-semibold mt-0.5">
                +{Math.round(detailedEarnings.totalAmortizationEarnings).toLocaleString('uk-UA')} ₴
              </div>
            </div>

            <div className="p-2 bg-emerald-500/10 rounded-xl border border-emerald-500/30 flex flex-col justify-center">
              <span className="text-[10px] text-emerald-300 font-bold block">Разом до виплати</span>
              <span className="text-base font-extrabold text-emerald-400">
                {Math.round(detailedEarnings.totalCalculatedEarnings).toLocaleString('uk-UA')} ₴
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Reverse Disposable Budget Calculation */}
      <div className="glass-card rounded-3xl p-5 border border-zinc-800 space-y-4">
        <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-orange-500" />
              Розрахунок вільного залишку "Від зворотного"
            </h3>
            <span className="text-xs text-zinc-400">
              Фінансове планування бюджету на місяць
            </span>
          </div>

          <div className="text-right">
            <span className="text-[10px] text-zinc-400 block font-medium">Вільний місячний залишок</span>
            <span className="text-base font-extrabold text-emerald-400">
              {Math.round(freeDisposableBudget).toLocaleString('uk-UA')} ₴
            </span>
          </div>
        </div>

        {/* Breakdown Card */}
        <div className="p-4 bg-zinc-950/80 rounded-2xl border border-zinc-800 space-y-3 text-xs">
          <div className="flex items-center justify-between text-zinc-300">
            <div className="flex items-center gap-1.5">
              <span className="font-semibold">1. Базовий місячний оклад:</span>
              <button
                onClick={() => setIsRatesModalOpen(true)}
                className="text-[10px] text-orange-400 hover:underline font-normal"
                title="Змінити оклад"
              >
                (з налаштувань)
              </button>
            </div>
            <strong className="text-white font-extrabold">+{salary.toLocaleString('uk-UA')} ₴</strong>
          </div>

          <div className="flex items-center justify-between text-zinc-300">
            <div className="flex items-center gap-1.5">
              <span className="font-semibold">2. Сума обов'язкових лімітів категорій:</span>
              <button
                onClick={() => setShowEssentialBreakdown(!showEssentialBreakdown)}
                className="text-[10px] text-orange-400 hover:underline font-semibold flex items-center gap-0.5"
              >
                <span>{showEssentialBreakdown ? 'Сховати деталі' : 'З чого складається?'}</span>
                {showEssentialBreakdown ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              </button>
            </div>
            <strong className="text-red-400 font-extrabold">-{fixedEssentialLimits.toLocaleString('uk-UA')} ₴</strong>
          </div>

          {/* Expanded Essential Categories List */}
          {showEssentialBreakdown && (
            <div className="p-3 bg-zinc-900/90 rounded-xl border border-zinc-800 space-y-2 my-2 animate-fade-in text-[11px]">
              <div className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider border-b border-zinc-800 pb-1 flex justify-between">
                <span>Обов'язкова категорія (isEssential)</span>
                <span>Щомісячний ліміт</span>
              </div>
              {essentialCategories.length > 0 ? (
                essentialCategories.map(cat => (
                  <div key={cat.id} className="flex justify-between items-center text-zinc-300">
                    <span className="flex items-center gap-1.5">
                      <span>{cat.icon}</span>
                      <span className="font-medium">{cat.name}</span>
                    </span>
                    <span className="font-bold text-zinc-100">
                      {(cat.monthlyLimit || 0).toLocaleString('uk-UA')} ₴
                    </span>
                  </div>
                ))
              ) : (
                <div className="text-zinc-500 italic text-[10px]">
                  Немає вибраних обов'язкових категорій з лімітом.
                </div>
              )}
              <div className="pt-2 border-t border-zinc-800 flex justify-between text-zinc-400 font-bold text-[10px]">
                <span>ВСЬОГО ОБОВ'ЯЗКОВИХ ЛІМІТІВ:</span>
                <span className="text-red-400">{fixedEssentialLimits.toLocaleString('uk-UA')} ₴</span>
              </div>
            </div>
          )}

          <div className="flex justify-between text-emerald-400 font-extrabold pt-2.5 border-t border-zinc-800 text-sm">
            <span>3. Вільний залишок коштів на дозвілля:</span>
            <span>={Math.round(freeDisposableBudget).toLocaleString('uk-UA')} ₴</span>
          </div>
        </div>

        {/* Explanatory Info Footer */}
        <div className="p-3 rounded-2xl bg-orange-500/10 border border-orange-500/20 text-[11px] text-zinc-300 flex items-start gap-2">
          <Info className="w-4 h-4 text-orange-400 shrink-0 mt-0.5" />
          <div>
            <strong className="text-white block mb-0.5">Як розраховується цей залишок?</strong>
            З вашого <strong>Окладу ({salary.toLocaleString('uk-UA')} ₴)</strong> віднімаються встановлені <strong>ліміти обов'язкових витрат ({fixedEssentialLimits.toLocaleString('uk-UA')} ₴)</strong> (наприклад, Їжа, Житло, Ліки, Транспорт). Значення лімітів та статус обов'язковості можна регулювати у розділі <strong>«Категорії»</strong>.
          </div>
        </div>
      </div>

      {/* MODAL 1: Rates & Coefficients Settings */}
      {isRatesModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-zinc-950 border border-orange-500/30 rounded-3xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Sliders className="w-5 h-5 text-orange-500" />
                Налаштування тарифних ставок та коефіцієнтів
              </h3>
              <button
                onClick={() => setIsRatesModalOpen(false)}
                className="p-1 text-zinc-400 hover:text-white rounded-lg"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Місячна ставка / Оклад (грн):
                </label>
                <input
                  type="number"
                  value={salary}
                  onChange={e => setSalary(parseFloat(e.target.value) || 0)}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white font-bold focus:border-orange-500"
                  placeholder="45000"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Робочих днів у місяці / Годин в зміні:
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    value={days}
                    onChange={e => setDays(parseInt(e.target.value) || 1)}
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-2 py-2 text-xs text-white font-bold text-center"
                    placeholder="21 дн"
                  />
                  <input
                    type="number"
                    value={hours}
                    onChange={e => setHours(parseInt(e.target.value) || 1)}
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-2 py-2 text-xs text-white font-bold text-center"
                    placeholder="8 год"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Ручна годинна ставка (опціонально):
                </label>
                <input
                  type="number"
                  value={customHourlyRate}
                  onChange={e => setCustomHourlyRate(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white font-bold focus:border-orange-500"
                  placeholder={`Авто (${Math.round(currentRates.hourlyRate)} ₴)`}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Коефіцієнт понаднормових:
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={overtimeMult}
                  onChange={e => setOvertimeMult(parseFloat(e.target.value) || 1.5)}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white font-bold focus:border-orange-500"
                  placeholder="1.5"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Коефіцієнт вихідних / святкових:
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={weekendMult}
                  onChange={e => setWeekendMult(parseFloat(e.target.value) || 2.0)}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white font-bold focus:border-orange-500"
                  placeholder="2.0"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-purple-400 mb-1">
                  Базовий % лікарняного:
                </label>
                <select
                  value={sickLeaveDefaultPercent}
                  onChange={e => setSickLeaveDefaultPercent(parseInt(e.target.value) || 80)}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white font-bold focus:border-purple-500"
                >
                  <option value={100}>100% (стаж 8+ років)</option>
                  <option value={80}>80% (стаж 5-8 років)</option>
                  <option value={60}>60% (стаж 3-5 років)</option>
                  <option value={50}>50% (стаж до 3 років)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-blue-400 mb-1">
                  Добові за відрядження (грн / день):
                </label>
                <input
                  type="number"
                  step="50"
                  value={tripAllowance}
                  onChange={e => setTripAllowance(parseFloat(e.target.value) || 0)}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white font-bold focus:border-blue-500"
                  placeholder="0"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Амортизація авто (грн / км):
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={amortizationKmRate}
                  onChange={e => setAmortizationKmRate(parseFloat(e.target.value) || 5.0)}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white font-bold focus:border-orange-500"
                  placeholder="5.0"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-zinc-800">
              <button
                onClick={() => setIsRatesModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-zinc-800 text-zinc-300 hover:text-white text-xs font-semibold"
              >
                Скасувати
              </button>
              <button
                onClick={handleSaveRates}
                className="px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs flex items-center gap-2 shadow-md shadow-orange-500/20"
              >
                <Save className="w-4 h-4" />
                Зберегти налаштування
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: Interactive Work Calendar & Shift Closing */}
      {isCalendarModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 animate-fade-in"
          onClick={() => setSelectedDayNumbers([])} // Clicking backdrop deselects days
        >
          <div
            className="bg-zinc-950 border border-orange-500/40 rounded-3xl p-4 sm:p-6 max-w-4xl w-full max-h-[92vh] overflow-y-auto space-y-4 shadow-2xl relative"
            onClick={e => e.stopPropagation()} // Prevent closing backdrop selection inside modal container
          >
            {/* Modal Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <CalendarIcon className="w-5 h-5 text-orange-500" />
                  Табель робочих змін: {monthNamesUa[viewMonth]} {viewYear}
                </h3>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Обирайте один або кілька днів для швидкого закриття зміни
                </p>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1.5 bg-zinc-900 p-1 rounded-xl border border-zinc-800">
                  <button
                    onClick={() => {
                      if (viewMonth === 0) {
                        setViewMonth(11);
                        setViewYear(viewYear - 1);
                      } else {
                        setViewMonth(viewMonth - 1);
                      }
                      setSelectedDayNumbers([]);
                    }}
                    className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-300"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-xs font-extrabold text-white min-w-[100px] text-center">
                    {monthNamesUa[viewMonth]} {viewYear}
                  </span>
                  <button
                    onClick={() => {
                      if (viewMonth === 11) {
                        setViewMonth(0);
                        setViewYear(viewYear + 1);
                      } else {
                        setViewMonth(viewMonth + 1);
                      }
                      setSelectedDayNumbers([]);
                    }}
                    className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-300"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                <button
                  onClick={() => {
                    setIsCalendarModalOpen(false);
                    setSelectedDayNumbers([]);
                  }}
                  className="p-2 text-zinc-400 hover:text-white rounded-xl bg-zinc-900 border border-zinc-800"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Selection Status & Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 bg-zinc-900/80 p-3 rounded-2xl border border-zinc-800 text-xs">
              <div className="flex items-center gap-2">
                <span className="text-zinc-400 font-medium">
                  {selectedDayNumbers.length > 0 ? (
                    <span className="text-orange-400 font-bold">
                      Обрано днів: {selectedDayNumbers.length} ({selectedDayNumbers.sort((a,b)=>a-b).join(', ')})
                    </span>
                  ) : (
                    <span>Клікніть по дню або кількох днях у календарі</span>
                  )}
                </span>
              </div>

              <div className="flex items-center gap-2">
                {selectedDayNumbers.length > 0 && (
                  <>
                    <button
                      onClick={() => setSelectedDayNumbers([])}
                      className="px-2.5 py-1.5 rounded-xl bg-zinc-800 text-zinc-300 hover:text-white text-xs font-semibold"
                    >
                      Скинути вибір
                    </button>

                    <button
                      onClick={() => handleOpenLogModalForDays(selectedDayNumbers)}
                      className="px-3.5 py-1.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-xs shadow-md shadow-orange-500/20 active:scale-95 transition-all"
                    >
                      Заповнити зміну ({selectedDayNumbers.length} дн)
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Days of Week Header */}
            <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-zinc-500 uppercase">
              <span>Пн</span>
              <span>Вт</span>
              <span>Ср</span>
              <span>Чт</span>
              <span>Пт</span>
              <span className="text-orange-400/70">Сб</span>
              <span className="text-orange-400/70">Нд</span>
            </div>

            {/* Calendar Grid */}
            <div className="grid grid-cols-7 gap-1.5">
              {Array.from({ length: firstDayWeekday }).map((_, idx) => (
                <div key={`empty_${idx}`} className="h-16 sm:h-20 rounded-xl bg-zinc-950/20 border border-transparent" />
              ))}

              {Array.from({ length: totalDaysInMonth }).map((_, idx) => {
                const dayNum = idx + 1;
                const dateKey = `${currentMonthStr}-${String(dayNum).padStart(2, '0')}`;
                const entry = detailedLogs[dateKey];
                const isToday = isCurrentMonthView && today.getDate() === dayNum;
                const dateObj = new Date(viewYear, viewMonth, dayNum);
                const isWeekend = dateObj.getDay() === 0 || dateObj.getDay() === 6;
                const isSelected = selectedDayNumbers.includes(dayNum);

                const hasTrip = entry && (entry.tripKm || 0) > 0;
                const hasOvertime = entry && (entry.overtimeHours || 0) > 0;

                return (
                  <button
                    key={dayNum}
                    onClick={(e) => handleToggleDaySelection(dayNum, e)}
                    className={`h-16 sm:h-20 rounded-2xl border p-1.5 flex flex-col justify-between items-center transition-all relative group ${
                      isSelected
                        ? 'ring-2 ring-orange-500 bg-orange-500/25 border-orange-500 text-white scale-[1.02] shadow-md shadow-orange-500/20 z-10'
                        : isToday
                        ? 'ring-2 ring-zinc-400 ring-offset-2 ring-offset-zinc-950'
                        : ''
                    } ${
                      !isSelected && entry && (entry.regularHours > 0 || entry.sickLeave)
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25'
                        : !isSelected && isWeekend
                        ? 'bg-zinc-900/40 border-zinc-800/50 text-zinc-500 hover:bg-zinc-800/60'
                        : !isSelected
                        ? 'bg-zinc-950/80 border-zinc-800 text-zinc-300 hover:bg-zinc-800'
                        : ''
                    }`}
                  >
                    <div className="flex justify-between w-full px-1 text-xs">
                      <span className={`font-bold ${isSelected ? 'text-orange-300' : isWeekend ? 'text-orange-400/80' : ''}`}>
                        {dayNum}
                      </span>
                      {entry && (entry.regularHours > 0 || entry.sickLeave) && (
                        <Check className={`w-3.5 h-3.5 font-bold ${isSelected ? 'text-orange-300' : 'text-emerald-400'}`} />
                      )}
                    </div>

                    <div className="text-center w-full space-y-0.5">
                      {entry ? (
                        <>
                          {entry.sickLeave ? (
                            <span className="block px-1 rounded bg-purple-500/30 text-purple-200 text-[9px] font-bold">
                              Лікарняний
                            </span>
                          ) : (
                            <span className={`block text-[10px] font-bold ${isSelected ? 'text-white' : 'text-emerald-300'}`}>
                              {entry.regularHours} год
                            </span>
                          )}

                          {hasOvertime && (
                            <span className="block text-[9px] text-orange-400 font-semibold">
                              +{entry.overtimeHours}г над
                            </span>
                          )}

                          {hasTrip && (
                            <span className="block text-[9px] text-blue-400 font-semibold">
                              🚗 {entry.tripKm}км
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="text-[10px] text-zinc-600">0 год</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Log Entry Form Drawer inside Calendar Modal */}
            {selectedDayNumbers.length > 0 && (
              <div className="p-4 rounded-3xl bg-zinc-900 border border-orange-500/50 space-y-4 animate-fade-in shadow-2xl">
                <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
                  <span className="text-sm font-bold text-white flex items-center gap-2">
                    <Clock className="w-4 h-4 text-orange-400" />
                    Заповнення зміни для {selectedDayNumbers.length} обраних днів ({selectedDayNumbers.sort((a,b)=>a-b).join(', ')} {monthNamesUa[viewMonth].toLowerCase()})
                  </span>
                  <button
                    onClick={() => setSelectedDayNumbers([])}
                    className="text-xs text-zinc-400 hover:text-white"
                  >
                    ✕
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1">
                      Основні відпрацьовані години:
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={dayRegularHours}
                      onChange={e => setDayRegularHours(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white font-bold"
                      placeholder="8.0"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-orange-400 mb-1">
                      Понаднормові години (надгодини, х{overtimeMult}):
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={dayOvertimeHours}
                      onChange={e => setDayOvertimeHours(e.target.value)}
                      className="w-full bg-zinc-950 border border-orange-500/30 rounded-xl px-3 py-2 text-sm text-white font-bold"
                      placeholder="0.0"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-amber-400 mb-1">
                      Вихідні / святкові години (х{weekendMult}):
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={dayWeekendHours}
                      onChange={e => setDayWeekendHours(e.target.value)}
                      className="w-full bg-zinc-950 border border-amber-500/30 rounded-xl px-3 py-2 text-sm text-white font-bold"
                      placeholder="0.0"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1">
                      Відпрошування / відсутність (години):
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={dayAbsenceHours}
                      onChange={e => setDayAbsenceHours(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white font-bold"
                      placeholder="0.0"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-purple-400 mb-1">
                      Лікарняний день:
                    </label>
                    <div className="flex items-center gap-2 pt-1">
                      <input
                        type="checkbox"
                        checked={daySickLeave}
                        onChange={e => setDaySickLeave(e.target.checked)}
                        className="w-4 h-4 accent-purple-500 rounded"
                      />
                      <span className="text-xs text-zinc-300">Так, лікарняний</span>
                      {daySickLeave && (
                        <select
                          value={daySickLeavePercent}
                          onChange={e => setDaySickLeavePercent(parseInt(e.target.value) || 80)}
                          className="bg-zinc-950 border border-zinc-800 text-xs text-white rounded-lg px-2 py-1"
                        >
                          <option value={100}>100% оплати</option>
                          <option value={80}>80% оплати</option>
                          <option value={60}>60% оплати</option>
                          <option value={50}>50% оплати</option>
                        </select>
                      )}
                    </div>
                  </div>
                </div>

                {/* Amortization & Trip section */}
                <div className="pt-3 border-t border-zinc-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-bold text-blue-400">
                      <Car className="w-4 h-4" />
                      <span>Службова поїздка / Відрядження / Амортизація авто</span>
                    </div>
                    {tripAllowance > 0 && (
                      <span className="text-[10px] text-blue-300 bg-blue-500/20 px-2 py-0.5 rounded">
                        Добові: {tripAllowance} ₴/день
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-zinc-400 mb-1">
                        Кілометраж (км):
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        value={dayTripKm}
                        onChange={e => setDayTripKm(e.target.value)}
                        className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white font-bold"
                        placeholder="0.0"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-zinc-400 mb-1">
                        Час у дорозі (год):
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        value={dayTripHours}
                        onChange={e => setDayTripHours(e.target.value)}
                        className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white font-bold"
                        placeholder="0.0"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-zinc-400 mb-1">
                        Дні відрядження:
                      </label>
                      <input
                        type="number"
                        step="1"
                        value={dayTripDays}
                        onChange={e => setDayTripDays(e.target.value)}
                        className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white font-bold"
                        placeholder="0"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-zinc-400 mb-1">
                      Мета / Примітка поїздки (для бухгалтерії):
                    </label>
                    <input
                      type="text"
                      value={dayTripNote}
                      onChange={e => setDayTripNote(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white"
                      placeholder="Доставка обладнання / Виїзд на філію"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-zinc-800">
                  <button
                    onClick={() => setSelectedDayNumbers([])}
                    className="px-4 py-2 rounded-xl bg-zinc-800 text-zinc-300 hover:text-white text-xs font-semibold"
                  >
                    Скасувати
                  </button>
                  <button
                    onClick={handleSaveDayLog}
                    className="px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs shadow-md shadow-orange-500/20"
                  >
                    Зберегти зміну ({selectedDayNumbers.length} дн)
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
