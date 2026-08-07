import React, { useState } from 'react';
import { Layers, Plus, Edit2, Trash2, Shield, AlertOctagon, Check } from 'lucide-react';
import { Category, TransactionType } from '../types';

interface CategoriesModuleProps {
  categories: Category[];
  onSaveCategory: (cat: Category) => void;
  onDeleteCategory: (id: string) => void;
}

const EMOJI_PRESETS = [
  '🍔', '🍕', '☕', '🍷', '🥩', '🛒', '🛍️', 
  '🏠', '⚡', '💧', '🚗', '🚌', '✈️', '⛽', 
  '💊', '🏥', '🧵', '🪡', '✂️', '📦', '🔧', 
  '💼', '💰', '💸', '💳', '🎓', '📚', '🎬', 
  '🎮', '🐾', '📱', '💻', '🎁', '🏖️', '🏋️', 
  '👶', '🚬', '🍺', '🧾', '📁'
];

export const CategoriesModule: React.FC<CategoriesModuleProps> = ({
  categories,
  onSaveCategory,
  onDeleteCategory,
}) => {
  const [showModal, setShowModal] = useState<boolean>(false);
  const [editingCat, setEditingCat] = useState<Category | null>(null);

  const [name, setName] = useState<string>('');
  const [icon, setIcon] = useState<string>('📦');
  const [color, setColor] = useState<string>('#FF6B00');
  const [monthlyLimit, setMonthlyLimit] = useState<string>('');
  const [isEssential, setIsEssential] = useState<boolean>(true);
  const [type, setType] = useState<TransactionType>('expense');

  const handleOpenNew = () => {
    setEditingCat(null);
    setName('');
    setIcon('📦');
    setColor('#FF6B00');
    setMonthlyLimit('');
    setIsEssential(true);
    setType('expense');
    setShowModal(true);
  };

  const handleOpenEdit = (cat: Category) => {
    setEditingCat(cat);
    setName(cat.name);
    setIcon(cat.icon);
    setColor(cat.color);
    setMonthlyLimit(cat.monthlyLimit ? cat.monthlyLimit.toString() : '');
    setIsEssential(cat.isEssential);
    setType(cat.type);
    setShowModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const cat: Category = {
      id: editingCat ? editingCat.id : `cat_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      name: name.trim(),
      icon,
      color,
      monthlyLimit: parseFloat(monthlyLimit) || 0,
      isEssential,
      type
    };

    onSaveCategory(cat);
    setShowModal(false);
  };

  return (
    <div className="space-y-6 pb-20 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <Layers className="w-6 h-6 text-orange-500" />
            Категорії та ліміти
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Управління категоріями та класифікація ("Необхідне" vs "Надлишкове")
          </p>
        </div>

        <button
          onClick={handleOpenNew}
          className="flex items-center gap-1 px-3.5 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold shadow-md shadow-orange-500/20 active:scale-95 transition-all"
        >
          <Plus className="w-4 h-4" />
          Нова категорія
        </button>
      </div>

      {/* Expense Categories List */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Категорії витрат</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {categories.filter(c => c.type === 'expense').map(cat => (
            <div
              key={cat.id}
              className="glass-card rounded-2xl p-4 border border-zinc-800 flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-xl"
                  style={{ backgroundColor: `${cat.color}20`, border: `1px solid ${cat.color}40` }}
                >
                  {cat.icon}
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">{cat.name}</h4>
                  <div className="flex items-center gap-2 text-xs text-zinc-400 mt-0.5">
                    <span
                      className={`text-[10px] px-2 py-0.2 rounded border ${
                        cat.isEssential
                          ? 'bg-blue-500/10 text-blue-400 border-blue-500/30'
                          : 'bg-red-500/10 text-red-400 border-red-500/30'
                      }`}
                    >
                      {cat.isEssential ? 'Необхідне' : 'Надлишкове'}
                    </span>
                    {cat.monthlyLimit > 0 && (
                      <span>Ліміт: {cat.monthlyLimit.toLocaleString('uk-UA')} ₴</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => handleOpenEdit(cat)}
                  className="p-2 rounded-xl bg-zinc-800 text-zinc-400 hover:text-white transition-colors"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => onDeleteCategory(cat.id)}
                  className="p-2 rounded-xl bg-zinc-800 text-zinc-400 hover:text-red-400 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Income Categories */}
      <div className="space-y-3 pt-4">
        <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Категорії надходжень</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {categories.filter(c => c.type === 'income').map(cat => (
            <div
              key={cat.id}
              className="glass-card rounded-2xl p-4 border border-zinc-800 flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-xl">
                  {cat.icon}
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">{cat.name}</h4>
                  <span className="text-xs text-emerald-400">Надходження</span>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => handleOpenEdit(cat)}
                  className="p-2 rounded-xl bg-zinc-800 text-zinc-400 hover:text-white"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Category Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl bg-zinc-900 border border-zinc-800 p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-white mb-4">
              {editingCat ? 'Редагувати категорію' : 'Нова категорія'}
            </h3>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Тип транзакції</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setType('expense')}
                    className={`py-2 rounded-xl text-xs font-bold border transition-all ${
                      type === 'expense'
                        ? 'bg-orange-500 text-white border-orange-400'
                        : 'bg-zinc-950 text-zinc-400 border-zinc-800'
                    }`}
                  >
                    Витрата
                  </button>
                  <button
                    type="button"
                    onClick={() => setType('income')}
                    className={`py-2 rounded-xl text-xs font-bold border transition-all ${
                      type === 'income'
                        ? 'bg-emerald-500 text-white border-emerald-400'
                        : 'bg-zinc-950 text-zinc-400 border-zinc-800'
                    }`}
                  >
                    Надходження
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs text-zinc-400 mb-1">Назва категорії</label>
                <input
                  type="text"
                  placeholder="наприклад, Продукти"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  required
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white focus:border-orange-500"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs text-zinc-400">Іконка / Emoji</label>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-zinc-500">Свій символ:</span>
                    <input
                      type="text"
                      maxLength={4}
                      value={icon}
                      onChange={e => setIcon(e.target.value)}
                      className="w-12 text-center bg-zinc-950 border border-zinc-700 rounded-lg px-1 py-0.5 text-xs text-white focus:border-orange-500 font-bold"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5 p-2 bg-zinc-950 rounded-xl border border-zinc-800 max-h-36 overflow-y-auto">
                  {EMOJI_PRESETS.map(e => (
                    <button
                      key={e}
                      type="button"
                      onClick={() => setIcon(e)}
                      className={`w-8 h-8 rounded-lg text-lg flex items-center justify-center transition-all ${
                        icon === e ? 'bg-orange-500/30 border border-orange-500 scale-105' : 'hover:bg-zinc-800'
                      }`}
                    >
                      {e}
                    </button>
                  ))}
                </div>
              </div>

              {type === 'expense' && (
                <>
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Місячний ліміт (₴, 0 = без ліміту)</label>
                    <input
                      type="number"
                      placeholder="0"
                      value={monthlyLimit}
                      onChange={e => setMonthlyLimit(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white focus:border-orange-500"
                    />
                  </div>

                  {/* Essential Toggle */}
                  <div className="p-3 bg-zinc-950 rounded-2xl border border-zinc-800 flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-white block">Класифікація категорії</span>
                      <span className="text-[11px] text-zinc-400">
                        {isEssential ? 'Необхідні життєві витрати' : 'Надлишкові / потенційно імпульсивні'}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => setIsEssential(!isEssential)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                        isEssential
                          ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                          : 'bg-red-500/20 text-red-400 border border-red-500/30'
                      }`}
                    >
                      {isEssential ? 'Необхідне' : 'Надлишкове'}
                    </button>
                  </div>
                </>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 py-2.5 rounded-xl bg-zinc-800 text-zinc-300 text-xs font-semibold"
                >
                  Скасувати
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-orange-500 text-white text-xs font-bold shadow-md shadow-orange-500/20"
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
