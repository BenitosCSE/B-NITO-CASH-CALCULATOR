/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  Category,
  DatePeriod,
  PlannedPurchase,
  RecurringRule,
  Transaction,
  UserSettings
} from './types';
import {
  deleteCategory,
  deletePlannedPurchase,
  deleteTransaction,
  getFullData,
  initDatabase,
  saveCategory,
  savePlannedPurchase,
  saveSettings,
  saveTransaction
} from './lib/db';
import { updateBudgetStreak } from './lib/calculations';
import { PinLockScreen } from './components/PinLockScreen';
import { ActiveTab, Navbar } from './components/Navbar';
import { Dashboard } from './components/Dashboard';
import { TransactionModal } from './components/TransactionModal';
import { BudgetModule } from './components/BudgetModule';
import { AnalyticsModule } from './components/AnalyticsModule';
import { WishlistModule } from './components/WishlistModule';
import { CategoriesModule } from './components/CategoriesModule';
import { SettingsModule } from './components/SettingsModule';
import { ExportReportModal } from './components/ExportReportModal';

export default function App() {
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isLocked, setIsLocked] = useState<boolean>(true);

  // Core database state
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [plannedPurchases, setPlannedPurchases] = useState<PlannedPurchase[]>([]);
  const [recurringRules, setRecurringRules] = useState<RecurringRule[]>([]);
  const [settings, setSettings] = useState<UserSettings>({
    pinHash: '',
    currency: 'UAH',
    lockTimeoutMinutes: 5,
    theme: 'beniato-dark',
    monthlySalary: 45000,
    workingDaysInMonth: 21,
    workingHoursPerDay: 8,
    enableNotifications: false,
    currentStreak: 0,
    bestStreak: 0
  });

  // Navigation & Modals state
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  // Export report modal
  const [isReportModalOpen, setIsReportModalOpen] = useState<boolean>(false);
  const [reportPeriod, setReportPeriod] = useState<DatePeriod>('month');
  const [reportStart, setReportStart] = useState<string>('');
  const [reportEnd, setReportEnd] = useState<string>('');

  // Initial Data Load
  const refreshAppData = useCallback(async () => {
    try {
      await initDatabase();
      const data = await getFullData();
      setTransactions(data.transactions);
      setCategories(data.categories);
      setPlannedPurchases(data.plannedPurchases);
      setRecurringRules(data.recurringRules);
      setSettings(data.settings);

      // Lock status logic: If no pin set, unlock immediately for setup
      if (!data.settings.pinHash) {
        setIsLocked(false);
      }

      // Calculate streak
      const streakInfo = updateBudgetStreak(data.transactions, data.settings, data.categories);
      if (
        streakInfo.currentStreak !== data.settings.currentStreak ||
        streakInfo.bestStreak !== data.settings.bestStreak
      ) {
        const updatedSet = {
          ...data.settings,
          currentStreak: streakInfo.currentStreak,
          bestStreak: streakInfo.bestStreak
        };
        await saveSettings(updatedSet);
        setSettings(updatedSet);
      }
    } catch (err) {
      console.error('Failed to load DB:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAppData();
  }, [refreshAppData]);

  // Lock on visibility hidden / timeout logic
  useEffect(() => {
    let timeoutId: NodeJS.Timeout;

    const handleVisibilityChange = () => {
      if (document.hidden && settings.pinHash && settings.lockTimeoutMinutes >= 0) {
        if (settings.lockTimeoutMinutes === 0) {
          setIsLocked(true);
        } else {
          timeoutId = setTimeout(() => {
            setIsLocked(true);
          }, settings.lockTimeoutMinutes * 60 * 1000);
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [settings]);

  // Register PWA Service Worker
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(err => {
        console.log('ServiceWorker registration error:', err);
      });
    }
  }, []);

  // Handlers
  const handleSaveTransaction = async (tx: Transaction) => {
    await saveTransaction(tx);
    await refreshAppData();
  };

  const handleDeleteTransaction = async (id: string) => {
    await deleteTransaction(id);
    await refreshAppData();
  };

  const handleSaveCategory = async (cat: Category) => {
    await saveCategory(cat);
    await refreshAppData();
  };

  const handleDeleteCategory = async (id: string) => {
    await deleteCategory(id);
    await refreshAppData();
  };

  const handleSavePlannedPurchase = async (item: PlannedPurchase) => {
    await savePlannedPurchase(item);
    await refreshAppData();
  };

  const handleDeletePlannedPurchase = async (id: string) => {
    await deletePlannedPurchase(id);
    await refreshAppData();
  };

  const handleConvertToTransaction = async (item: PlannedPurchase) => {
    // 1-click conversion to actual transaction
    const tx: Transaction = {
      id: `tx_${Date.now()}_converted`,
      amount: item.amount,
      currency: settings.currency || 'UAH',
      type: 'expense',
      categoryId: item.categoryId || categories[0]?.id || '',
      tags: ['wishlist', 'куплено'],
      note: `Куплено з Wishlist: ${item.title}`,
      date: new Date().toISOString().slice(0, 16),
      createdAt: new Date().toISOString()
    };

    await saveTransaction(tx);
    await savePlannedPurchase({ ...item, convertedToTransaction: true });
    await refreshAppData();
  };

  const handleSaveSettings = async (newSettings: UserSettings) => {
    await saveSettings(newSettings);
    setSettings(newSettings);
  };

  const handleOpenReportExportModal = (period: DatePeriod, startDate?: string, endDate?: string) => {
    setReportPeriod(period);
    setReportStart(startDate || '');
    setReportEnd(endDate || '');
    setIsReportModalOpen(true);
  };

  if (isLoading) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-zinc-950 text-orange-500">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs font-bold text-zinc-400">Завантаження Expense Tracker...</span>
        </div>
      </div>
    );
  }

  // Show Lock Screen
  if (isLocked) {
    return (
      <PinLockScreen
        storedPinHash={settings.pinHash}
        onUnlocked={() => setIsLocked(false)}
        onPinCreated={async (newHash) => {
          const updated = { ...settings, pinHash: newHash };
          await saveSettings(updated);
          setSettings(updated);
          setIsLocked(false);
        }}
        onResetDatabase={refreshAppData}
      />
    );
  }

  // Monthly free allowance for Wishlist
  const now = new Date();
  const currentMonthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const essentialCategories = categories.filter(c => c.type === 'expense' && c.isEssential);
  const fixedEssentialLimits = essentialCategories.reduce((sum, c) => sum + (c.monthlyLimit || 0), 0);
  
  const essentialCatIds = new Set(essentialCategories.map(c => c.id));
  const monthEssentialSpent = transactions
    .filter(t => t.type === 'expense' && t.date.startsWith(currentMonthStr) && essentialCatIds.has(t.categoryId))
    .reduce((sum, t) => sum + t.amount, 0);

  // Plan: Salary - Fixed Essential Category Limits
  // Fact: Salary - Actual Spent on Essential Categories
  const monthlyFreeAllowance = Math.max(0, settings.monthlySalary - fixedEssentialLimits);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col font-sans">
      {/* Top and Bottom Navigation Bars */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenQuickAdd={() => {
          setEditingTx(null);
          setIsAddModalOpen(true);
        }}
        onLockApp={() => setIsLocked(true)}
        currentStreak={settings.currentStreak || 0}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-2xl w-full mx-auto p-4 sm:p-6">
        {activeTab === 'dashboard' && (
          <Dashboard
            transactions={transactions}
            categories={categories}
            settings={settings}
            plannedPurchases={plannedPurchases}
            onOpenAddModal={() => {
              setEditingTx(null);
              setIsAddModalOpen(true);
            }}
            onEditTransaction={(tx) => {
              setEditingTx(tx);
              setIsAddModalOpen(true);
            }}
            onDeleteTransaction={handleDeleteTransaction}
            onNavigateToTab={(tab) => setActiveTab(tab as ActiveTab)}
            onSaveSettings={handleSaveSettings}
            onSavePlannedPurchase={handleSavePlannedPurchase}
            onDeletePlannedPurchase={handleDeletePlannedPurchase}
            onConvertToTransaction={handleConvertToTransaction}
          />
        )}

        {activeTab === 'budget' && (
          <BudgetModule
            settings={settings}
            onSaveSettings={handleSaveSettings}
            categories={categories}
            transactions={transactions}
            onOpenAddModal={() => {
              setEditingTx(null);
              setIsAddModalOpen(true);
            }}
          />
        )}

        {activeTab === 'analytics' && (
          <AnalyticsModule
            transactions={transactions}
            categories={categories}
            settings={settings}
            plannedPurchases={plannedPurchases}
            onOpenReportExportModal={handleOpenReportExportModal}
          />
        )}

        {activeTab === 'wishlist' && (
          <WishlistModule
            plannedPurchases={plannedPurchases}
            categories={categories}
            settings={settings}
            monthlyFreeAllowance={monthlyFreeAllowance}
            onSaveWishlistItem={handleSavePlannedPurchase}
            onDeleteWishlistItem={handleDeletePlannedPurchase}
            onConvertToTransaction={handleConvertToTransaction}
            onSaveCategory={handleSaveCategory}
          />
        )}

        {activeTab === 'settings' && (
          <div className="space-y-8">
            <SettingsModule
              settings={settings}
              onUpdateSettings={handleSaveSettings}
              onRefreshData={refreshAppData}
              onLockNow={() => setIsLocked(true)}
            />

            {/* Embedded Category Management */}
            <div className="pt-6 border-t border-zinc-800">
              <CategoriesModule
                categories={categories}
                onSaveCategory={handleSaveCategory}
                onDeleteCategory={handleDeleteCategory}
              />
            </div>
          </div>
        )}
      </main>

      {/* Transaction Entry/Edit Modal */}
      <TransactionModal
        isOpen={isAddModalOpen}
        onClose={() => {
          setIsAddModalOpen(false);
          setEditingTx(null);
        }}
        onSave={handleSaveTransaction}
        categories={categories}
        settings={settings}
        editingTransaction={editingTx}
        onSaveCategory={handleSaveCategory}
      />

      {/* Export Printable Report Modal */}
      <ExportReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        period={reportPeriod}
        startDate={reportStart}
        endDate={reportEnd}
        transactions={transactions}
        categories={categories}
        settings={settings}
      />
    </div>
  );
}
