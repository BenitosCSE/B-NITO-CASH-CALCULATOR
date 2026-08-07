import React from 'react';
import {
  LayoutDashboard,
  PieChart,
  Calculator,
  ShoppingBag,
  Settings as SettingsIcon,
  Plus,
  Flame,
  Lock
} from 'lucide-react';

export type ActiveTab = 'dashboard' | 'budget' | 'analytics' | 'wishlist' | 'settings';

interface NavbarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  onOpenQuickAdd: () => void;
  onLockApp: () => void;
  currentStreak: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  onOpenQuickAdd,
  onLockApp,
  currentStreak,
}) => {
  const tabs = [
    { id: 'dashboard' as ActiveTab, label: 'Головна', icon: LayoutDashboard },
    { id: 'budget' as ActiveTab, label: 'Бюджет', icon: Calculator },
    { id: 'analytics' as ActiveTab, label: 'Аналітика', icon: PieChart },
    { id: 'wishlist' as ActiveTab, label: 'Wishlist', icon: ShoppingBag },
    { id: 'settings' as ActiveTab, label: 'Налаштування', icon: SettingsIcon },
  ];

  return (
    <>
      {/* Top Header */}
      <header className="sticky top-0 z-40 bg-zinc-950/90 backdrop-blur-md border-b border-zinc-800/80 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-orange-500/15 border border-orange-500/30 flex items-center justify-center text-orange-500 font-bold text-sm">
            B
          </div>
          <div>
            <h1 className="text-sm font-bold text-white tracking-tight leading-none">
              Expense Tracker
            </h1>
            <span className="text-[10px] text-orange-400 font-medium">Beniato Style</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Streak Badge (PRD 5.11) */}
          <div
            title="Стрік дотримання денного бюджету"
            className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-orange-500/10 border border-orange-500/30 text-orange-400 text-xs font-semibold"
          >
            <Flame className="w-3.5 h-3.5 fill-orange-500 text-orange-500 animate-pulse" />
            <span>{currentStreak} дн</span>
          </div>

          {/* Quick Add Button */}
          <button
            onClick={onOpenQuickAdd}
            className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold shadow-md shadow-orange-500/20 active:scale-95 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Додати</span>
          </button>

          {/* Lock App */}
          <button
            onClick={onLockApp}
            title="Заблокувати застосунок"
            className="p-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700 active:scale-95 transition-all"
          >
            <Lock className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Bottom Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-zinc-950/95 backdrop-blur-lg border-t border-zinc-800/80 px-2 py-1.5">
        <div className="max-w-md mx-auto flex items-center justify-around">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-col items-center justify-center py-1 px-3 rounded-xl transition-all ${
                  isActive
                    ? 'text-orange-500 font-semibold'
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                <div
                  className={`p-1 rounded-xl transition-all ${
                    isActive ? 'bg-orange-500/10 scale-110' : ''
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <span className="text-[10px] mt-0.5 tracking-tight">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
