import {
  Category,
  DatabaseExport,
  DatabaseSchema,
  PlannedPurchase,
  RecurringRule,
  Transaction,
  UserSettings
} from '../types';

const DB_NAME = 'BeniatoExpenseDB';
const DB_VERSION = 1;

export const DEFAULT_SETTINGS: UserSettings = {
  pinHash: '', // Empty means user hasn't created a PIN yet
  currency: 'UAH',
  lockTimeoutMinutes: 5,
  theme: 'beniato-dark',
  monthlySalary: 45000,
  workingDaysInMonth: 21,
  workingHoursPerDay: 8,
  loggedWorkedHoursMonth: 0,
  overtimeMultiplier: 1.5,
  amortizationRatePerKm: 5.0,
  defaultAmortizationTimeCompensation: true,
  vehicleValue: 200000,
  vehicleResourceKm: 250000,
  vehicleStartWearKm: 10,
  vehicleFuelConsumption: 9.0,
  vehicleColdKm: 3,
  vehicleColdCoeff: 1.5,
  vehicleGasPrice: 58.0,
  vehicleFuelPrice: 58.0,
  vehicleRiskCoeff: 1.5,
  enableNotifications: false,
  eveningReminderTime: '21:00',
  currentStreak: 0,
  bestStreak: 0
};

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'cat_food', name: 'Їжа та продукти', icon: '🍔', color: '#10B981', monthlyLimit: 0, isEssential: false, type: 'expense' },
  { id: 'cat_housing', name: 'Житло та комуналка', icon: '🏠', color: '#3B82F6', monthlyLimit: 0, isEssential: false, type: 'expense' },
  { id: 'cat_transport', name: 'Транспорт та авто', icon: '🚌', color: '#6366F1', monthlyLimit: 0, isEssential: false, type: 'expense' },
  { id: 'cat_health', name: 'Здоров’я та ліки', icon: '💊', color: '#EC4899', monthlyLimit: 0, isEssential: false, type: 'expense' },
  { id: 'cat_alcohol', name: 'Алкоголь та відпочинок', icon: '🍷', color: '#8B5CF6', monthlyLimit: 0, isEssential: false, type: 'expense' },
  { id: 'cat_coffee', name: 'Кава & Перекуси', icon: '☕', color: '#FF7A1A', monthlyLimit: 0, isEssential: false, type: 'expense' },
  { id: 'cat_entertainment', name: 'Розваги & Хобі', icon: '🎬', color: '#F59E0B', monthlyLimit: 0, isEssential: false, type: 'expense' },
  { id: 'cat_shopping', name: 'Покупки та одяг', icon: '🛍️', color: '#EC4899', monthlyLimit: 0, isEssential: false, type: 'expense' },
  { id: 'cat_impulse', name: 'Дрібні / Імпульсивні', icon: '💸', color: '#EF4444', monthlyLimit: 0, isEssential: false, type: 'expense' },
  { id: 'cat_subs', name: 'Передплати & Сервіси', icon: '📦', color: '#8B5CF6', monthlyLimit: 0, isEssential: false, type: 'expense' },
  { id: 'cat_salary', name: 'Основна зарплата', icon: '💼', color: '#10B981', monthlyLimit: 0, isEssential: false, type: 'income' },
  { id: 'cat_freelance', name: 'Додатковий дохід', icon: '💵', color: '#34D399', monthlyLimit: 0, isEssential: false, type: 'income' },
  { id: 'cat_other', name: 'Інші витрати', icon: '📁', color: '#6B7280', monthlyLimit: 0, isEssential: false, type: 'expense' }
];

export const DEFAULT_WISHLIST: PlannedPurchase[] = [
  {
    id: 'wish_1',
    title: 'Ергономічне крісло',
    amount: 9500,
    priority: 'high',
    categoryId: 'cat_housing',
    note: 'Для зручної роботи за комп’ютером',
    convertedToTransaction: false,
    createdAt: new Date().toISOString()
  }
];

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => reject(request.error);

    request.onsuccess = () => resolve(request.result);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;

      if (!db.objectStoreNames.contains('transactions')) {
        db.createObjectStore('transactions', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('categories')) {
        db.createObjectStore('categories', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('recurringRules')) {
        db.createObjectStore('recurringRules', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('plannedPurchases')) {
        db.createObjectStore('plannedPurchases', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('settings')) {
        db.createObjectStore('settings', { keyPath: 'key' });
      }
    };
  });
}

