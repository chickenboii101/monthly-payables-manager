import React, { useState, useMemo, useEffect, useRef } from 'react';
import SummaryCards from './components/SummaryCards';
import PayableTable from './components/PayableTable';
import PayableModal from './components/PayableModal';
import MarkPaidModal from './components/MarkPaidModal';
import ReceiptPreview from './components/ReceiptPreview';
import CurrencySettingsModal from './components/CurrencySettingsModal';
import {
  exportPayablesBackup,
  getSavedCurrency,
  importPayablesBackup,
  saveCurrency,
} from './backupUtils';
import { usePayables } from './db';
import './index.css';

const THEME_KEY = 'monthly_payables_theme';

const getSavedTheme = () => {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'night' || saved === 'day' || saved === 'system') return saved;
    return 'night';
  } catch {
    return 'night';
  }
};

const getSystemTheme = () => {
  if (typeof window === 'undefined' || !window.matchMedia) return 'night';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'night' : 'day';
};

const toMonthKey = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
};

const shiftMonthKey = (monthKey, delta) => {
  const [y, m] = monthKey.split('-').map(Number);
  return toMonthKey(new Date(y, m - 1 + delta, 1));
};

const shiftDueDateToMonth = (dueDate, targetMonthKey) => {
  const day = dueDate && dueDate.length >= 10 ? dueDate.slice(8, 10) : '01';
  const [y, m] = targetMonthKey.split('-').map(Number);
  const lastDay = new Date(y, m, 0).getDate();
  const safeDay = String(Math.min(Number(day) || 1, lastDay)).padStart(2, '0');
  return `${targetMonthKey}-${safeDay}`;
};

const isRecurringActiveInMonth = (item, monthKey) => {
  if (!item.isRecurring) return false;
  if (item.recurringEndMonth && monthKey >= item.recurringEndMonth) return false;
  return true;
};

const matchesExistingInMonth = (candidate, existingItem) => {
  if (
    candidate.recurringId &&
    existingItem.recurringId &&
    candidate.recurringId === existingItem.recurringId
  ) {
    return true;
  }
  const a = (candidate.name || '').trim().toLowerCase();
  const b = (existingItem.name || '').trim().toLowerCase();
  const catA = (candidate.category || '').trim().toLowerCase();
  const catB = (existingItem.category || '').trim().toLowerCase();
  return Boolean(a) && a === b && catA === catB;
};

const isWithinOneWeekOfMonthEnd = (monthKey, now = new Date()) => {
  const [y, m] = monthKey.split('-').map(Number);
  const currentMonthKey = toMonthKey(now);

  if (monthKey < currentMonthKey) return true;
  if (monthKey > currentMonthKey) return false;

  const lastDayOfMonth = new Date(y, m, 0).getDate();
  const triggerDay = Math.max(1, lastDayOfMonth - 7);
  return now.getDate() >= triggerDay;
};

