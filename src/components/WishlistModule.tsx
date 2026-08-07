import React, { useState } from 'react';
import {
  ShoppingBag,
  Plus,
  Clock,
  CheckCircle,
  AlertCircle,
  Trash2,
  Calendar,
  Check,
  Tag,
  ArrowRight,
  Sparkles
} from 'lucide-react';
import { Category, PlannedPurchase, UserSettings } from '../types';
import { calculateWorkRates, evaluateWishlistCoverage, formatWorkTime } from '../lib/calculations';

interface WishlistModuleProps {
  plannedPurchases: PlannedPurchase[];
  categories: Category[];
  settings: UserSettings;
  monthlyFreeAllowance: number;
  onSaveWishlistItem: (item: PlannedPurchase) => void;
  onDeleteWishlistItem: (id: string) => void;
  onConvertToTransaction: (item: PlannedPurchase) => void;
  onSaveCategory?: (cat: Category) => void;
}

export const WishlistModule: React.FC<WishlistModuleProps> = ({
  plannedPurchases,
  categories,
  settings,
  monthlyFreeAllowance,
  onSaveWishlistItem,
  onDeleteWishlistItem,
  onConvertToTransaction,
  onSaveCategory,
}) => {
  const [showModal, setShowModal] = useState<boolean>(false);
  const [title, setTitle] = useState<string>('');
  const [amount, setAmount] = useState<string>('');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [categoryId, setCategoryId] = useState<string>(categories[0]?.id || '');
  const [deadline, setDeadline] = useState<string>('');
  const [note, setNote] = useState<string>('');

  // Inline Category Creation
  const [isCreatingCategory, setIsCreatingCategory] = useState<boolean>(false);
  const [newCatName, setNewCatName] = useState<string>('');
  const [newCatIcon, setNewCatIcon] = useState<string>('🛍️');

  const rates = calculateWorkRates(settings);
  const evaluatedWishlist = evaluateWishlistCoverage(plannedPurchases, monthlyFreeAllowance);

  const fixedEssentialLimits = categories
    .filter(c => c.type === 'expense' && c.isEssential)
    .reduce((sum, c) => sum + (c.monthlyLimit || 0), 0);

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = parseFloat(amount) || 0;
    if (!title || numAmount <= 0) return;

    const item: PlannedPurchase = {
      id: `wish_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      title,
      amount: numAmount,
      priority,
      categoryId: categoryId || categories[0]?.id || '',
      deadline,
      note,
      convertedToTransaction: false,
      createdAt: new Date().toISOString()
    };

    onSaveWishlistItem(item);
    setShowModal(false);
    resetForm();
  };

  const resetForm = () => {
    setTitle('');
    setAmount('');
    setPriority('medium');
    setDeadline('');
    setNote('');
  };

  return (
    <div className="space-y-6 pb-20 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <ShoppingBag className="w-6 h-6 text-orange-500" />
            Планування покупок (Wishlist)
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Розрахунок покриття та автоперенесення у фактичні витрати
          </p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-1 px-3.5 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold shadow-md shadow-orange-500/20 active:scale-95 transition-all"
        >
          <Plus className="w-4 h-4" />
          Додати
        </button>
      </div>

      {/* Free Allowance Banner */}
      <div className="glass-card rounded-2xl p-4 border border-zinc-800 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center font-bold">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] text-zinc-400 font-semibold uppercase">
                Вільний місячний залишок коштів
              </span>
              <div className="text-lg font-extrabold text-emerald-400">
                {Math.round(monthlyFreeAllowance).toLocaleString('uk-UA')} ₴
              </div>
            </div>
          </div>
        </div>

        <div className="text-[11px] text-zinc-400 bg-zinc-950/60 p-2.5 rounded-xl border border-zinc-800/80">
          <strong>Формула залишку:</strong> Оклад ({settings.monthlySalary.toLocaleString('uk-UA')} ₴) - Обов'язкові фіксовані категорії ({fixedEssentialLimits.toLocaleString('uk-UA')} ₴) = <strong className="text-emerald-400">{Math.round(monthlyFreeAllowance).toLocaleString('uk-UA')} ₴</strong>
        </div>
      </div>

      {/* Wishlist Items List */}
      <div className="space-y-3">
        {evaluatedWishlist.length === 0 ? (
          <div className="glass-card rounded-3xl p-8 text-center border border-zinc-800">
            <ShoppingBag className="w-10 h-10 text-zinc-600 mx-auto mb-3" />
            <p className="text-xs text-zinc-400 mb-3">Ваш wishlist порожній</p>
            <button
              onClick={() => setShowModal(true)}
              className="px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold shadow-md shadow-orange-500/20"
            >
              Запланувати першу покупку
            </button>
          </div>
        ) : (
          evaluatedWishlist.map(item => {
            const cat = categories.find(c => c.id === item.categoryId);
            const priorityColors = {
              high: 'bg-red-500/20 text-red-400 border-red-500/30',
              medium: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
              low: 'bg-blue-500/20 text-blue-400 border-blue-500/30'
            };
            const priorityLabels = { high: 'Високий', medium: 'Середній', low: 'Низький' };

            return (
              <div
                key={item.id}
                className={`glass-card rounded-2xl p-4 border transition-all ${
                  item.isCovered ? 'border-emerald-500/40 bg-emerald-950/10' : 'border-zinc-800'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-white truncate">{item.title}</h3>
                      <span className={`text-[9px] px-2 py-0.5 rounded-full border ${priorityColors[item.priority]}`}>
                        {priorityLabels[item.priority]}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400 mt-1">
                      {cat && <span>{cat.icon} {cat.name}</span>}
                      {item.deadline && (
                        <span className="flex items-center gap-1 text-[11px]">
                          <Calendar className="w-3 h-3 text-zinc-500" />
                          до {item.deadline}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-base font-extrabold text-white">
                      {item.amount.toLocaleString('uk-UA')} ₴
                    </div>
                    {rates.hourlyRate > 0 && (
                      <div className="text-[10px] text-orange-400 font-medium">
                        ~{formatWorkTime(item.amount, rates.hourlyRate)}
                      </div>
                    )}
                  </div>
                </div>

                {/* Coverage Status Bar */}
                <div className="mt-3 pt-3 border-t border-zinc-800/80 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs">
                    {item.isCovered ? (
                      <span className="flex items-center gap-1 text-emerald-400 font-semibold">
                        <CheckCircle className="w-4 h-4" />
                        Покрито бюджетом!
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-amber-400 font-medium">
                        <AlertCircle className="w-4 h-4" />
                        Потребує ще {Math.round(item.remainingNeeded).toLocaleString('uk-UA')} ₴
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {/* 1-Click Convert to Transaction */}
                    <button
                      onClick={() => onConvertToTransaction(item)}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold shadow-md shadow-emerald-500/20 active:scale-95 transition-all"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Куплено!
                    </button>

                    <button
                      onClick={() => onDeleteWishlistItem(item.id)}
                      className="p-1.5 rounded-xl bg-zinc-800 text-zinc-400 hover:text-red-400 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Add Item Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl bg-zinc-900 border border-zinc-800 p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-white mb-4">Запланувати покупку</h3>

            <form onSubmit={handleAddSubmit} className="space-y-4">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Назва покупки</label>
                <input
                  type="text"
                  placeholder="наприклад, Новий ноутбук"
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  required
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white focus:border-orange-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Орієнтовна сума (₴)</label>
                  <input
                    type="number"
                    placeholder="0"
                    value={amount}
                    onChange={e => setAmount(e.target.value)}
                    required
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white focus:border-orange-500"
                  />
                </div>

                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Пріоритет</label>
                  <select
                    value={priority}
                    onChange={e => setPriority(e.target.value as any)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white focus:border-orange-500"
                  >
                    <option value="high">Високий</option>
                    <option value="medium">Середній</option>
                    <option value="low">Низький</option>
                  </select>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs text-zinc-400">Категорія</label>
                  <button
                    type="button"
                    onClick={() => setIsCreatingCategory(!isCreatingCategory)}
                    className="text-xs text-orange-400 hover:text-orange-300 font-semibold"
                  >
                    + Нова категорія
                  </button>
                </div>

                {isCreatingCategory && (
                  <div className="mb-2 p-2.5 rounded-2xl bg-zinc-950 border border-orange-500/40 space-y-2">
                    <input
                      type="text"
                      placeholder="Назва нової категорії"
                      value={newCatName}
                      onChange={e => setNewCatName(e.target.value)}
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs text-white"
                    />
                    <div className="flex justify-between items-center">
                      <div className="flex gap-1">
                        {['🛍️', '💻', '🎮', '🏠', '🚗', '✈️'].map(emo => (
                          <button
                            key={emo}
                            type="button"
                            onClick={() => setNewCatIcon(emo)}
                            className={`p-1 rounded text-xs ${newCatIcon === emo ? 'bg-orange-500/30 border border-orange-500' : 'bg-zinc-900'}`}
                          >
                            {emo}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (!newCatName.trim()) return;
                          const newCat: Category = {
                            id: `cat_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
                            name: newCatName.trim(),
                            icon: newCatIcon,
                            color: '#F59E0B',
                            monthlyLimit: 0,
                            isEssential: false,
                            type: 'expense'
                          };
                          if (onSaveCategory) onSaveCategory(newCat);
                          setCategoryId(newCat.id);
                          setIsCreatingCategory(false);
                          setNewCatName('');
                        }}
                        className="px-2.5 py-1 rounded-xl bg-orange-500 text-white text-xs font-bold"
                      >
                        Створити
                      </button>
                    </div>
                  </div>
                )}

                <select
                  value={categoryId}
                  onChange={e => setCategoryId(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white focus:border-orange-500"
                >
                  {categories.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.icon} {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-zinc-400 mb-1">Бажана дата покупки (необов'язково)</label>
                <input
                  type="date"
                  value={deadline}
                  onChange={e => setDeadline(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white focus:border-orange-500"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold"
                >
                  Скасувати
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold shadow-md shadow-orange-500/20"
                >
                  Зберегти
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
