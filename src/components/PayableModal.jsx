import React, { useState } from 'react';

const toDateInput = (value) => {
  const d = value ? new Date(value) : new Date();
  if (Number.isNaN(d.getTime())) return new Date().toISOString().slice(0, 10);
  return d.toISOString().slice(0, 10);
};

const PayableModal = ({ payable, defaultMonth, onAdd, onEdit, onSave, onClose }) => {
  const [name, setName] = useState(payable?.name || '');
  const [amount, setAmount] = useState(payable?.amount ?? '');
  const [dueDate, setDueDate] = useState(() => toDateInput(payable?.dueDate));
  const [category, setCategory] = useState(payable?.category || 'Utilities');
  const [notes, setNotes] = useState(payable?.notes || '');
  const [isRecurring, setIsRecurring] = useState(Boolean(payable?.isRecurring));
  const [recurringEndMonth, setRecurringEndMonth] = useState(payable?.recurringEndMonth || '');

  const handleSubmit = (e) => {
    e.preventDefault();
    const monthKey = payable?.monthKey || defaultMonth || dueDate.slice(0, 7);
    const payload = {
      ...payable,
      name: name.trim() || 'Untitled Bill',
      amount: Number(amount) || 0,
      dueDate,
      monthKey,
      category,
      notes,
      isRecurring,
      recurringId: isRecurring
        ? payable?.recurringId || `rec-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
        : null,
      recurringEndMonth: isRecurring ? recurringEndMonth || null : null,
      paid: Boolean(payable?.paid),
      status: payable?.status || 'Unpaid',
    };

    if (payable && typeof onEdit === 'function') {
      onEdit(payload);
    } else if (typeof onSave === 'function') {
      onSave(payload);
    } else if (typeof onAdd === 'function') {
      onAdd(payload);
    }
    onClose?.();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-lg bg-white p-5 shadow-xl space-y-3"
      >
        <div className="flex items-center justify-between border-b pb-2">
          <h2 className="text-lg font-semibold text-slate-900">
            {payable ? 'Edit Payable' : 'Add Payable'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded px-2 py-1 text-sm text-slate-600 hover:bg-slate-100"
          >
            Close
          </button>
        </div>

        <label className="block space-y-1">
          <span className="text-sm font-medium text-slate-700">Name</span>
          <input
            type="text"
            placeholder="e.g. Electric Bill"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-sm font-medium text-slate-700">Amount</span>
          <input
            type="number"
            step="0.01"
            placeholder="0.00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
            className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-sm font-medium text-slate-700">Due Date</span>
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            required
            className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-sm font-medium text-slate-700">Category</span>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="Utilities">Utilities</option>
            <option value="Rent">Rent</option>
            <option value="Internet">Internet</option>
            <option value="Loans">Loans</option>
            <option value="Subscriptions">Subscriptions</option>
            <option value="Other">Other</option>
          </select>
        </label>

        <label className="block space-y-1">
          <span className="text-sm font-medium text-slate-700">Notes</span>
          <textarea
            placeholder="Optional notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
          />
        </label>

        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={isRecurring}
            onChange={(e) => setIsRecurring(e.target.checked)}
            className="rounded border-slate-300"
          />
          Recurring monthly (goes on every month until stopped)
        </label>

        {isRecurring && (
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">
              Stop recurring from (optional)
            </span>
            <input
              type="month"
              value={recurringEndMonth}
              onChange={(e) => setRecurringEndMonth(e.target.value)}
              className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
            />
          </label>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded border px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded bg-blue-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-blue-700"
          >
            {payable ? 'Save' : 'Add'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default PayableModal;