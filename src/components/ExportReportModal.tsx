import React, { useState } from 'react';
import { X, Printer, Download, Sun, Moon, FileText, CheckCircle2 } from 'lucide-react';
import { Category, DatePeriod, Transaction, UserSettings } from '../types';
import { calculateRationalityIndex, calculateWorkRates, formatWorkTime } from '../lib/calculations';

interface ExportReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  period: DatePeriod;
  startDate?: string;
  endDate?: string;
  transactions: Transaction[];
  categories: Category[];
  settings: UserSettings;
}

export const ExportReportModal: React.FC<ExportReportModalProps> = ({
  isOpen,
  onClose,
  period,
  startDate,
  endDate,
  transactions,
  categories,
  settings,
}) => {
  const [isPrintLight, setIsPrintLight] = useState<boolean>(true);

  if (!isOpen) return null;

  const rates = calculateWorkRates(settings);

  // Filter transactions
  const now = new Date();
  const filtered = transactions.filter(t => {
    const d = new Date(t.date);
    if (period === 'today') return d.toDateString() === now.toDateString();
    if (period === 'month') return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    if (period === 'year') return d.getFullYear() === now.getFullYear();
    if (period === 'custom' && startDate && endDate) {
      return d >= new Date(startDate) && d <= new Date(endDate);
    }
    return true;
  });

  const incomeSum = filtered.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const expenseSum = filtered.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);

  const rationality = calculateRationalityIndex(filtered, categories);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 overflow-y-auto">
      <div className="w-full max-w-2xl rounded-3xl bg-zinc-900 border border-zinc-800 p-6 shadow-2xl space-y-6 my-auto">
        {/* Controls Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 pb-4 no-print">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <FileText className="w-5 h-5 text-orange-500" />
              Експорт фінансового звіту
            </h2>
            <p className="text-xs text-zinc-400">
              Формування роздрукованої та електронної версії (Beniato Style)
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsPrintLight(!isPrintLight)}
              className="p-2 rounded-xl bg-zinc-800 text-zinc-300 hover:text-white text-xs flex items-center gap-1.5"
              title="Переключити світлу/темну тему для друку"
            >
              {isPrintLight ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-blue-400" />}
              <span className="hidden sm:inline">{isPrintLight ? 'Світла (для паперу)' : 'Темна'}</span>
            </button>

            <button
              onClick={handlePrint}
              className="px-3.5 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold shadow-md shadow-orange-500/20 flex items-center gap-1.5"
            >
              <Printer className="w-4 h-4" />
              Друк / Зберегти в PDF
            </button>

            <button onClick={onClose} className="p-2 rounded-xl bg-zinc-800 text-zinc-400 hover:text-white">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Report Canvas Area */}
        <div
          className={`p-6 rounded-2xl border transition-all ${
            isPrintLight
              ? 'bg-white text-zinc-900 border-zinc-200'
              : 'bg-zinc-950 text-zinc-100 border-zinc-800'
          }`}
        >
          {/* Document Header */}
          <div className="flex items-center justify-between pb-4 border-b border-zinc-300/60 mb-6">
            <div>
              <h1 className="text-2xl font-black tracking-tight">
                ЗВІТ ПРО ОСОБИСТІ ВИТРАТИ
              </h1>
              <span className="text-xs font-semibold text-orange-600">
                Expense Tracker (Beniato Eugenio)
              </span>
            </div>

            <div className="text-right text-xs">
              <div className="font-bold">Дата генерації: {new Date().toLocaleDateString('uk-UA')}</div>
              <div className="text-zinc-500">Період: {period.toUpperCase()}</div>
            </div>
          </div>

          {/* Key Metrics Overview */}
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="p-3 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
              <span className="text-[10px] uppercase font-bold text-zinc-500 block">Надходження</span>
              <span className="text-lg font-extrabold text-emerald-600">
                +{incomeSum.toLocaleString('uk-UA')} ₴
              </span>
            </div>

            <div className="p-3 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
              <span className="text-[10px] uppercase font-bold text-zinc-500 block">Витрати</span>
              <span className="text-lg font-extrabold text-red-600">
                -{expenseSum.toLocaleString('uk-UA')} ₴
              </span>
            </div>

            <div className="p-3 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
              <span className="text-[10px] uppercase font-bold text-zinc-500 block">Індекс раціональності</span>
              <span className="text-lg font-extrabold text-orange-600">
                {rationality.score}%
              </span>
            </div>
          </div>

          {/* Excessive Expenses Summary */}
          <div className="p-4 rounded-xl bg-orange-500/10 border border-orange-500/30 mb-6 space-y-1">
            <div className="text-xs font-bold text-orange-600">
              Аналіз надлишкових витрат за період:
            </div>
            <p className="text-xs">
              Сума нераціональних покупок: <strong>{rationality.excessiveSum.toLocaleString('uk-UA')} ₴</strong> (~{formatWorkTime(rationality.excessiveSum, rates.hourlyRate)} праці).
            </p>
          </div>

          {/* Transactions Table */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500">
              Деталізація транзакцій ({filtered.length})
            </h3>

            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-300 dark:border-zinc-800 text-zinc-500">
                  <th className="py-2">Дата</th>
                  <th className="py-2">Категорія</th>
                  <th className="py-2">Коментар</th>
                  <th className="py-2 text-right">Сума</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(t => {
                  const cat = categories.find(c => c.id === t.categoryId);
                  return (
                    <tr key={t.id} className="border-b border-zinc-200 dark:border-zinc-800/50">
                      <td className="py-1.5">{t.date.split('T')[0]}</td>
                      <td className="py-1.5 font-semibold">
                        {cat?.icon} {cat?.name}
                      </td>
                      <td className="py-1.5 text-zinc-500">{t.note || '-'}</td>
                      <td className={`py-1.5 text-right font-bold ${t.type === 'income' ? 'text-emerald-600' : ''}`}>
                        {t.type === 'income' ? '+' : '-'}{t.amount.toLocaleString('uk-UA')} ₴
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
