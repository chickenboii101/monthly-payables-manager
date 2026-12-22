import React, { useMemo } from 'react';
import { formatMoney } from '../backupUtils';

const isItemPaid = (item) =>
  Boolean(item.paid) || item.status === 'Paid' || item.status === 'paid';

const isItemOverdue = (item) => {
  if (isItemPaid(item) || !item.dueDate) return false;
  const due = new Date(item.dueDate);
  if (Number.isNaN(due.getTime())) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return due < today;
};

const SummaryCards = ({
  payables = [],
  currencyCode = 'PHP',
  selectedMonth,
  onAddBill,
  theme = 'night',
}) => {
  const isDay = theme === 'day';

  const stats = useMemo(() => {
    const list = Array.isArray(payables) ? payables : [];
    let totalDue = 0;
    let totalPaid = 0;
    let overdueCount = 0;
    let recurringCount = 0;

    for (const item of list) {
      const amount = Number(item.amount) || 0;
      totalDue += amount;
      if (item.isRecurring) recurringCount += 1;
      if (isItemPaid(item)) {
        totalPaid += amount;
      } else if (isItemOverdue(item)) {
        overdueCount += 1;
      }
    }

    return {
      totalDue,
      totalPaid,
      remainingBalance: Math.max(0, totalDue - totalPaid),
      overdueCount,
      recurringCount,
      totalCount: list.length,
    };
  }, [payables]);

  const paidPercent =
    stats.totalDue > 0 ? Math.round((stats.totalPaid / stats.totalDue) * 100) : 0;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div
          className={`lg:col-span-8 rounded-2xl border p-6 shadow-lg flex flex-col justify-between gap-5 ${
            isDay
              ? 'border-slate-200 bg-white text-slate-900'
              : 'border-slate-800 bg-gradient-to-br from-[#1b1929] via-[#151520] to-[#111118] text-white'
          }`}
        >
          <div className="space-y-2">
            <div
              className={`text-xs font-semibold uppercase tracking-wider ${
                isDay ? 'text-emerald-600' : 'text-emerald-400'
              }`}
            >
              Month Active · {selectedMonth}
            </div>
            <div className={`text-sm ${isDay ? 'text-slate-500' : 'text-slate-400'}`}>
              Remaining Balance
            </div>
            <div className="text-4xl font-bold tracking-tight">
              {formatMoney(stats.remainingBalance, currencyCode)}
            </div>
            <p className={`max-w-xl text-sm ${isDay ? 'text-slate-600' : 'text-slate-400'}`}>
              Paid bills stay in your history with receipts attached. Unpaid bills stay tracked until marked paid.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onAddBill}
              className="rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-500"
            >
              + Add Bill
            </button>
            <span className={`text-xs ${isDay ? 'text-slate-500' : 'text-slate-400'}`}>
              {stats.totalCount} bills · {stats.recurringCount} recurring
            </span>
          </div>
        </div>

        <div
          className={`lg:col-span-4 rounded-2xl border p-6 shadow-lg flex flex-col justify-between ${
            isDay
              ? 'border-slate-200 bg-white text-slate-900'
              : 'border-slate-800 bg-[#14141d] text-white'
          }`}
        >
          <div>
            <h2 className="text-sm font-semibold">Payment Progress</h2>
            <p className={`mt-1 text-xs ${isDay ? 'text-slate-500' : 'text-slate-400'}`}>
              {stats.totalDue > 0
                ? `${paidPercent}% of monthly bills settled`
                : 'No bills added for this month yet'}
            </p>
          </div>
          <div className="my-6 flex items-center justify-center">
            <div
              className={`flex h-28 w-28 items-center justify-center rounded-full border-4 text-center ${
                isDay
                  ? 'border-violet-200 bg-violet-50'
                  : 'border-violet-500/40 bg-slate-900/80'
              }`}
            >
              <div>
                <div className="text-xl font-bold">{paidPercent}%</div>
                <div className={`text-[11px] ${isDay ? 'text-slate-500' : 'text-slate-400'}`}>
                  Paid
                </div>
              </div>
            </div>
          </div>
          <div className={`text-xs text-center ${isDay ? 'text-slate-500' : 'text-slate-400'}`}>
            {stats.overdueCount} overdue bill{stats.overdueCount === 1 ? '' : 's'}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl bg-gradient-to-br from-rose-600/90 to-rose-900/90 p-5 text-white shadow-md">
          <div className="text-xs font-semibold uppercase tracking-wider text-rose-100/80">
            Total Due
          </div>
          <div className="mt-2 text-2xl font-bold">
            {formatMoney(stats.totalDue, currencyCode)}
          </div>
          <div className="mt-1 text-xs text-rose-100/75">All bills in {selectedMonth}</div>
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-emerald-600/90 to-emerald-900/90 p-5 text-white shadow-md">
          <div className="text-xs font-semibold uppercase tracking-wider text-emerald-100/80">
            Total Paid
          </div>
          <div className="mt-2 text-2xl font-bold">
            {formatMoney(stats.totalPaid, currencyCode)}
          </div>
          <div className="mt-1 text-xs text-emerald-100/75">Settled this month</div>
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-amber-600/90 to-amber-900/90 p-5 text-white shadow-md">
          <div className="text-xs font-semibold uppercase tracking-wider text-amber-100/80">
            Remaining
          </div>
          <div className="mt-2 text-2xl font-bold">
            {formatMoney(stats.remainingBalance, currencyCode)}
          </div>
          <div className="mt-1 text-xs text-amber-100/75">Still to pay</div>
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-indigo-600/90 to-indigo-950/90 p-5 text-white shadow-md">
          <div className="text-xs font-semibold uppercase tracking-wider text-indigo-100/80">
            Overdue Count
          </div>
          <div className="mt-2 text-2xl font-bold">{stats.overdueCount}</div>
          <div className="mt-1 text-xs text-indigo-100/75">Past due date</div>
        </div>
      </div>
    </div>
  );
};

export default SummaryCards;