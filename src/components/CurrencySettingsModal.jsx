import React, { useState } from 'react';
import { CURRENCY_OPTIONS } from '../backupUtils';

const TABS = [
  { id: 'appearance', label: 'Appearance' },
  { id: 'currency', label: 'Currency' },
  { id: 'backup', label: 'Backup & Restore' },
  { id: 'recurring', label: 'Recurring Rules' },
];

const THEME_OPTIONS = [
  {
    id: 'night',
    label: 'Night Mode',
    description: 'Dark dashboard panels with violet accents.',
  },
  {
    id: 'day',
    label: 'Day Mode',
    description: 'Clean light cards and high-contrast text.',
  },
  {
    id: 'system',
    label: 'System',
    description: 'Automatically follows your device light/dark setting.',
  },
];

const CurrencySettingsModal = ({
  themeMode = 'night',
  onChangeTheme,
  currencyCode,
  onChangeCurrency,
  onExport,
  onImport,
  onCopyRecurringNow,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState('appearance');
  const isDay = themeMode === 'day';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Settings"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`flex w-full max-w-2xl overflow-hidden rounded-2xl border shadow-2xl ${
          isDay
            ? 'border-slate-200 bg-white text-slate-900'
            : 'border-slate-700/80 bg-[#14141c] text-slate-100'
        }`}
      >
        {/* Left clickable category list */}
        <aside
          className={`w-48 shrink-0 border-r p-3 space-y-1 ${
            isDay ? 'border-slate-200 bg-slate-50' : 'border-slate-800 bg-[#101017]'
          }`}
        >
          <div
            className={`px-2.5 py-2 text-xs font-semibold uppercase tracking-wider ${
              isDay ? 'text-slate-500' : 'text-slate-400'
            }`}
          >
            Settings
          </div>
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`w-full rounded-lg px-3 py-2 text-left text-sm font-medium transition border ${
                  isActive
                    ? isDay
                      ? 'bg-violet-50 text-violet-700 border-violet-200'
                      : 'bg-violet-500/20 text-violet-200 border-violet-500/40'
                    : isDay
                      ? 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900 border-transparent'
                      : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-100 border-transparent'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </aside>

        {/* Right content panel — only the selected section renders */}
        <div className="flex flex-1 flex-col justify-between p-5 space-y-5">
          <div
            className={`flex items-center justify-between border-b pb-3 ${
              isDay ? 'border-slate-200' : 'border-slate-800'
            }`}
          >
            <h2 className="text-lg font-semibold">
              {TABS.find((t) => t.id === activeTab)?.label}
            </h2>
            <button
              type="button"
              onClick={onClose}
              className={`rounded-lg px-2.5 py-1 text-sm ${
                isDay
                  ? 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white'
              }`}
            >
              Close
            </button>
          </div>

          {activeTab === 'appearance' && (
            <div className="space-y-2.5">
              <p className={`text-sm ${isDay ? 'text-slate-600' : 'text-slate-400'}`}>
                Choose how Monthly Payables Manager looks on your screen.
              </p>
              <div className="space-y-2 pt-1">
                {THEME_OPTIONS.map((option) => {
                  const selected = themeMode === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => onChangeTheme?.(option.id)}
                      className={`w-full rounded-xl border p-3 text-left transition ${
                        selected
                          ? isDay
                            ? 'border-violet-500 bg-violet-50/80'
                            : 'border-violet-500/60 bg-violet-500/15'
                          : isDay
                            ? 'border-slate-200 bg-white hover:bg-slate-50'
                            : 'border-slate-800 bg-[#181822] hover:bg-slate-800/70'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold">{option.label}</span>
                        {selected && (
                          <span className="rounded-full bg-violet-600 px-2 py-0.5 text-[11px] font-medium text-white">
                            Active
                          </span>
                        )}
                      </div>
                      <p className={`mt-0.5 text-xs ${isDay ? 'text-slate-600' : 'text-slate-400'}`}>
                        {option.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'currency' && (
            <div className="space-y-3">
              <p className={`text-sm ${isDay ? 'text-slate-600' : 'text-slate-400'}`}>
                Choose the money symbol shown on your summary cards and bills table.
              </p>
              <label className="block space-y-1.5">
                <span className="text-sm font-medium">Currency</span>
                <select
                  value={currencyCode}
                  onChange={(e) => onChangeCurrency(e.target.value)}
                  className={`w-full rounded-lg border px-3 py-2 text-sm ${
                    isDay
                      ? 'border-slate-300 bg-white text-slate-900'
                      : 'border-slate-700 bg-[#1b1b26] text-white'
                  }`}
                >
                  {CURRENCY_OPTIONS.map((option) => (
                    <option key={option.code} value={option.code}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}

          {activeTab === 'backup' && (
            <div className="space-y-3">
              <p className={`text-sm ${isDay ? 'text-slate-600' : 'text-slate-400'}`}>
                Save a JSON backup file (including receipt photos) or restore a previous backup.
              </p>
              <div className="flex flex-wrap gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={onExport}
                  className={`rounded-lg border px-4 py-2 text-sm font-medium ${
                    isDay
                      ? 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                      : 'border-slate-700 bg-[#1b1b26] text-slate-100 hover:bg-slate-800'
                  }`}
                >
                  Export JSON
                </button>
                <button
                  type="button"
                  onClick={onImport}
                  className={`rounded-lg border px-4 py-2 text-sm font-medium ${
                    isDay
                      ? 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                      : 'border-slate-700 bg-[#1b1b26] text-slate-100 hover:bg-slate-800'
                  }`}
                >
                  Import JSON
                </button>
              </div>
            </div>
          )}

          {activeTab === 'recurring' && (
            <div className="space-y-3">
              <p className={`text-sm ${isDay ? 'text-slate-600' : 'text-slate-400'}`}>
                Recurring bills automatically generate next month&apos;s copies 1 week before month end.
                You can also run a manual copy now without duplicating existing bills.
              </p>
              <button
                type="button"
                onClick={onCopyRecurringNow}
                className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-500"
              >
                Copy Recurring to Next Month Now
              </button>
            </div>
          )}

          <div
            className={`flex justify-end border-t pt-3 ${
              isDay ? 'border-slate-200' : 'border-slate-800'
            }`}
          >
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-violet-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-violet-500"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CurrencySettingsModal;