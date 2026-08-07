import React, { useState } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Clock,
  Plus,
  Trash2,
  Edit2,
  AlertOctagon,
  ArrowUpRight,
  ArrowDownRight,
  Sparkles,
  ChevronRight,
  Zap,
  Info,
  Briefcase,
  Target,
  ChevronDown,
  ChevronUp,
  Calendar
} from 'lucide-react';
import { Category, PlannedPurchase, Transaction, UserSettings } from '../types';
import { calculateDetailedMonthEarnings, calculateRationalityIndex, calculateWorkRates, formatWorkTime } from '../lib/calculations';

interface DashboardProps {
  transactions: Transaction[];
  categories: Category[];
  settings: UserSettings;
  plannedPurchases?: PlannedPurchase[];
  onOpenAddModal: () => void;
  onEditTransaction: (tx: Transaction) => void;
  onDeleteTransaction: (id: string) => void;
  onNavigateToTab: (tab: 'budget' | 'analytics' | 'wishlist' | 'categories') => void;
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
}) => {
  const [swipedTxId, setSwipedTxId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [showCalculationInfo, setShowCalculationInfo] = useState<boolean>(false);

  const rates = calculateWorkRates(settings);
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const currentMonthStr = `${year}-${String(month).padStart(2, '0')}`;
  
  // Days in current month & days elapsed
  const totalDaysInMonth = new Date(year, month, 0).getDate();
  const currentDay = now.getDate();
  const monthElapsedPercent = Math.round((currentDay / totalDaysInMonth) * 100);

  // Current month transactions
  const monthTransactions = transactions.filter(t => t.date.startsWith(currentMonthStr));

  const totalIncome = monthTransactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpense = monthTransactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  // Detailed Month Earnings from logged hours
  const detailedEarnings = calculateDetailedMonthEarnings(settings, currentMonthStr);

  // Reverse budget calculations
  // Fixed Essential Categories
  const essentialCategories = categories.filter(c => c.type === 'expense' && c.isEssential);
  const totalFixedEssentialLimits = essentialCategories.reduce((sum, c) => sum + (c.monthlyLimit || 0), 0);
  const baseSalary = settings.monthlySalary || 0;
  const reverseFreeBalance = Math.max(0, baseSalary - totalFixedEssentialLimits);

  // Progress metrics
  const expectedSpentToday = Math.round((totalFixedEssentialLimits / totalDaysInMonth) * currentDay);

  // Rationality Index
  const rationality = calculateRationalityIndex(monthTransactions, categories);

  // Category map
  const catMap = new Map<string, Category>();
  categories.forEach(c => catMap.set(c.id, c));

  // Wishlist pending items total
  const pendingWishlist = plannedPurchases.filter(p => !p.convertedToTransaction);
  const wishlistTotalAmount = pendingWishlist.reduce((sum, p) => sum + p.amount, 0);
  const wishlistHoursNeeded = rates.hourlyRate > 0 ? wishlistTotalAmount / rates.hourlyRate : 0;

  // Recent transactions sorted by date descending
  const recentTx = [...transactions]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 8);

  return (
    <div className="space-y-6 pb-20 animate-fade-in">
      {/* Top Banner: Salary & Work Rates Overview */}
      <div className="glass-card rounded-3xl p-5 relative overflow-hidden border border-zinc-800">
        <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="flex items-center justify-between mb-3">
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">
                Базовий Оклад
              </span>
              <button
                onClick={() => setShowCalculationInfo(!showCalculationInfo)}
                className="text-orange-400 hover:text-orange-300 transition-colors"
                title="Розшифровка розрахунку"
              >
                <Info className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex items-baseline gap-2 mt-0.5">
              <h2 className="text-2xl font-extrabold text-white tracking-tight">
                {baseSalary.toLocaleString('uk-UA')} ₴
              </h2>
              <span className="text-xs text-zinc-400">/ місяць</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onOpenAddModal}
              className="px-3 py-1.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs flex items-center gap-1 shadow-md shadow-orange-500/20"
            >
              <Plus className="w-3.5 h-3.5" />
              Запис
            </button>
          </div>
        </div>

        {/* Work Time Rate Pills */}
        <div className="grid grid-cols-2 gap-3 pt-3 border-t border-zinc-800/80">
          <div className="bg-zinc-950/60 rounded-2xl p-3 border border-zinc-800/80">
            <span className="text-[10px] font-medium text-zinc-400 flex items-center gap-1">
              <Clock className="w-3 h-3 text-orange-400" />
              Годинна ставка
              {settings.customHourlyRate ? <span className="text-[9px] text-orange-400">(ручна)</span> : null}
            </span>
            <div className="text-sm font-bold text-zinc-100 mt-1">
              {Math.round(rates.hourlyRate).toLocaleString('uk-UA')} ₴<span className="text-[10px] text-zinc-500 font-normal">/год</span>
            </div>
          </div>

          <div className="bg-zinc-950/60 rounded-2xl p-3 border border-zinc-800/80">
            <span className="text-[10px] font-medium text-zinc-400 flex items-center gap-1">
              <Zap className="w-3 h-3 text-orange-400" />
              Денна ставка
            </span>
            <div className="text-sm font-bold text-zinc-100 mt-1">
              {Math.round(rates.dailyRate).toLocaleString('uk-UA')} ₴<span className="text-[10px] text-zinc-500 font-normal">/день</span>
            </div>
          </div>
        </div>

        {/* Info Box explaining exact metric origin & reverse budget */}
        {showCalculationInfo && (
          <div className="mt-4 p-4 rounded-2xl bg-zinc-950 border border-orange-500/30 text-xs space-y-2 text-zinc-300 animate-fade-in">
            <div className="font-bold text-orange-400 flex items-center justify-between">
              <span>📐 Джерела розрахунку показників</span>
              <button onClick={() => setShowCalculationInfo(false)} className="text-zinc-500 hover:text-white text-xs">✕</button>
            </div>
            <p>
              • <strong>Годинна ставка:</strong> {settings.customHourlyRate ? `Встановлена вручну (${settings.customHourlyRate} ₴/год)` : `Оклад ${baseSalary} ₴ / ${settings.workingDaysInMonth} дн / ${settings.workingHoursPerDay} год = ${Math.round(rates.hourlyRate)} ₴/год`}.
            </p>
            <p>
              • <strong>Розрахунок від зворотного:</strong> Вільний залишок = Базовий оклад ({baseSalary} ₴) − Обов'язкові фіксовані категорії ({totalFixedEssentialLimits} ₴) = <strong className="text-emerald-400">{reverseFreeBalance} ₴</strong>.
            </p>
            <div className="pt-2 border-t border-zinc-800 text-[11px] space-y-1">
              <span className="font-semibold text-zinc-400">Фіксовані обов'язкові категорії:</span>
              {essentialCategories.length === 0 ? (
                <p className="text-zinc-500 italic">Немає закріплених обов'язкових категорій з лімітами</p>
              ) : (
                essentialCategories.map(c => (
                  <div key={c.id} className="flex items-center justify-between">
                    <span>{c.icon} {c.name}</span>
                    <span className="font-bold text-zinc-200">{c.monthlyLimit} ₴</span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Reverse Budget & Progress Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="glass-card rounded-2xl p-4 border border-zinc-800 space-y-1">
          <div className="flex items-center justify-between text-[11px] font-semibold text-zinc-400">
            <span>Вільний залишок (від зворотного)</span>
            <span className="text-emerald-400 font-bold">{reverseFreeBalance.toLocaleString('uk-UA')} ₴</span>
          </div>
          <div className="text-xs text-zinc-400">
            Базовий оклад ({baseSalary} ₴) − Обов'язкові витрати ({totalFixedEssentialLimits} ₴)
          </div>
        </div>

        <div className="glass-card rounded-2xl p-4 border border-zinc-800 space-y-1">
          <div className="flex items-center justify-between text-[11px] font-semibold text-zinc-400">
            <span>Прогрес місяця ({currentDay}/{totalDaysInMonth} дн)</span>
            <span className="text-orange-400 font-bold">{monthElapsedPercent}%</span>
          </div>
          <div className="w-full bg-zinc-800 rounded-full h-2 overflow-hidden mt-1">
            <div className="bg-orange-500 h-full rounded-full transition-all" style={{ width: `${monthElapsedPercent}%` }} />
          </div>
        </div>

        <div className="glass-card rounded-2xl p-4 border border-zinc-800 space-y-1">
          <div className="flex items-center justify-between text-[11px] font-semibold text-zinc-400">
            <span>Очікувані обов'язкові витрати на сьогодні</span>
            <span className="text-zinc-200 font-bold">{expectedSpentToday.toLocaleString('uk-UA')} ₴</span>
          </div>
          <div className="text-[11px] text-zinc-400">
            Фактично витрачено за місяць: <strong className={totalExpense > totalFixedEssentialLimits ? 'text-red-400' : 'text-emerald-400'}>{totalExpense.toLocaleString('uk-UA')} ₴</strong>
          </div>
        </div>
      </div>

      {/* Earned Work Income & Wishlist Work-Time Forecast */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Actual Earned from Work Logs */}
        <div className="glass-card rounded-3xl p-5 border border-zinc-800 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-emerald-400" />
              <span className="text-xs font-bold text-white">Попередньо зароблений дохід</span>
            </div>
            <button
              onClick={() => onNavigateToTab('budget')}
              className="text-[11px] text-orange-400 hover:text-orange-300 font-semibold"
            >
              Табель &rarr;
            </button>
          </div>

          <div className="text-2xl font-extrabold text-emerald-400">
            {Math.round(detailedEarnings.totalCalculatedEarnings).toLocaleString('uk-UA')} ₴
          </div>

          <div className="text-xs text-zinc-400 space-y-1">
            <div className="flex justify-between">
              <span>Осн. години ({detailedEarnings.regularHoursTotal} год):</span>
              <span className="text-zinc-200">{Math.round(detailedEarnings.regularEarnings)} ₴</span>
            </div>
            {detailedEarnings.overtimeHoursTotal > 0 && (
              <div className="flex justify-between text-orange-400">
                <span>Понаднормові ({detailedEarnings.overtimeHoursTotal} год):</span>
                <span>+{Math.round(detailedEarnings.overtimeEarnings)} ₴</span>
              </div>
            )}
            {detailedEarnings.totalAmortizationEarnings > 0 && (
              <div className="flex justify-between text-emerald-400">
                <span>Амортизація авто ({detailedEarnings.totalTripKm} км):</span>
                <span>+{Math.round(detailedEarnings.totalAmortizationEarnings)} ₴</span>
              </div>
            )}
          </div>
        </div>

        {/* Wishlist Work-Time Integration */}
        <div className="glass-card rounded-3xl p-5 border border-zinc-800 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Target className="w-4 h-4 text-orange-400" />
              <span className="text-xs font-bold text-white">Список бажань (Wishlist)</span>
            </div>
            <button
              onClick={() => onNavigateToTab('wishlist')}
              className="text-[11px] text-orange-400 hover:text-orange-300 font-semibold"
            >
              Детальніше &rarr;
            </button>
          </div>

          <div className="text-2xl font-extrabold text-white">
            {wishlistTotalAmount.toLocaleString('uk-UA')} ₴
          </div>

          <div className="text-xs text-zinc-300">
            Щоб покрити всі {pendingWishlist.length} нездійснених бажань, необхідно відпрацювати:
            <div className="text-sm font-bold text-orange-400 mt-1">
              ~{formatWorkTime(wishlistTotalAmount, rates.hourlyRate)}
            </div>
          </div>
        </div>
      </div>

      {/* Rationality Index & Excessive Expenses Highlight */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Rationality Index Ring */}
        <div className="glass-card rounded-3xl p-5 border border-zinc-800 flex items-center gap-5">
          <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
            <svg className="w-full h-full transform -rotate-90">
              <circle
                cx="48"
                cy="48"
                r="38"
                className="text-zinc-800 stroke-current"
                strokeWidth="8"
                fill="transparent"
              />
              <circle
                cx="48"
                cy="48"
                r="38"
                className="text-orange-500 stroke-current transition-all duration-1000 ease-out"
                strokeWidth="8"
                strokeDasharray={2 * Math.PI * 38}
                strokeDashoffset={2 * Math.PI * 38 * (1 - rationality.score / 100)}
                strokeLinecap="round"
                fill="transparent"
              />
            </svg>
            <div className="absolute flex flex-col items-center justify-center text-center">
              <span className="text-xl font-extrabold text-white">{rationality.score}%</span>
              <span className="text-[9px] text-zinc-400 uppercase font-semibold">Індекс</span>
            </div>
          </div>

          <div className="flex-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-orange-400 mb-1">
              <Sparkles className="w-4 h-4 text-orange-500" />
              Індекс раціональності
            </div>
            <p className="text-xs text-zinc-300 leading-relaxed">
              {rationality.score >= 80
                ? 'Відмінний контроль! Більшість витрат йде на необхідні потреби.'
                : rationality.score >= 50
                ? 'Помірний рівень. Зверніть увагу на імпульсивні покупка.'
                : 'Висока частка нераціональних витрат.'}
            </p>
            <div className="mt-2 text-[11px] text-zinc-400">
              Необхідне: <strong className="text-emerald-400">{rationality.essentialSum.toLocaleString('uk-UA')} ₴</strong>
            </div>
          </div>
        </div>

        {/* Excessive Expenses Box */}
        <div className="glass-card rounded-3xl p-5 border border-zinc-800 relative">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2 text-xs font-bold text-red-400">
              <AlertOctagon className="w-4 h-4 text-red-500" />
              <span>Надлишкові витрати за місяць</span>
            </div>
            <button
              onClick={() => onNavigateToTab('analytics')}
              className="text-[11px] text-zinc-400 hover:text-orange-400 transition-colors"
            >
              Аналіз &rarr;
            </button>
          </div>

          <div className="text-2xl font-extrabold text-white tracking-tight">
            {rationality.excessiveSum.toLocaleString('uk-UA')} ₴
          </div>

          <div className="mt-1 text-xs text-zinc-400 flex items-center gap-2">
            <span>Це <strong>{rationality.totalSum > 0 ? Math.round((rationality.excessiveSum / rationality.totalSum) * 100) : 0}%</strong> від усіх витрат</span>
            <span className="text-zinc-600">•</span>
            <span className="text-orange-400 font-medium">
              ~{formatWorkTime(rationality.excessiveSum, rates.hourlyRate)} праці
            </span>
          </div>

          <div className="mt-3 w-full bg-zinc-800/80 rounded-full h-2 overflow-hidden">
            <div
              className="bg-red-500 h-full rounded-full transition-all duration-500"
              style={{
                width: `${rationality.totalSum > 0 ? Math.min(100, (rationality.excessiveSum / rationality.totalSum) * 100) : 0}%`
              }}
            />
          </div>
        </div>
      </div>

      {/* Month Totals Summary Grid */}
      <div className="grid grid-cols-2 gap-3">
        <div className="glass-card rounded-2xl p-4 border border-zinc-800">
          <div className="flex items-center justify-between text-zinc-400 text-xs mb-1">
            <span>Фактичні надходження</span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-lg font-extrabold text-emerald-400">
            +{totalIncome.toLocaleString('uk-UA')} ₴
          </div>
        </div>

        <div className="glass-card rounded-2xl p-4 border border-zinc-800">
          <div className="flex items-center justify-between text-zinc-400 text-xs mb-1">
            <span>Фактичні витрати</span>
            <TrendingDown className="w-4 h-4 text-red-400" />
          </div>
          <div className="text-lg font-extrabold text-red-400">
            -{totalExpense.toLocaleString('uk-UA')} ₴
          </div>
        </div>
      </div>

      {/* Recent Transactions List with Full Edit/Delete Capabilities */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <span>Останні транзакції</span>
            <span className="text-xs font-normal text-zinc-500">({recentTx.length})</span>
          </h3>
          <button
            onClick={onOpenAddModal}
            className="text-xs text-orange-500 hover:text-orange-400 font-semibold flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            Додати запис
          </button>
        </div>

        {recentTx.length === 0 ? (
          <div className="glass-card rounded-2xl p-8 text-center border border-zinc-800">
            <p className="text-xs text-zinc-400 mb-3">У вас ще немає транзакцій</p>
            <button
              onClick={onOpenAddModal}
              className="px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold shadow-md shadow-orange-500/20"
            >
              Додати першу транзакцію
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            {recentTx.map(tx => {
              const cat = catMap.get(tx.categoryId);

              return (
                <div
                  key={tx.id}
                  className="relative overflow-hidden rounded-2xl group"
                >
                  <div
                    className={`glass-card p-3.5 rounded-2xl border transition-all flex items-center justify-between ${
                      tx.type === 'expense' && cat && !cat.isEssential
                        ? 'border-red-500/30 bg-red-950/10'
                        : 'border-zinc-800/80 bg-zinc-900/70'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-zinc-800/90 flex items-center justify-center text-xl shrink-0">
                        {cat?.icon || (tx.type === 'income' ? '💰' : '💸')}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-white truncate">
                            {cat?.name || (tx.type === 'income' ? 'Дохід' : 'Витрата')}
                          </span>
                          {tx.type === 'expense' && cat && !cat.isEssential && (
                            <span className="px-1.5 py-0.2 rounded text-[9px] bg-red-500/20 text-red-400 border border-red-500/30 shrink-0">
                              Надлишкове
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-zinc-400 truncate flex items-center gap-1.5 mt-0.5">
                          <span>{tx.date.split('T')[0]}</span>
                          {tx.note && <span>• {tx.note}</span>}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0 pl-2">
                      <div className="text-right">
                        <div
                          className={`text-sm font-extrabold ${
                            tx.type === 'income' ? 'text-emerald-400' : 'text-zinc-100'
                          }`}
                        >
                          {tx.type === 'income' ? '+' : '-'}{tx.amount.toLocaleString('uk-UA')} ₴
                        </div>
                        {tx.type === 'expense' && rates.hourlyRate > 0 && (
                          <div className="text-[10px] text-orange-400/90 font-medium">
                            ~{formatWorkTime(tx.amount, rates.hourlyRate)}
                          </div>
                        )}
                      </div>

                      {/* Edit & Delete Action buttons for ALL transactions */}
                      {confirmDeleteId === tx.id ? (
                        <div className="flex items-center gap-1.5 animate-fade-in">
                          <button
                            onClick={() => {
                              onDeleteTransaction(tx.id);
                              setConfirmDeleteId(null);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold text-xs shadow-sm"
                          >
                            Видалити!
                          </button>
                          <button
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs"
                          >
                            Скасувати
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => onEditTransaction(tx)}
                            className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white transition-colors"
                            title="Редагувати"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setConfirmDeleteId(tx.id)}
                            className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 transition-colors"
                            title="Видалити"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