/**
 * Initialize DB with seed defaults if empty
 */
export async function initDatabase(): Promise<void> {
  const db = await openDB();

  // Check if categories exist
  const catTx = db.transaction('categories', 'readonly');
  const catStore = catTx.objectStore('categories');
  const catCount = await new Promise<number>((res) => {
    const req = catStore.count();
    req.onsuccess = () => res(req.result);
  });

  if (catCount === 0) {
    const writeTx = db.transaction(['categories', 'plannedPurchases', 'settings', 'transactions'], 'readwrite');

    // Seed categories
    const categoryStore = writeTx.objectStore('categories');
    DEFAULT_CATEGORIES.forEach(cat => categoryStore.put(cat));

    // Seed wishlist
    const wishStore = writeTx.objectStore('plannedPurchases');
    DEFAULT_WISHLIST.forEach(w => wishStore.put(w));

    // Seed settings
    const settingsStore = writeTx.objectStore('settings');
    settingsStore.put({ key: 'user_settings', ...DEFAULT_SETTINGS });

    // Seed initial transactions for current month demonstration
    const txStore = writeTx.objectStore('transactions');
    const now = new Date();
    const isoNow = now.toISOString();
    const todayYMD = isoNow.split('T')[0];

    const initialTx: Transaction[] = [
      {
        id: 'tx_init_1',
        amount: 45000,
        currency: 'UAH',
        type: 'income',
        categoryId: 'cat_salary',
        tags: ['зарплата', 'оклад'],
        note: 'Аванс та основна частина',
        date: `${todayYMD}T09:00`,
        createdAt: isoNow
      },
      {
        id: 'tx_init_2',
        amount: 1250,
        currency: 'UAH',
        type: 'expense',
        categoryId: 'cat_food',
        tags: ['продукти', 'тиждень'],
        note: 'Закупівля продуктів у Сільпо',
        date: `${todayYMD}T12:30`,
        createdAt: isoNow
      },
      {
        id: 'tx_init_3',
        amount: 180,
        currency: 'UAH',
        type: 'expense',
        categoryId: 'cat_coffee',
        tags: ['кава', 'імпульсивна_покупка'],
        note: 'Капучино та круасан',
        date: `${todayYMD}T15:10`,
        createdAt: isoNow
      },
      {
        id: 'tx_init_4',
        amount: 320,
        currency: 'UAH',
        type: 'expense',
        categoryId: 'cat_impulse',
        tags: ['непотрібне', 'імпульсивне'],
        note: 'Сувенірний дріб’язок',
        date: `${todayYMD}T18:20`,
        createdAt: isoNow
      }
    ];

    initialTx.forEach(t => txStore.put(t));
  }
}

/**
 * Load full database schema
 */
export async function getFullData(): Promise<DatabaseSchema> {
  const db = await openDB();

  const getAll = <T>(storeName: string): Promise<T[]> => {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result as T[]);
      req.onerror = () => reject(req.error);
    });
  };

  const transactions = await getAll<Transaction>('transactions');
  const categories = await getAll<Category>('categories');
  const recurringRules = await getAll<RecurringRule>('recurringRules');
  const plannedPurchases = await getAll<PlannedPurchase>('plannedPurchases');

  // Load settings
  const settingsObj = await new Promise<{ key: string } & UserSettings>((resolve) => {
    const tx = db.transaction('settings', 'readonly');
    const store = tx.objectStore('settings');
    const req = store.get('user_settings');
    req.onsuccess = () => resolve(req.result || { key: 'user_settings', ...DEFAULT_SETTINGS });
    req.onerror = () => resolve({ key: 'user_settings', ...DEFAULT_SETTINGS });
  });

  const { key, ...settings } = settingsObj;

  return {
    transactions,
    categories,
    recurringRules,
    plannedPurchases,
    settings
  };
}

/**
 * Save / Update Settings
 */
export async function saveSettings(settings: UserSettings): Promise<void> {
  const db = await openDB();
  const tx = db.transaction('settings', 'readwrite');
  const store = tx.objectStore('settings');
  store.put({ key: 'user_settings', ...settings });
}

/**
 * Add or Update Transaction
 */
