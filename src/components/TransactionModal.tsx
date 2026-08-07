import React, { useState, useEffect } from 'react';
import { X, Plus, Calendar, FileText, Clock, AlertCircle } from 'lucide-react';
import { Category, Transaction, TransactionType, UserSettings } from '../types';
import { calculateWorkRates, formatWorkTime } from '../lib/calculations';

interface TransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (tx: Transaction) => void;
  categories: Category[];
  settings: UserSettings;
  editingTransaction?: Transaction | null;
  onSaveCategory?: (cat: Category) => void;
}

export const TransactionModal: React.FC<TransactionModalProps> = ({
  isOpen,
  onClose,
  onSave,
  categories,
  settings,
  editingTransaction,
  onSaveCategory,
}) => {
  const [type, setType] = useState<TransactionType>('expense');
  const [amount, setAmount] = useState<string>('');
  const [categoryId, setCategoryId] = useState<string>('');
  const [tags, setTags] = useState<string[]>([]);
  const [note, setNote] = useState<string>('');
  const [date, setDate] = useState<string>('');

  // Quick Inline Category Creation
  const [isCreatingCategory, setIsCreatingCategory] = useState<boolean>(false);
  const [newCatName, setNewCatName] = useState<string>('');
  const [newCatIcon, setNewCatIcon] = useState<string>('🍷');
  const [newCatIsEssential, setNewCatIsEssential] = useState<boolean>(false);

  const rates = calculateWorkRates(settings);

  useEffect(() => {
    if (editingTransaction) {
      setType(editingTransaction.type);
      setAmount(editingTransaction.amount.toString());
      setCategoryId(editingTransaction.categoryId);
      setTags(editingTransaction.tags || []);
      setNote(editingTransaction.note || '');
      setDate(editingTransaction.date || getNowISO());
    } else {
      resetForm();
    }
  }, [editingTransaction, isOpen]);

  const getNowISO = () => {
    const now = new Date();
    // Local ISO string YYYY-MM-DDTHH:mm
    const tzOffset = now.getTimezoneOffset() * 60000;
    const localISOTime = new Date(now.getTime() - tzOffset).toISOString().slice(0, 16);
    return localISOTime;
  };

  const resetForm = () => {
    setType('expense');
    setAmount('');
    setTags([]);
    setNote('');
    setDate(getNowISO());
    // Default to first matching category
    const defaultCat = categories.find(c => c.type === 'expense');
    if (defaultCat) setCategoryId(defaultCat.id);
  };

  const numAmount = parseFloat(amount) || 0;
  const filteredCategories = categories.filter(c => c.type === type);
  const selectedCategory = categories.find(c => c.id === categoryId);

  useEffect(() => {
    if (isOpen) {
      if (!categoryId && filteredCategories.length > 0) {
        setCategoryId(filteredCategories[0].id);
      } else if (categoryId && !filteredCategories.some(c => c.id === categoryId) && filteredCategories.length > 0) {
        setCategoryId(filteredCategories[0].id);
      }
    }
  }, [isOpen, type, categories, categoryId]);

  if (!isOpen) return null;

  const handleQuickAddAmount = (add: number) => {
    setAmount(prev => ((parseFloat(prev) || 0) + add).toString());
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (numAmount <= 0) return;

    let finalCategoryId = categoryId;
    if (!finalCategoryId && filteredCategories.length > 0) {
      finalCategoryId = filteredCategories[0].id;
    }

    const tx: Transaction = {
      id: editingTransaction ? editingTransaction.id : `tx_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      amount: numAmount,
      currency: settings.currency || 'UAH',
      type,
      categoryId: finalCategoryId,
      tags,
      note,
      date: date || getNowISO(),
      createdAt: editingTransaction ? editingTransaction.createdAt : new Date().toISOString()
    };

    onSave(tx);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4 animate-fade-in">
      <div className="w-full max-w-lg rounded-t-3xl sm:rounded-3xl bg-zinc-900 border border-zinc-800 p-6 shadow-2xl overflow-y-auto max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
          <h2 className="text-lg font-bold text-white">
            {editingTransaction ? 'Редагувати транзакцію' : 'Нова транзакція'}
          </h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl bg-zinc-800 text-zinc-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-5">
          {/* Type Switcher */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-zinc-950 rounded-2xl border border-zinc-800">
            <button
              type="button"
              onClick={() => {
                setType('expense');
                const first = categories.find(c => c.type === 'expense');
                if (first) setCategoryId(first.id);
              }}
              className={`py-2.5 rounded-xl text-xs font-semibold transition-all ${
                type === 'expense'
                  ? 'bg-orange-500 text-white shadow-md shadow-orange-500/20'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Витрата 💸
            </button>
            <button
              type="button"
              onClick={() => {
                setType('income');
                const first = categories.find(c => c.type === 'income');
                if (first) setCategoryId(first.id);
              }}
              className={`py-2.5 rounded-xl text-xs font-semibold transition-all ${
                type === 'income'
                  ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/20'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Надходження 💰
            </button>
          </div>

          {/* Amount Input */}
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1">
              Сума ({settings.currency})
            </label>
            <div className="relative">
              <input
                type="number"
                step="any"
                placeholder="0.00"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                required
                autoFocus
                className="w-full text-3xl font-extrabold bg-zinc-950 border border-zinc-800 rounded-2xl px-4 py-3 text-white focus:border-orange-500 focus:outline-none tracking-tight"
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xl font-bold text-orange-500">
                ₴
              </span>
            </div>

            {/* Quick Increment Buttons */}
            <div className="flex gap-1.5 mt-2 overflow-x-auto pb-1">
              {[50, 100, 200, 500, 1000].map(add => (
                <button
                  key={add}
                  type="button"
                  onClick={() => handleQuickAddAmount(add)}
                  className="px-2.5 py-1 rounded-lg bg-zinc-800/80 hover:bg-zinc-700 text-[11px] font-medium text-zinc-300 border border-zinc-700/50 whitespace-nowrap active:scale-95 transition-all"
                >
                  +{add} ₴
                </button>
              ))}
            </div>

            {/* Price in Work Hours (PRD 5.8) */}
            {numAmount > 0 && type === 'expense' && (
              <div className="mt-2.5 px-3 py-2 rounded-xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-between text-xs text-orange-400">
                <span className="flex items-center gap-1.5 font-medium">
                  <Clock className="w-3.5 h-3.5" />
                  Вартість у робочих годинах:
                </span>
                <span className="font-bold text-orange-300">
                  {formatWorkTime(numAmount, rates.hourlyRate)} роботи
                </span>
              </div>
            )}
          </div>

          {/* Category Selector */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium text-zinc-400">
                Категорія
              </label>
              <button
                type="button"
                onClick={() => setIsCreatingCategory(!isCreatingCategory)}
                className="text-xs text-orange-400 hover:text-orange-300 font-semibold flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                + Додати категорію
              </button>
            </div>

            {/* Inline Quick Category Form */}
            {isCreatingCategory && (
              <div className="mb-3 p-3.5 rounded-2xl bg-zinc-950 border border-orange-500/40 space-y-3 animate-fade-in">
                <div className="text-xs font-bold text-white flex items-center justify-between">
                  <span>Створити нову категорію ({type === 'expense' ? 'Витрати' : 'Надходження'})</span>
                  <div className="flex items-center gap-1">
                    <span className="text-[10px] text-zinc-500">Свій іконка:</span>
                    <input
                      type="text"
                      maxLength={4}
                      value={newCatIcon}
                      onChange={e => setNewCatIcon(e.target.value)}
                      className="w-10 text-center bg-zinc-900 border border-zinc-700 rounded-md px-1 py-0.5 text-xs text-white font-bold"
                    />
                  </div>
                </div>
                
                <input
                  type="text"
                  placeholder="Назва категорії (напр., Тканини, Фурнітура, Кава)"
                  value={newCatName}
                  onChange={e => setNewCatName(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white focus:border-orange-500"
                />

                <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto p-1 bg-zinc-900/50 rounded-xl border border-zinc-800">
                  {['🧵', '🪡', '✂️', '🔧', '📦', '🛒', '🍷', '🥩', '☕', '🚗', '🛍️', '💊', '🎓', '🐾', '📁', '⚡', '💧', '💻', '📱', '💰'].map(emo => (
                    <button
                      key={emo}
                      type="button"
                      onClick={() => setNewCatIcon(emo)}
                      className={`px-2 py-1 rounded text-sm transition-all ${newCatIcon === emo ? 'bg-orange-500 text-white font-bold scale-105' : 'bg-zinc-900 text-zinc-300 hover:bg-zinc-800'}`}
                    >
                      {emo}
                    </button>
                  ))}
                </div>

                {type === 'expense' && (
                  <div className="flex items-center justify-between text-xs pt-1">
                    <span className="text-zinc-400 font-medium">Класифікація:</span>
                    <button
                      type="button"
                      onClick={() => setNewCatIsEssential(!newCatIsEssential)}
                      className={`px-3 py-1 rounded-lg text-[11px] font-bold border transition-all ${
                        newCatIsEssential
                          ? 'bg-blue-500/20 text-blue-400 border-blue-500/30'
                          : 'bg-red-500/20 text-red-400 border-red-500/30'
                      }`}
                    >
                      {newCatIsEssential ? 'Необхідне' : 'Надлишкове'}
                    </button>
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setIsCreatingCategory(false)}
                    className="px-3 py-1.5 rounded-xl bg-zinc-800 text-zinc-300 text-xs font-semibold"
                  >
                    Скасувати
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!newCatName.trim()) return;
                      const newCat: Category = {
                        id: `cat_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
                        name: newCatName.trim(),
                        icon: newCatIcon || '📦',
                        color: '#FF7A1A',
                        monthlyLimit: 0,
                        isEssential: newCatIsEssential,
                        type
                      };
                      if (onSaveCategory) {
                        onSaveCategory(newCat);
                      }
                      setCategoryId(newCat.id);
                      setIsCreatingCategory(false);
                      setNewCatName('');
                    }}
                    className="px-3 py-1.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold shadow-md shadow-orange-500/20"
                  >
                    Створити й обрати
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-52 overflow-y-auto pr-1">
              {filteredCategories.map(cat => {
                const isSelected = categoryId === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryId(cat.id)}
                    className={`flex items-center gap-2.5 p-3 rounded-2xl border text-left transition-all active:scale-95 ${
                      isSelected
                        ? 'border-orange-500 bg-orange-500/20 text-white shadow-md shadow-orange-500/10 ring-1 ring-orange-500/50'
                        : 'border-zinc-800/80 bg-zinc-950/80 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                    }`}
                  >
                    <span className="text-xl shrink-0">{cat.icon}</span>
                    <div className="truncate flex-1">
                      <div className="text-xs font-bold truncate leading-tight">{cat.name}</div>
                      {cat.type === 'expense' && (
                        <div className={`text-[10px] mt-0.5 font-medium ${cat.isEssential ? 'text-blue-400' : 'text-red-400'}`}>
                          {cat.isEssential ? 'Необхідне' : 'Надлишкове'}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Date & Time */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-zinc-400" />
                Дата та час
              </label>
              <input
                type="datetime-local"
                value={date}
                onChange={e => setDate(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-200 focus:border-orange-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1 flex items-center gap-1">
                <FileText className="w-3.5 h-3.5 text-zinc-400" />
                Нотатка
              </label>
              <input
                type="text"
                placeholder="Коментар..."
                value={note}
                onChange={e => setNote(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-200 focus:border-orange-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            className="w-full py-3 rounded-2xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm shadow-lg shadow-orange-500/20 active:scale-98 transition-all"
          >
            Зберегти транзакцію
          </button>
        </form>
      </div>
    </div>
  );
};
