import React, { useState, useEffect } from 'react';
import { Lock, ShieldAlert, KeyRound, AlertTriangle, Delete } from 'lucide-react';
import { hashPin, verifyPin } from '../lib/crypto';
import { clearAllData } from '../lib/db';

interface PinLockScreenProps {
  storedPinHash: string;
  onUnlocked: () => void;
  onPinCreated: (newHash: string) => void;
  onResetDatabase: () => void;
}

export const PinLockScreen: React.FC<PinLockScreenProps> = ({
  storedPinHash,
  onUnlocked,
  onPinCreated,
  onResetDatabase,
}) => {
  const isSetupMode = !storedPinHash || storedPinHash === '';
  const [pin, setPin] = useState<string>('');
  const [confirmPin, setConfirmPin] = useState<string>('');
  const [setupStep, setSetupStep] = useState<'create' | 'confirm'>('create');
  const [error, setError] = useState<string>('');
  const [isShaking, setIsShaking] = useState<boolean>(false);
  const [showForgotModal, setShowForgotModal] = useState<boolean>(false);

  useEffect(() => {
    // If length reached 4 digits in verification or confirm mode
    if (!isSetupMode && pin.length >= 4) {
      handleVerify(pin);
    }
  }, [pin]);

  const handleKeyPress = (digit: string) => {
    if (error) setError('');
    if (pin.length < 6) {
      setPin(prev => prev + digit);
    }
  };

  const handleDelete = () => {
    setPin(prev => prev.slice(0, -1));
  };

  const handleVerify = async (enteredPin: string) => {
    const isValid = await verifyPin(enteredPin, storedPinHash);
    if (isValid) {
      onUnlocked();
    } else {
      triggerError('Невірний PIN-код');
      setPin('');
    }
  };

  const handleSetupNext = async () => {
    if (pin.length < 4) {
      setError('PIN-код має містити щонайменше 4 цифри');
      return;
    }

    if (setupStep === 'create') {
      setSetupStep('confirm');
      setConfirmPin(pin);
      setPin('');
    } else {
      if (pin === confirmPin) {
        const hash = await hashPin(pin);
        onPinCreated(hash);
      } else {
        triggerError('PIN-коди не збігаються. Спробуйте ще раз.');
        setPin('');
        setConfirmPin('');
        setSetupStep('create');
      }
    }
  };

  const triggerError = (msg: string) => {
    setError(msg);
    setIsShaking(true);
    setTimeout(() => setIsShaking(false), 500);
  };

  const handleForgotPinReset = async () => {
    await clearAllData();
    setShowForgotModal(false);
    onResetDatabase();
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-between bg-zinc-950 p-6 text-zinc-100 select-none">
      {/* Top Banner */}
      <div className="flex flex-col items-center pt-8 text-center max-w-sm">
        <div className="w-16 h-16 rounded-2xl bg-orange-500/10 border border-orange-500/30 flex items-center justify-center mb-4 text-orange-500 shadow-lg shadow-orange-500/10">
          <Lock className="w-8 h-8" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-white mb-1">
          Expense Tracker <span className="text-orange-500">Beniato</span>
        </h1>
        <p className="text-xs text-zinc-400">
          {isSetupMode
            ? setupStep === 'create'
              ? 'Встановіть PIN-код для входу (4–6 цифр)'
              : 'Підтвердіть новий PIN-код'
            : 'Введіть PIN-код для розблокування'}
        </p>

        {/* Security boundary notice */}
        <div className="mt-3 px-3 py-1.5 rounded-lg bg-zinc-900/60 border border-zinc-800 flex items-center gap-2 text-[11px] text-zinc-400">
          <ShieldAlert className="w-3.5 h-3.5 text-orange-400 shrink-0" />
          <span>Локальний захист рівня пристрою (офлайн)</span>
        </div>
      </div>

      {/* PIN Dots */}
      <div className={`flex flex-col items-center my-auto ${isShaking ? 'animate-bounce' : ''}`}>
        <div className="flex gap-4 mb-3">
          {[0, 1, 2, 3, 4, 5].map((idx) => {
            const filled = idx < pin.length;
            return (
              <div
                key={idx}
                className={`w-4 h-4 rounded-full transition-all duration-200 border ${
                  filled
                    ? 'bg-orange-500 border-orange-400 scale-110 shadow-md shadow-orange-500/30'
                    : 'bg-zinc-800/80 border-zinc-700'
                }`}
              />
            );
          })}
        </div>

        {error && <p className="text-xs text-red-400 font-medium">{error}</p>}

        {isSetupMode && pin.length >= 4 && (
          <button
            onClick={handleSetupNext}
            className="mt-4 px-6 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold shadow-lg shadow-orange-500/20 active:scale-95 transition-all"
          >
            {setupStep === 'create' ? 'Далі' : 'Зберегти PIN'}
          </button>
        )}
      </div>

      {/* Keypad */}
      <div className="w-full max-w-xs mb-6">
        <div className="grid grid-cols-3 gap-4">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              onClick={() => handleKeyPress(digit)}
              className="h-16 rounded-2xl bg-zinc-900/80 border border-zinc-800 text-2xl font-semibold text-zinc-100 hover:border-orange-500/50 hover:bg-zinc-800/80 active:scale-95 transition-all flex items-center justify-center shadow-sm"
            >
              {digit}
            </button>
          ))}
          <div className="flex items-center justify-center">
            {!isSetupMode && (
              <button
                onClick={() => setShowForgotModal(true)}
                className="text-xs text-zinc-500 hover:text-orange-400 p-2 text-center transition-colors"
              >
                Забули PIN?
              </button>
            )}
          </div>
          <button
            onClick={() => handleKeyPress('0')}
            className="h-16 rounded-2xl bg-zinc-900/80 border border-zinc-800 text-2xl font-semibold text-zinc-100 hover:border-orange-500/50 hover:bg-zinc-800/80 active:scale-95 transition-all flex items-center justify-center shadow-sm"
          >
            0
          </button>
          <button
            onClick={handleDelete}
            className="h-16 rounded-2xl bg-zinc-900/80 border border-zinc-800 text-zinc-400 hover:text-white hover:border-orange-500/50 hover:bg-zinc-800/80 active:scale-95 transition-all flex items-center justify-center shadow-sm"
          >
            <Delete className="w-6 h-6" />
          </button>
        </div>
      </div>

      {/* Forgot PIN Modal */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-2xl bg-zinc-900 border border-zinc-800 p-6 shadow-2xl">
            <div className="w-12 h-12 rounded-xl bg-red-500/10 border border-red-500/30 text-red-500 flex items-center justify-center mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">Забули PIN-код?</h3>
            <p className="text-xs text-zinc-400 leading-relaxed mb-6">
              Усі ваші дані зберігаються виключно локально у вашому браузері. Обходу PIN-коду не існує для вашої безпеки.
              <br /><br />
              Скидання PIN-коду вимагає <strong>повного очищення локальної бази даних</strong>. Рекомендуємо переконатися, що у вас є резервна копія backup JSON.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowForgotModal(false)}
                className="flex-1 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-medium transition-colors"
              >
                Скасувати
              </button>
              <button
                onClick={handleForgotPinReset}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold shadow-lg shadow-red-600/20 transition-colors"
              >
                Очистити все
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
