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
  onEdit,
  onMarkPaid,
  onPreviewReceipt,
  onDelete,
  onStopRecurring,
}) => {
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
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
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
          className="w-full sm:w-64 rounded border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900"
        />
      </div>

      {filteredPayables.length === 0 ? (
        <div className="rounded-lg border bg-white p-8 text-center text-sm text-slate-500">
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
        <div className="overflow-x-auto rounded-lg border bg-white shadow-sm">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">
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
            <tbody className="divide-y divide-slate-100">
              {filteredPayables.map((item, idx) => {
                const isPaid = Boolean(item.paid) || item.status === 'Paid' || item.status === 'paid';
                const overdue = isOverdue(item);
                const hasReceipt = Boolean(item.receipt || item.image || item.receiptBlob);

                return (
                  <tr key={item.id ?? `${item.name || 'bill'}-${idx}`} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900">
                      <div>{item.name || 'Untitled Bill'}</div>
                      {item.isRecurring && (
                        <span className="mt-0.5 inline-block rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600">
                          Recurring{item.recurringEndMonth ? ` (stops ${item.recurringEndMonth})` : ''}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{item.category || '—'}</td>
                    <td className="px-4 py-3 text-slate-600">{formatDate(item.dueDate)}</td>
                    <td className="px-4 py-3 text-right font-medium text-slate-900">
                      {formatMoney(item.amount, currencyCode)}
                    </td>
                    <td className="px-4 py-3">
                      {isPaid ? (
                        <span className="inline-flex rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800">
                          Paid{item.paidDate ? ` (${formatDate(item.paidDate)})` : ''}
                        </span>
                      ) : overdue ? (
                        <span className="inline-flex rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-800">
                          Overdue
                        </span>
                      ) : (
                        <span className="inline-flex rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
                          Unpaid
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {hasReceipt ? (
                        <button
                          type="button"
                          onClick={() => onPreviewReceipt?.(item)}
                          className="text-xs font-medium text-blue-600 hover:underline"
                        >
                          View Receipt
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">None</span>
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
                          className="rounded border px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-50"
                        >
                          Edit
                        </button>
                      )}
                      {item.isRecurring && onStopRecurring && (
                        <button
                          type="button"
                          onClick={() => onStopRecurring(item)}
                          className="rounded border border-amber-300 px-2.5 py-1 text-xs text-amber-800 hover:bg-amber-50"
                        >
                          Stop Recurring
                        </button>
                      )}
                      {onDelete && (
                        <button
                          type="button"
                          onClick={() => onDelete(item)}
                          className="rounded border border-red-200 px-2.5 py-1 text-xs text-red-600 hover:bg-red-50"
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
      )}
    </div>
  );
};

export default PayableTable;