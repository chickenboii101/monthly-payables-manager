import React, { useMemo, useState } from 'react';
import { formatMoney } from '../backupUtils';

const formatDate = (value) => {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString();
};

const isOverdue = (item) => {
  const isPaid = Boolean(item.paid) || item.status === 'Paid' || item.status === 'paid';
  if (isPaid || !item.dueDate) return false;
  const due = new Date(item.dueDate);
  if (Number.isNaN(due.getTime())) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return due < today;
};

const PayableTable = ({
  payables = [],
  currencyCode = 'PHP',
  theme = 'night',
  onEdit,
  onMarkPaid,
  onPreviewReceipt,
  onDelete,
  onStopRecurring,
}) => {
  const isDay = theme === 'day';
  const [filter, setFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const rows = Array.isArray(payables) ? payables : [];

  const filteredPayables = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return rows.filter((item) => {
      const isPaid = Boolean(item.paid) || item.status === 'Paid' || item.status === 'paid';
      let matchesTab = true;

      switch (filter) {
        case 'Paid':
          matchesTab = isPaid;
          break;
        case 'Unpaid':
          matchesTab = !isPaid;
          break;
        case 'Overdue':
          matchesTab = isOverdue(item);
          break;
        default:
          matchesTab = true;
      }

      if (!matchesTab) return false;
      if (!q) return true;

      const haystack = `${item.name || ''} ${item.category || ''} ${item.notes || ''}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [rows, filter, searchQuery]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {['All', 'Unpaid', 'Paid', 'Overdue'].map((tab) => {
            const active = filter === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`rounded px-3 py-1 text-xs font-medium border ${
                  active
                    ? isDay
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-violet-600 text-white border-violet-600'
                    : isDay
                      ? 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      : 'bg-[#161621] text-slate-300 border-slate-700 hover:bg-slate-800'
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>

        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={`Search ${filter.toLowerCase()} bills...`}
          aria-label="Search bills"
          className={`w-full sm:w-64 rounded border px-3 py-1.5 text-sm ${
            isDay
              ? 'border-slate-300 bg-white text-slate-900 placeholder:text-slate-400'
              : 'border-slate-700 bg-[#161621] text-white placeholder:text-slate-500'
          }`}
        />
      </div>

      {filteredPayables.length === 0 ? (
        <div
          className={`rounded-lg border p-8 text-center text-sm ${
            isDay
              ? 'border-slate-200 bg-white text-slate-500'
              : 'border-slate-800 bg-[#14141c] text-slate-400'
          }`}
        >
          {rows.length === 0 ? (
            <>
              No payables recorded for this month yet. Click <strong>+ Add Bill</strong> to create one.
            </>
          ) : searchQuery.trim() ? (
            <>
              No {filter.toLowerCase()} bills match &ldquo;{searchQuery.trim()}&rdquo;.
            </>
          ) : (
            <>No {filter.toLowerCase()} payables match this filter.</>
          )}
        </div>
      ) : (
        <div
          className={`rounded-lg border shadow-sm overflow-hidden ${
            isDay ? 'border-slate-200 bg-white' : 'border-slate-800 bg-[#14141c]'
          }`}
        >
          <div className="table-scroll-wrap">
            <table
              className={`min-w-full divide-y text-sm ${
                isDay ? 'divide-slate-200' : 'divide-slate-800'
              }`}
            >
              <thead
                className={`text-left text-xs font-semibold uppercase tracking-wider ${
                  isDay ? 'bg-slate-50 text-slate-600' : 'bg-[#191924] text-slate-400'
                }`}
              >
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Due Date</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Receipt</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody
                className={`divide-y ${
                  isDay ? 'divide-slate-100' : 'divide-slate-800/80'
                }`}
              >
                {filteredPayables.map((item, idx) => {
                  const isPaid =
                    Boolean(item.paid) || item.status === 'Paid' || item.status === 'paid';
                  const overdue = isOverdue(item);
                  const hasReceipt = Boolean(item.receipt || item.image || item.receiptBlob);

                  return (
                    <tr
                      key={item.id ?? `${item.name || 'bill'}-${idx}`}
                      className={isDay ? 'hover:bg-slate-50' : 'hover:bg-white/[0.02]'}
                    >
                      <td
                        className={`px-4 py-3 font-medium ${
                          isDay ? 'text-slate-900' : 'text-slate-100'
                        }`}
                      >
                        <div>{item.name || 'Untitled Bill'}</div>
                        {item.isRecurring && (
                          <span
                            className={`mt-0.5 inline-block rounded px-1.5 py-0.5 text-[11px] ${
                              isDay
                                ? 'bg-slate-100 text-slate-600'
                                : 'bg-slate-800 text-slate-300'
                            }`}
                          >
                            Recurring
                            {item.recurringEndMonth ? ` (stops ${item.recurringEndMonth})` : ''}
                          </span>
                        )}
                      </td>
                      <td
                        className={`px-4 py-3 ${
                          isDay ? 'text-slate-600' : 'text-slate-300'
                        }`}
                      >
                        {item.category || '—'}
                      </td>
                      <td
                        className={`px-4 py-3 ${
                          isDay ? 'text-slate-600' : 'text-slate-300'
                        }`}
                      >
                        {formatDate(item.dueDate)}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-medium ${
                          isDay ? 'text-slate-900' : 'text-slate-100'
                        }`}
                      >
                        {formatMoney(item.amount, currencyCode)}
                      </td>
                      <td className="px-4 py-3">
                        {isPaid ? (
                          <span
                            className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                              isDay
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-emerald-500/15 text-emerald-300'
                            }`}
                          >
                            Paid{item.paidDate ? ` (${formatDate(item.paidDate)})` : ''}
                          </span>
                        ) : overdue ? (
                          <span
                            className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                              isDay
                                ? 'bg-red-100 text-red-800'
                                : 'bg-rose-500/15 text-rose-300'
                            }`}
                          >
                            Overdue
                          </span>
                        ) : (
                          <span
                            className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                              isDay
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-amber-500/15 text-amber-300'
                            }`}
                          >
                            Unpaid
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {hasReceipt ? (
                          <button
                            type="button"
                            onClick={() => onPreviewReceipt?.(item)}
                            className={`text-xs font-medium hover:underline ${
                              isDay ? 'text-blue-600' : 'text-violet-400'
                            }`}
                          >
                            View Receipt
                          </button>
                        ) : (
                          <span
                            className={`text-xs ${
                              isDay ? 'text-slate-400' : 'text-slate-500'
                            }`}
                          >
                            None
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-right space-x-2">
                        {!isPaid && (
                          <button
                            type="button"
                            onClick={() => onMarkPaid?.(item)}
                            className="rounded bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-700"
                          >
                            Mark Paid
                          </button>
                        )}
                        {onEdit && (
                          <button
                            type="button"
                            onClick={() => onEdit(item)}
                            className={`rounded border px-2.5 py-1 text-xs ${
                              isDay
                                ? 'border-slate-300 text-slate-700 hover:bg-slate-50'
                                : 'border-slate-700 text-slate-200 hover:bg-slate-800'
                            }`}
                          >
                            Edit
                          </button>
                        )}
                        {item.isRecurring && onStopRecurring && (
                          <button
                            type="button"
                            onClick={() => onStopRecurring(item)}
                            className={`rounded border px-2.5 py-1 text-xs ${
                              isDay
                                ? 'border-amber-300 text-amber-800 hover:bg-amber-50'
                                : 'border-amber-700/60 text-amber-300 hover:bg-amber-950/50'
                            }`}
                          >
                            Stop Recurring
                          </button>
                        )}
                        {onDelete && (
                          <button
                            type="button"
                            onClick={() => onDelete(item)}
                            className={`rounded border px-2.5 py-1 text-xs ${
                              isDay
                                ? 'border-red-200 text-red-600 hover:bg-red-50'
                                : 'border-rose-800/60 text-rose-300 hover:bg-rose-950/50'
                            }`}
                          >
                            Delete
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default PayableTable;