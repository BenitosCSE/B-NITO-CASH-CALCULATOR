import React, { useState } from 'react';
import {
  PieChart as PieIcon,
  BarChart2,
  Calendar,
  AlertOctagon,
  Sparkles,
  Sliders,
  Tag,
  Download,
  Clock,
  CheckCircle,
  HelpCircle
} from 'lucide-react';
import { Category, DatePeriod, PlannedPurchase, Transaction, UserSettings } from '../types';
import {
  calculateRationalityIndex,
  calculateWorkRates,
  detectTagPatterns,
  formatWorkTime,
  simulateCategoryReduction
} from '../lib/calculations';

interface AnalyticsModuleProps {
  transactions: Transaction[];
  categories: Category[];
  settings: UserSettings;
  plannedPurchases: PlannedPurchase[];
  onOpenReportExportModal: (period: DatePeriod, startDate?: string, endDate?: string) => void;
}

export const AnalyticsModule: React.FC<AnalyticsModuleProps> = ({
  transactions,
  categories,
  settings,
  plannedPurchases,
  onOpenReportExportModal,
}) => {
  const [period, setPeriod] = useState<DatePeriod>('month');
  const [customStart, setCustomStart] = useState<string>('');
  const [customEnd, setCustomEnd] = useState<string>('');

  // What-If Simulator state
  const [simCategoryId, setSimCategoryId] = useState<string>(categories[0]?.id || '');
  const [simPercent, setSimPercent] = useState<number>(50);

  const rates = calculateWorkRates(settings);

  // Filter transactions by period
  const filterTransactions = (): Transaction[] => {
    const now = new Date();
    return transactions.filter(t => {
      const txDate = new Date(t.date);
      if (period === 'today') {
        return txDate.toDateString() === now.toDateString();
      }
      if (period === 'week') {
        const weekAgo = new Date();
        weekAgo.setDate(now.getDate() - 7);
        return txDate >= weekAgo;
      }
      if (period === 'month') {
        return txDate.getMonth() === now.getMonth() && txDate.getFullYear() === now.getFullYear();
      }
      if (period === 'quarter') {
        const threeMonthsAgo = new Date();
        threeMonthsAgo.setMonth(now.getMonth() - 3);
        return txDate >= threeMonthsAgo;
      }
      if (period === 'year') {
        return txDate.getFullYear() === now.getFullYear();
      }
      if (period === 'custom' && customStart && customEnd) {
        const start = new Date(customStart);
        const end = new Date(customEnd);
        end.setHours(23, 59, 59);
        return txDate >= start && txDate <= end;
      }
      return true;
    });
  };

  const filteredTx = filterTransactions();
  const expenseTx = filteredTx.filter(t => t.type === 'expense');
  const totalExpense = expenseTx.reduce((sum, t) => sum + t.amount, 0);

  // Category breakdown
  const catStatsMap = new Map<string, number>();
  expenseTx.forEach(t => {
    catStatsMap.set(t.categoryId, (catStatsMap.get(t.categoryId) || 0) + t.amount);
  });

  const catMap = new Map<string, Category>();
  categories.forEach(c => catMap.set(c.id, c));

  const catBreakdown = Array.from(catStatsMap.entries())
    .map(([catId, amount]) => ({
      category: catMap.get(catId),
      amount,
      percentage: totalExpense > 0 ? Math.round((amount / totalExpense) * 100) : 0
    }))
    .sort((a, b) => b.amount - a.amount);

  // Rationality index
  const rationality = calculateRationalityIndex(filteredTx, categories);

  // Tag pattern observations
  const tagPatterns = detectTagPatterns(transactions, rates.hourlyRate);

  // What-If Simulation result
  const selectedSimCat = categories.find(c => c.id === simCategoryId) || categories[0];
  const simulationResult = selectedSimCat
    ? simulateCategoryReduction(
        selectedSimCat.id,
        simPercent,
        transactions,
        categories,
        plannedPurchases
      )
    : null;

  return (
    <div className="space-y-6 pb-20 animate-fade-in">
      {/* Title & Print Export Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <PieIcon className="w-6 h-6 text-orange-500" />
            Звітність та Аналітика
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Аналіз нераціональних витрат та пошук заощаджень
          </p>
        </div>

        <button
          onClick={() => onOpenReportExportModal(period, customStart, customEnd)}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold shadow-md shadow-orange-500/20 transition-all self-start sm:self-auto"
        >
          <Download className="w-4 h-4" />
          Експорт звіту (PDF/Друк)
        </button>
      </div>

      {/* Period Selector Bar */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-zinc-950 rounded-2xl border border-zinc-800">
        {(['today', 'week', 'month', 'quarter', 'year', 'custom'] as DatePeriod[]).map((p) => {
          const labels: Record<DatePeriod, string> = {
            today: 'День',
            week: 'Тиждень',
            month: 'Місяць',
            quarter: 'Квартал',
            year: 'Рік',
            custom: 'Період'
          };
          const isActive = period === p;
          return (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                isActive
                  ? 'bg-orange-500 text-white shadow-sm shadow-orange-500/20'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {labels[p]}
            </button>
          );
        })}
      </div>

      {period === 'custom' && (
        <div className="glass-card rounded-2xl p-3 border border-zinc-800 flex items-center gap-3">
          <input
            type="date"
            value={customStart}
            onChange={e => setCustomStart(e.target.value)}
            className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-1.5 text-xs text-white"
          />
          <span className="text-zinc-500 text-xs">—</span>
          <input
            type="date"
            value={customEnd}
            onChange={e => setCustomEnd(e.target.value)}
            className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-1.5 text-xs text-white"
          />
        </div>
      )}

      {/* Category Distribution SVG Chart */}
      <div className="glass-card rounded-3xl p-5 border border-zinc-800 space-y-4">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <BarChart2 className="w-4 h-4 text-orange-500" />
          Розподіл витрат по категоріях ({totalExpense.toLocaleString('uk-UA')} ₴)
        </h3>

        {catBreakdown.length === 0 ? (
          <p className="text-xs text-zinc-500 text-center py-6">За обраний період немає даних про витрати</p>
        ) : (
          <div className="space-y-3">
            {catBreakdown.map(item => (
              <div key={item.category?.id || 'unknown'} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="text-base">{item.category?.icon || '📁'}</span>
                    <span className="font-semibold text-white">{item.category?.name || 'Невизначено'}</span>
                    {item.category && !item.category.isEssential && (
                      <span className="text-[9px] px-1.5 py-0.2 rounded bg-red-500/20 text-red-400 border border-red-500/30">
                        Надлишкове
                      </span>
                    )}
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-zinc-100">{item.amount.toLocaleString('uk-UA')} ₴</span>
                    <span className="text-zinc-500 text-[10px] ml-1">({item.percentage}%)</span>
                  </div>
                </div>

                <div className="w-full bg-zinc-950 rounded-full h-2.5 overflow-hidden border border-zinc-800/80">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${item.percentage}%`,
                      backgroundColor: item.category?.color || '#FF6B00'
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* PRD 5.3 "Надлишкові витрати" Screen Block */}
      <div className="glass-card rounded-3xl p-5 border border-red-500/30 bg-red-950/10 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-red-500/20 text-red-400 flex items-center justify-center">
              <AlertOctagon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Аналіз неактуальних та надлишкових витрат</h3>
              <span className="text-[11px] text-zinc-400">Агреговані нераціональні покупки</span>
            </div>
          </div>

          <div className="text-right">
            <div className="text-lg font-extrabold text-red-400">
              {rationality.excessiveSum.toLocaleString('uk-UA')} ₴
            </div>
            <div className="text-[10px] text-zinc-400">
              {rationality.totalSum > 0 ? Math.round((rationality.excessiveSum / rationality.totalSum) * 100) : 0}% витрат
            </div>
          </div>
        </div>

        <p className="text-xs text-zinc-300 leading-relaxed">
          Сума нераціональних покупок дорівнює{' '}
          <strong className="text-orange-400">{formatWorkTime(rationality.excessiveSum, rates.hourlyRate)} праці</strong>.
          Скорочення цього блоку вивільнить кошти для закриття цілей з вашого Wishlist.
        </p>
      </div>

      {/* PRD 5.10 "Що якби" (What-If) Simulator */}
      <div className="glass-card rounded-3xl p-5 border border-zinc-800 space-y-4">
        <div className="flex items-center gap-2 border-b border-zinc-800 pb-3">
          <div className="w-8 h-8 rounded-xl bg-orange-500/15 text-orange-400 flex items-center justify-center">
            <Sliders className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">Симулятор "Що якби..."</h3>
            <p className="text-xs text-zinc-400">Прогнозування заощаджень та співставлення з Wishlist</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Оберіть категорію для оптимізації</label>
            <select
              value={simCategoryId}
              onChange={e => setSimCategoryId(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white focus:border-orange-500"
            >
              {categories.filter(c => c.type === 'expense').map(c => (
                <option key={c.id} value={c.id}>
                  {c.icon} {c.name} {!c.isEssential ? '(Надлишкове)' : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-zinc-400 mb-1">Відсоток скорочення</label>
            <div className="grid grid-cols-3 gap-2">
              {[25, 50, 100].map(pct => (
                <button
                  key={pct}
                  onClick={() => setSimPercent(pct)}
                  className={`py-2 rounded-xl text-xs font-bold border transition-all ${
                    simPercent === pct
                      ? 'bg-orange-500 text-white border-orange-400 shadow-md shadow-orange-500/20'
                      : 'bg-zinc-950 text-zinc-400 border-zinc-800 hover:text-white'
                  }`}
                >
                  -{pct}%
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Simulation Output Card */}
        {simulationResult && (
          <div className="p-4 rounded-2xl bg-zinc-950/80 border border-zinc-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-zinc-400">Результат оптимізації "{selectedSimCat?.name}":</span>
              <span className="text-xs font-bold text-emerald-400">
                +{Math.round(simulationResult.monthlySaved).toLocaleString('uk-UA')} ₴ / місяць
              </span>
            </div>

            <div className="text-sm font-extrabold text-white flex items-center justify-between pt-2 border-t border-zinc-800">
              <span>Заощаджено за рік:</span>
              <span className="text-emerald-400 text-lg">
                +{Math.round(simulationResult.yearlySaved).toLocaleString('uk-UA')} ₴
              </span>
            </div>

            {/* Matching Wishlist Items */}
            <div className="pt-2">
              <span className="text-xs font-semibold text-orange-400 block mb-1">
                🎯 Цих заощаджених коштів вистачить на такі покупки з Wishlist:
              </span>

              {simulationResult.affordableWishlistItems.length === 0 ? (
                <p className="text-xs text-zinc-500 italic">
                  Додайте заплановані покупки в Wishlist або збільшіть відсоток скорочення.
                </p>
              ) : (
                <div className="space-y-1.5 mt-2">
                  {simulationResult.affordableWishlistItems.map(item => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between p-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs"
                    >
                      <span className="font-semibold text-white">{item.title}</span>
                      <span className="text-emerald-400 font-bold">{item.amount.toLocaleString('uk-UA')} ₴</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* PRD 5.12 Tagged Pattern Analysis ("Спостереження") */}
      <div className="glass-card rounded-3xl p-5 border border-zinc-800 space-y-3">
        <div className="flex items-center gap-2">
          <Tag className="w-4 h-4 text-orange-500" />
          <h3 className="text-sm font-bold text-white">Спостереження та повторювані патерни</h3>
        </div>

        {tagPatterns.length === 0 ? (
          <div className="p-3.5 rounded-2xl bg-zinc-950/70 border border-zinc-800 text-xs text-zinc-400 space-y-1.5 leading-relaxed">
            <p className="font-semibold text-zinc-200">💡 Як працює аналіз регулярних витрат:</p>
            <p>
              Вказуйте примітки або теги (наприклад, <span className="text-orange-400 font-mono">#кава</span>, <span className="text-orange-400 font-mono font-bold">#таксі</span>, <span className="text-orange-400 font-mono font-bold font-normal">#сигарети</span>, <span className="text-orange-400 font-mono font-bold font-normal">#суші</span>) при збереженні витрат.
            </p>
            <p className="text-[11px] text-zinc-500">
              Додаток автоматично розрахує ваші місячні та річні суми на ці дрібні звички й переведе їх у чисті робочі години!
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {tagPatterns.map(pat => (
              <div
                key={pat.tag}
                className="p-3 rounded-2xl bg-zinc-950/70 border border-zinc-800 flex items-start gap-3"
              >
                <div className="px-2 py-1 rounded-lg bg-orange-500/10 text-orange-400 font-mono text-xs font-bold shrink-0">
                  {pat.tag}
                </div>
                <div className="text-xs leading-relaxed text-zinc-300">
                  {pat.recommendation}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
