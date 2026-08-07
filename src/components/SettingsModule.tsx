import React, { useState } from 'react';
import {
  Settings as SettingsIcon,
  Lock,
  Download,
  Upload,
  Bell,
  Trash2,
  Shield,
  Clock,
  Briefcase,
  AlertTriangle,
  CheckCircle,
  KeyRound
} from 'lucide-react';
import { DatabaseExport, UserSettings } from '../types';
import { clearAllData, getFullData, importDatabase, saveSettings } from '../lib/db';
import { hashPin } from '../lib/crypto';

interface SettingsModuleProps {
  settings: UserSettings;
  onUpdateSettings: (newSettings: UserSettings) => void;
  onRefreshData: () => void;
  onLockNow: () => void;
}

export const SettingsModule: React.FC<SettingsModuleProps> = ({
  settings,
  onUpdateSettings,
  onRefreshData,
  onLockNow,
}) => {
  const [showPinModal, setShowPinModal] = useState<boolean>(false);
  const [newPin, setNewPin] = useState<string>('');
  const [confirmPin, setConfirmPin] = useState<string>('');
  const [pinError, setPinError] = useState<string>('');

  const [showImportModal, setShowImportModal] = useState<boolean>(false);
  const [importData, setImportData] = useState<DatabaseExport | null>(null);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');

  const [showResetModal, setShowResetModal] = useState<boolean>(false);

  // Backup Export
  const handleExportBackup = async () => {
    const fullData = await getFullData();
    const exportObj: DatabaseExport = {
      app: 'ExpenseTrackerBeniato',
      version: 1,
      exportDate: new Date().toISOString(),
      data: fullData
    };

    const jsonStr = JSON.stringify(exportObj, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `beniato-expense-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);

    // Update last backup date
    onUpdateSettings({ ...settings, lastBackupDate: new Date().toISOString() });
  };

  // Backup Import File Handler
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (parsed.data && parsed.data.transactions) {
          setImportData(parsed);
          setShowImportModal(true);
        } else {
          alert('Помилка: Некоректний формат JSON файлу.');
        }
      } catch (err) {
        alert('Помилка при читанні файлу backup.');
      }
    };
    reader.readAsText(file);
  };

  const handleConfirmImport = async () => {
    if (!importData) return;
    await importDatabase(importData, importMode);
    setShowImportModal(false);
    onRefreshData();
    alert('Дані успішно імпортовано!');
  };

  // Change PIN handler
  const handleChangePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPin.length < 4) {
      setPinError('PIN має бути від 4 до 6 цифр');
      return;
    }
    if (newPin !== confirmPin) {
      setPinError('PIN-коди не збігаються');
      return;
    }

    const hashed = await hashPin(newPin);
    onUpdateSettings({ ...settings, pinHash: hashed });
    setShowPinModal(false);
    setNewPin('');
    setConfirmPin('');
    setPinError('');
    alert('Новий PIN-код встановлено!');
  };

  // Toggle Notifications
  const handleToggleNotifications = async () => {
    if (!settings.enableNotifications && 'Notification' in window) {
      const perm = await Notification.requestPermission();
      if (perm === 'granted') {
        onUpdateSettings({ ...settings, enableNotifications: true });
      } else {
        alert('Дозвіл на сповіщення відхилено у браузері.');
      }
    } else {
      onUpdateSettings({ ...settings, enableNotifications: !settings.enableNotifications });
    }
  };

  const handleFullReset = async () => {
    await clearAllData();
    setShowResetModal(false);
    onRefreshData();
    alert('Базу даних повністю очищено та скинуто!');
  };

  return (
    <div className="space-y-6 pb-20 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <SettingsIcon className="w-6 h-6 text-orange-500" />
            Налаштування та Безпека
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Управління PIN-кодом, резервними копіями та параметрами PWA
          </p>
        </div>

        <button
          onClick={onLockNow}
          className="px-3.5 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-semibold text-orange-400 hover:border-orange-500/50"
        >
          Заблокувати зараз
        </button>
      </div>

      {/* Security & Lock Settings (PRD 3) */}
      <div className="glass-card rounded-3xl p-5 border border-zinc-800 space-y-4">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <Shield className="w-4 h-4 text-orange-500" />
          Авторизація та Захист (PIN)
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            onClick={() => setShowPinModal(true)}
            className="p-3.5 rounded-2xl bg-zinc-950 border border-zinc-800 hover:border-orange-500/50 text-left transition-all flex items-center justify-between"
          >
            <div>
              <span className="text-xs font-bold text-white block">Змінити PIN-код</span>
              <span className="text-[10px] text-zinc-400">
                {settings.pinHash ? 'PIN-код встановлено' : 'PIN-код відсутній'}
              </span>
            </div>
            <KeyRound className="w-5 h-5 text-orange-500" />
          </button>

          <div className="p-3.5 rounded-2xl bg-zinc-950 border border-zinc-800">
            <label className="text-xs font-bold text-white block mb-1">
              Таймаут автоматичного блокування
            </label>
            <select
              value={settings.lockTimeoutMinutes}
              onChange={e =>
                onUpdateSettings({ ...settings, lockTimeoutMinutes: parseInt(e.target.value) })
              }
              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs text-white"
            >
              <option value={0}>Негайно при згортанні</option>
              <option value={1}>Через 1 хвилину</option>
              <option value={5}>Через 5 хвилин</option>
              <option value={15}>Через 15 хвилин</option>
              <option value={-1}>Вимкнено</option>
            </select>
          </div>
        </div>

        <div className="text-[11px] text-zinc-500 bg-zinc-950/60 p-3 rounded-2xl border border-zinc-800/80 leading-relaxed">
          🔒 <strong>Безпека:</strong> Усі дані та хеш PIN-коду (SHA-256) зберігаються виключно в IndexedDB вашого браузера. Застосунок є повністю офлайновим.
        </div>
      </div>

      {/* Backup & Restore (PRD 5.7) */}
      <div className="glass-card rounded-3xl p-5 border border-zinc-800 space-y-4">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <Download className="w-4 h-4 text-orange-500" />
          Резервне копіювання (Backup JSON)
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            onClick={handleExportBackup}
            className="p-3.5 rounded-2xl bg-orange-500/10 border border-orange-500/30 hover:bg-orange-500/20 text-orange-400 text-xs font-bold flex items-center justify-center gap-2 transition-all shadow-sm"
          >
            <Download className="w-4 h-4" />
            Завантажити backup (.json)
          </button>

          <label className="p-3.5 rounded-2xl bg-zinc-950 border border-zinc-800 hover:border-zinc-700 text-zinc-300 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-all">
            <Upload className="w-4 h-4 text-orange-400" />
            Імпортувати backup (.json)
            <input type="file" accept=".json" onChange={handleFileChange} className="hidden" />
          </label>
        </div>

        {settings.lastBackupDate && (
          <p className="text-[11px] text-zinc-400">
            Останнє створення копії: {new Date(settings.lastBackupDate).toLocaleString('uk-UA')}
          </p>
        )}
      </div>

      {/* Local Push Notifications (PRD 5.14) */}
      <div className="glass-card rounded-3xl p-5 border border-zinc-800 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-orange-500" />
            <div>
              <h3 className="text-sm font-bold text-white">Локальні нагадування</h3>
              <p className="text-xs text-zinc-400">Вечірній запис витрат та попередження лімітів</p>
            </div>
          </div>

          <button
            onClick={handleToggleNotifications}
            className={`w-12 h-6 rounded-full transition-colors relative p-0.5 ${
              settings.enableNotifications ? 'bg-orange-500' : 'bg-zinc-800'
            }`}
          >
            <div
              className={`w-5 h-5 rounded-full bg-white transition-transform ${
                settings.enableNotifications ? 'translate-x-6' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Reset Database */}
      <div className="glass-card rounded-3xl p-5 border border-red-500/30 bg-red-950/10 space-y-3">
        <h3 className="text-sm font-bold text-red-400 flex items-center gap-2">
          <Trash2 className="w-4 h-4" />
          Скидання бази даних
        </h3>
        <p className="text-xs text-zinc-400">
          Видаляє всі записані транзакції, категорії та налаштування локально.
        </p>

        <button
          onClick={() => setShowResetModal(true)}
          className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition-all"
        >
          Очистити всі дані
        </button>
      </div>

      {/* PIN Change Modal */}
      {showPinModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-3xl bg-zinc-900 border border-zinc-800 p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-white mb-4">Встановити новий PIN</h3>

            <form onSubmit={handleChangePinSubmit} className="space-y-4">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Новий PIN (4–6 цифр)</label>
                <input
                  type="password"
                  maxLength={6}
                  value={newPin}
                  onChange={e => setNewPin(e.target.value)}
                  required
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white focus:border-orange-500 tracking-widest text-center"
                />
              </div>

              <div>
                <label className="block text-xs text-zinc-400 mb-1">Підтвердіть новий PIN</label>
                <input
                  type="password"
                  maxLength={6}
                  value={confirmPin}
                  onChange={e => setConfirmPin(e.target.value)}
                  required
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white focus:border-orange-500 tracking-widest text-center"
                />
              </div>

              {pinError && <p className="text-xs text-red-400">{pinError}</p>}

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPinModal(false)}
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

      {/* Import Choice Modal */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-3xl bg-zinc-900 border border-zinc-800 p-6 shadow-2xl space-y-4">
            <h3 className="text-lg font-bold text-white">Імпорт резервної копії</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Оберіть спосіб імпорту для збереження або перезапису існуючих даних:
            </p>

            <div className="space-y-2">
              <label className="flex items-center gap-3 p-3 rounded-2xl bg-zinc-950 border border-zinc-800 cursor-pointer">
                <input
                  type="radio"
                  name="importMode"
                  checked={importMode === 'merge'}
                  onChange={() => setImportMode('merge')}
                  className="accent-orange-500"
                />
                <div>
                  <span className="text-xs font-bold text-white block">Злиття даних (Merge)</span>
                  <span className="text-[10px] text-zinc-500">Додати нові записи без видалення існуючих</span>
                </div>
              </label>

              <label className="flex items-center gap-3 p-3 rounded-2xl bg-zinc-950 border border-zinc-800 cursor-pointer">
                <input
                  type="radio"
                  name="importMode"
                  checked={importMode === 'replace'}
                  onChange={() => setImportMode('replace')}
                  className="accent-orange-500"
                />
                <div>
                  <span className="text-xs font-bold text-red-400 block">Повна заміна (Replace)</span>
                  <span className="text-[10px] text-zinc-500">Очистити поточну базу й завантажити з файлу</span>
                </div>
              </label>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setShowImportModal(false)}
                className="flex-1 py-2 rounded-xl bg-zinc-800 text-zinc-300 text-xs font-semibold"
              >
                Скасувати
              </button>
              <button
                onClick={handleConfirmImport}
                className="flex-1 py-2 rounded-xl bg-orange-500 text-white text-xs font-bold shadow-md shadow-orange-500/20"
              >
                Імпортувати
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset Confirmation Modal */}
      {showResetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-3xl bg-zinc-900 border border-zinc-800 p-6 shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-xl bg-red-500/20 text-red-500 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white">Ви дійсно хочете видалити всі дані?</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Цю дію неможливо скасувати. Усі ваші транзакції, wishlist та параметри будуть безповоротно очищені.
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setShowResetModal(false)}
                className="flex-1 py-2.5 rounded-xl bg-zinc-800 text-zinc-300 text-xs font-semibold"
              >
                Скасувати
              </button>
              <button
                onClick={handleFullReset}
                className="flex-1 py-2.5 rounded-xl bg-red-600 text-white text-xs font-bold shadow-md shadow-red-600/20"
              >
                Так, очистити
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