const App = () => {
  const [selectedMonth, setSelectedMonth] = useState(() => toMonthKey(new Date()));
  const [editingPayable, setEditingPayable] = useState(null);
  const [showPayableModal, setShowPayableModal] = useState(false);
  const [payingPayable, setPayingPayable] = useState(null);
  const [previewPayable, setPreviewPayable] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const [currencyCode, setCurrencyCode] = useState(() => getSavedCurrency().code);
  const [themeMode, setThemeMode] = useState(getSavedTheme);
  const [systemTheme, setSystemTheme] = useState(getSystemTheme);
  const [notice, setNotice] = useState('');
  const [stoppingItem, setStoppingItem] = useState(null);
  const [stopFromMonth, setStopFromMonth] = useState('');

  const [payables, setPayables] = usePayables();
  const autoRunKeyRef = useRef('');

  useEffect(() => {
    document.title = 'Monthly Payables Manager';
  }, []);

  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => setSystemTheme(media.matches ? 'night' : 'day');
    onChange();
    media.addEventListener?.('change', onChange);
    return () => media.removeEventListener?.('change', onChange);
  }, []);

  const activeTheme = themeMode === 'system' ? systemTheme : themeMode;
  const isDay = activeTheme === 'day';

  useEffect(() => {
    document.documentElement.dataset.theme = activeTheme;
    document.documentElement.style.colorScheme = isDay ? 'light' : 'dark';
  }, [activeTheme, isDay]);

  const handleChangeTheme = (mode) => {
    setThemeMode(mode);
    try {
      localStorage.setItem(THEME_KEY, mode);
    } catch {
      // Ignore storage errors
    }
  };

  const monthPayables = useMemo(() => {
    const list = Array.isArray(payables) ? payables : [];
    return list.filter((p) => {
      if (p.monthKey) return p.monthKey === selectedMonth;
      if (!p.dueDate) return true;
      const d = new Date(p.dueDate);
      return !Number.isNaN(d.getTime()) && toMonthKey(d) === selectedMonth;
    });
  }, [payables, selectedMonth]);

  useEffect(() => {
    const list = Array.isArray(payables) ? payables : [];
    if (list.length === 0) return;
    if (!isWithinOneWeekOfMonthEnd(selectedMonth)) return;

    const nextMonth = shiftMonthKey(selectedMonth, 1);
    const runKey = `${selectedMonth}->${nextMonth}:${list.length}`;
    if (autoRunKeyRef.current === runKey) return;

    const sourceItems = monthPayables.filter((p) => isRecurringActiveInMonth(p, nextMonth));
    if (sourceItems.length === 0) return;

    const nextMonthExisting = list.filter((p) => p.monthKey === nextMonth);
    const newCopies = [];
    const alreadyExistingNames = [];

    for (const item of sourceItems) {
      const exists = nextMonthExisting.some((existing) => matchesExistingInMonth(item, existing));
      if (exists) {
        alreadyExistingNames.push(item.name || 'Untitled Bill');
      } else {
        newCopies.push({
          ...item,
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          monthKey: nextMonth,
          dueDate: shiftDueDateToMonth(item.dueDate, nextMonth),
          paid: false,
          status: 'Unpaid',
          paidDate: null,
          receipt: null,
          image: null,
        });
      }
    }

    autoRunKeyRef.current = runKey;

    if (newCopies.length > 0) {
      setPayables([...list, ...newCopies]);
      const skippedText =
        alreadyExistingNames.length > 0
          ? ` Already recurring: ${[...new Set(alreadyExistingNames)].join(', ')}.`
          : '';
      setNotice(
        `Auto-generated ${newCopies.length} recurring bill(s) for ${nextMonth} (1 week before month end).${skippedText}`
      );
    }
  }, [payables, monthPayables, selectedMonth, setPayables]);

  const handlePrevMonth = () => setSelectedMonth((prev) => shiftMonthKey(prev, -1));
  const handleNextMonth = () => setSelectedMonth((prev) => shiftMonthKey(prev, 1));

  const handleChangeCurrency = (code) => {
    setCurrencyCode(code);
    saveCurrency(code);
  };

  const handleCopyToNextMonth = () => {
    const nextMonth = shiftMonthKey(selectedMonth, 1);
    const list = Array.isArray(payables) ? payables : [];
    const sourceItems = monthPayables.filter((p) => isRecurringActiveInMonth(p, nextMonth));

    if (sourceItems.length === 0) {
      setNotice(`No active recurring bills to copy to ${nextMonth}.`);
      return;
    }

    const nextMonthExisting = list.filter((p) => p.monthKey === nextMonth);
    const alreadyExistingNames = [];
    const newCopies = [];

    for (const item of sourceItems) {
      const exists = nextMonthExisting.some((existing) => matchesExistingInMonth(item, existing));
      if (exists) {
        alreadyExistingNames.push(item.name || 'Untitled Bill');
      } else {
        newCopies.push({
          ...item,
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          monthKey: nextMonth,
          dueDate: shiftDueDateToMonth(item.dueDate, nextMonth),
          paid: false,
          status: 'Unpaid',
          paidDate: null,
          receipt: null,
          image: null,
        });
      }
    }

    if (newCopies.length > 0) {
      setPayables([...list, ...newCopies]);
    }

    if (alreadyExistingNames.length > 0) {
      const uniqueNames = [...new Set(alreadyExistingNames)];
      setNotice(
        `Added ${newCopies.length} new recurring bill(s) for ${nextMonth}. Note: these bills are already recurring: ${uniqueNames.join(', ')}.`
      );
    } else {
      setNotice(`Copied ${newCopies.length} recurring bill(s) to ${nextMonth}.`);
    }

    setShowSettings(false);
    setSelectedMonth(nextMonth);
  };

  const handleSavePayable = (payable) => {
    const baseMonth = payable.monthKey || selectedMonth;
    const savedItem = {
      ...payable,
      id: payable.id || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      monthKey: baseMonth,
    };

    autoRunKeyRef.current = '';

    setPayables((prev) => {
      const list = Array.isArray(prev) ? prev : [];
      const exists = list.some((p) => p.id === savedItem.id);
      return exists
        ? list.map((p) => (p.id === savedItem.id ? { ...p, ...savedItem } : p))
        : [...list, savedItem];
    });

    setShowPayableModal(false);
    setEditingPayable(null);
  };

  const handleOpenStopRecurring = (item) => {
    setStoppingItem(item);
    setStopFromMonth(selectedMonth);
  };

  const handleConfirmStopRecurring = (e) => {
    e.preventDefault();
    if (!stoppingItem || !stopFromMonth) return;

    const targetId = stoppingItem.recurringId;
    const targetName = (stoppingItem.name || '').trim().toLowerCase();

    setPayables((prev) =>
      (Array.isArray(prev) ? prev : [])
        .map((p) => {
          const sameSeries = targetId
            ? p.recurringId === targetId
            : (p.name || '').trim().toLowerCase() === targetName && p.isRecurring;
          if (!sameSeries) return p;
          return {
            ...p,
            recurringEndMonth: stopFromMonth,
            isRecurring: p.monthKey < stopFromMonth ? p.isRecurring : false,
          };
        })
        .filter((p) => {
          const sameSeries = targetId
            ? p.recurringId === targetId
            : (p.name || '').trim().toLowerCase() === targetName;
          if (!sameSeries) return true;
          const isPaid = Boolean(p.paid) || p.status === 'Paid' || p.status === 'paid';
          return p.monthKey < stopFromMonth || isPaid;
        })
    );

    setNotice(
      `Stopped recurring "${stoppingItem.name}" from ${stopFromMonth} and removed unpaid entries from that month onward.`
    );
    setStoppingItem(null);
    setStopFromMonth('');
  };

  const handleDeletePayable = (item) => {
    setPayables((prev) =>
      (Array.isArray(prev) ? prev : []).filter((p) => p.id !== item.id)
    );
  };

  const handleMarkPaid = (updated) => {
    setPayables((prev) =>
      (Array.isArray(prev) ? prev : []).map((p) =>
        p.id === updated.id || (!p.id && p.name === updated.name)
          ? { ...p, ...updated, paid: true }
          : p
      )
    );
    setPayingPayable(null);
  };

  const handleExport = async () => {
    await exportPayablesBackup(payables, currencyCode);
  };

  const handleImport = () => {
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = '.json,application/json';
    fileInput.onchange = async (event) => {
      const file = event.target.files?.[0];
      if (!file) return;
      try {
        const result = await importPayablesBackup(file);
        if (Array.isArray(result.payables)) {
          autoRunKeyRef.current = '';
          setPayables(result.payables);
          setNotice('Backup restored.');
        }
        if (result.currency) {
          handleChangeCurrency(result.currency);
        }
      } catch {
        setNotice('Could not import backup file.');
      }
    };
    fileInput.click();
  };

  const openAddModal = () => {
    setEditingPayable(null);
    setShowPayableModal(true);
  };

  return (
    <div
      className={`min-h-screen w-full max-w-full overflow-x-clip flex ${
        isDay
          ? 'theme-day bg-slate-100 text-slate-900'
          : 'theme-night bg-[#0c0c12] text-slate-100'
      }`}
    >
      {/* Left Sidebar */}
      <aside
        className={`hidden md:flex w-60 shrink-0 flex-col justify-between border-r p-4 ${
          isDay
            ? 'border-slate-200 bg-white text-slate-900'
            : 'border-slate-800/90 bg-[#101018] text-slate-100'
        }`}
      >
        <div className="space-y-6">
          <div className="flex items-center gap-2.5 px-2">
            <img
              src="./logo.png"
              alt="MPM logo"
              className="h-8 w-8 shrink-0 rounded-lg object-cover"
            />
            <span className="text-base font-bold tracking-tight">
              Monthly Payables Manager
            </span>
          </div>

          <nav className="space-y-1 text-sm">
            <button
              type="button"
              onClick={openAddModal}
              className="w-full rounded-xl bg-violet-600/90 px-3 py-2.5 text-left font-medium text-white hover:bg-violet-500"
            >
              + Add Bill
            </button>
          </nav>
        </div>

        <div
          className={`rounded-xl border p-3 text-xs ${
            isDay
              ? 'border-slate-200 bg-slate-50 text-slate-600'
              : 'border-slate-800 bg-[#151520] text-slate-400'
          }`}
        >
          <div className={`font-medium ${isDay ? 'text-slate-900' : 'text-slate-200'}`}>
            Active Month
          </div>
          <div className="mt-1">{selectedMonth}</div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 w-full max-w-6xl mx-auto overflow-x-clip p-4 md:p-6 space-y-5">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-2xl font-bold">Monthly Payables Manager</h1>
            <p className={`text-xs ${isDay ? 'text-slate-500' : 'text-slate-400'}`}>
              Local bills, receipts, and recurring schedule
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePrevMonth}
              className={`rounded-xl border px-3 py-1.5 text-sm ${
                isDay
                  ? 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                  : 'border-slate-700 bg-[#161621] text-slate-200 hover:bg-slate-800'
              }`}
            >
              &lt;
            </button>
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => e.target.value && setSelectedMonth(e.target.value)}
              className={`rounded-xl border px-3 py-1.5 text-sm ${
                isDay
                  ? 'border-slate-300 bg-white text-slate-900'
                  : 'border-slate-700 bg-[#161621] text-white'
              }`}
            />
            <button
              type="button"
              onClick={handleNextMonth}
              className={`rounded-xl border px-3 py-1.5 text-sm ${
                isDay
                  ? 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                  : 'border-slate-700 bg-[#161621] text-slate-200 hover:bg-slate-800'
              }`}
            >
              &gt;
            </button>
            <button
              type="button"
              onClick={() => setShowSettings(true)}
              className={`rounded-xl border px-3.5 py-1.5 text-sm font-medium ${
                isDay
                  ? 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                  : 'border-slate-700 bg-[#161621] text-slate-100 hover:bg-slate-800'
              }`}
            >
              Settings
            </button>
          </div>
        </header>

        {notice && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-violet-500/40 bg-violet-950/50 px-4 py-2.5 text-sm text-violet-100">
            <span className="min-w-0 break-words">{notice}</span>
            <button
              type="button"
              onClick={() => setNotice('')}
              className="shrink-0 text-xs font-medium text-violet-300 hover:underline"
            >
              Dismiss
            </button>
          </div>
        )}

        <div className="min-w-0 max-w-full overflow-x-clip">
          <SummaryCards
            payables={monthPayables}
            currencyCode={currencyCode}
            selectedMonth={selectedMonth}
            onAddBill={openAddModal}
            theme={activeTheme}
          />
        </div>

        <PayableTable
          payables={monthPayables}
          currencyCode={currencyCode}
          theme={activeTheme}
          onEdit={(item) => {
            setEditingPayable(item);
            setShowPayableModal(true);
          }}
          onMarkPaid={(item) => setPayingPayable(item)}
          onPreviewReceipt={(item) => setPreviewPayable(item)}
          onStopRecurring={handleOpenStopRecurring}
          onDelete={handleDeletePayable}
        />

        {showPayableModal && (
          <PayableModal
            payable={editingPayable}
            defaultMonth={selectedMonth}
            theme={activeTheme}
            onSave={handleSavePayable}
            onAdd={handleSavePayable}
            onClose={() => {
              setShowPayableModal(false);
              setEditingPayable(null);
            }}
          />
        )}

        {stoppingItem && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
            onClick={() => setStoppingItem(null)}
          >
            <form
              onSubmit={handleConfirmStopRecurring}
              onClick={(e) => e.stopPropagation()}
              className={`w-full max-w-sm rounded-2xl border p-5 shadow-2xl space-y-4 ${
                isDay
                  ? 'border-slate-200 bg-white text-slate-900'
                  : 'border-slate-700 bg-[#14141c] text-slate-100'
              }`}
            >
              <h2 className="text-lg font-semibold">
                Stop Recurring — {stoppingItem.name}
              </h2>
              <label className="block space-y-1.5">
                <span className={`text-sm font-medium ${isDay ? 'text-slate-700' : 'text-slate-300'}`}>
                  Stop from month (removes unpaid entries from this month onward)
                </span>
                <input
                  type="month"
                  value={stopFromMonth}
                  onChange={(e) => setStopFromMonth(e.target.value)}
                  required
                  className={`w-full rounded-lg border px-3 py-2 text-sm ${
                    isDay
                      ? 'border-slate-300 bg-white text-slate-900'
                      : 'border-slate-700 bg-[#1b1b26] text-white'
                  }`}
                />
              </label>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setStoppingItem(null)}
                  className={`rounded-lg border px-3 py-1.5 text-sm ${
                    isDay
                      ? 'border-slate-300 text-slate-700 hover:bg-slate-50'
                      : 'border-slate-700 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-amber-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-amber-500"
                >
                  Stop &amp; Remove
                </button>
              </div>
            </form>
          </div>
        )}

        {payingPayable && (
          <MarkPaidModal
            payable={payingPayable}
            theme={activeTheme}
            onMarkPaid={handleMarkPaid}
            onClose={() => setPayingPayable(null)}
          />
        )}

        {previewPayable && (
          <ReceiptPreview
            payable={previewPayable}
            receipt={previewPayable.receipt || previewPayable}
            theme={activeTheme}
            onClose={() => setPreviewPayable(null)}
          />
        )}

        {showSettings && (
          <CurrencySettingsModal
            themeMode={themeMode}
            onChangeTheme={handleChangeTheme}
            currencyCode={currencyCode}
            onChangeCurrency={handleChangeCurrency}
            onExport={handleExport}
            onImport={handleImport}
            onCopyRecurringNow={handleCopyToNextMonth}
            onClose={() => setShowSettings(false)}
          />
        )}
      </main>
    </div>
  );
};

export default App;