export async function saveTransaction(transaction: Transaction): Promise<void> {
  const db = await openDB();
  const tx = db.transaction('transactions', 'readwrite');
  const store = tx.objectStore('transactions');
  store.put(transaction);
}

/**
 * Delete Transaction
 */
export async function deleteTransaction(id: string): Promise<void> {
  const db = await openDB();
  const tx = db.transaction('transactions', 'readwrite');
  const store = tx.objectStore('transactions');
  store.delete(id);
}

/**
 * Category CRUD
 */
export async function saveCategory(category: Category): Promise<void> {
  const db = await openDB();
  const tx = db.transaction('categories', 'readwrite');
  const store = tx.objectStore('categories');
  store.put(category);
}

export async function deleteCategory(id: string): Promise<void> {
  const db = await openDB();
  const tx = db.transaction('categories', 'readwrite');
  const store = tx.objectStore('categories');
  store.delete(id);
}

/**
 * Planned Purchase CRUD
 */
export async function savePlannedPurchase(item: PlannedPurchase): Promise<void> {
  const db = await openDB();
  const tx = db.transaction('plannedPurchases', 'readwrite');
  const store = tx.objectStore('plannedPurchases');
  store.put(item);
}

export async function deletePlannedPurchase(id: string): Promise<void> {
  const db = await openDB();
  const tx = db.transaction('plannedPurchases', 'readwrite');
  const store = tx.objectStore('plannedPurchases');
  store.delete(id);
}

/**
 * Recurring Rule CRUD
 */
export async function saveRecurringRule(rule: RecurringRule): Promise<void> {
  const db = await openDB();
  const tx = db.transaction('recurringRules', 'readwrite');
  const store = tx.objectStore('recurringRules');
  store.put(rule);
}

export async function deleteRecurringRule(id: string): Promise<void> {
  const db = await openDB();
  const tx = db.transaction('recurringRules', 'readwrite');
  const store = tx.objectStore('recurringRules');
  store.delete(id);
}

/**
 * Full Database Import (Merge or Replace)
 */
export async function importDatabase(
  importData: DatabaseExport,
  mode: 'replace' | 'merge'
): Promise<void> {
  const db = await openDB();

  if (mode === 'replace') {
    const stores = ['transactions', 'categories', 'recurringRules', 'plannedPurchases'];
    const clearTx = db.transaction(stores, 'readwrite');
    stores.forEach(s => clearTx.objectStore(s).clear());
  }

  const writeTx = db.transaction(
    ['transactions', 'categories', 'recurringRules', 'plannedPurchases', 'settings'],
    'readwrite'
  );

  const txStore = writeTx.objectStore('transactions');
  const catStore = writeTx.objectStore('categories');
  const recStore = writeTx.objectStore('recurringRules');
  const wishStore = writeTx.objectStore('plannedPurchases');
  const setStore = writeTx.objectStore('settings');

  importData.data.transactions?.forEach(t => txStore.put(t));
  importData.data.categories?.forEach(c => catStore.put(c));
  importData.data.recurringRules?.forEach(r => recStore.put(r));
  importData.data.plannedPurchases?.forEach(p => wishStore.put(p));

  if (importData.data.settings) {
    setStore.put({ key: 'user_settings', ...importData.data.settings });
  }
}

/**
 * Full Database Reset (Clears all data and populates clean default categories without demo transactions)
 */
export async function clearAllData(): Promise<void> {
  const db = await openDB();
  const stores = ['transactions', 'categories', 'recurringRules', 'plannedPurchases', 'settings'];
  const clearTx = db.transaction(stores, 'readwrite');
  stores.forEach(s => clearTx.objectStore(s).clear());

  await new Promise<void>((resolve) => {
    clearTx.oncomplete = () => resolve();
  });

  // Re-populate ONLY clean default categories & clean settings, NO demo transactions or wishlist items
  const writeTx = db.transaction(['categories', 'settings'], 'readwrite');
  const categoryStore = writeTx.objectStore('categories');
  DEFAULT_CATEGORIES.forEach(cat => categoryStore.put(cat));

  const settingsStore = writeTx.objectStore('settings');
  settingsStore.put({ key: 'user_settings', ...DEFAULT_SETTINGS, pinHash: '', currentStreak: 0, bestStreak: 0 });

  return new Promise<void>((resolve) => {
    writeTx.oncomplete = () => resolve();
  });
}
