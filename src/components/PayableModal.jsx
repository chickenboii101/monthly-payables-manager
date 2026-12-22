import React, { useState, useEffect } from 'react';

const DEFAULT_CATEGORIES = [
  'Utilities',
  'Rent / Mortgage',
  'Internet / Phone',
  'Insurance',
  'Subscriptions',
  'Loans',
  'Groceries',
  'Other',
];

const buildInitialForm = (payable, defaultMonth) => {
  const monthKey = payable?.monthKey || defaultMonth || '';
  const fallbackDate = monthKey ? `${monthKey}-01` : '';

  return {
    name: payable?.name || '',
    category: payable?.category || 'Utilities',
    amount: payable?.amount ?? '',
    dueDate: payable?.dueDate || fallbackDate,
    monthKey,
    notes: payable?.notes || '',
    isRecurring: Boolean(payable?.isRecurring),
    recurringId: payable?.recurringId || '',
    recurringEndMonth: payable?.recurringEndMonth || '',
    paid: Boolean(payable?.paid),
    status: payable?.status || (payable?.paid ? 'Paid' : 'Unpaid'),
  };
};

const PayableModal = ({
  payable,
  defaultMonth,
  theme = 'night',
  onSave,
  onAdd,
  onClose,
}) => {
  const isDay = theme === 'day';
  const [form, setForm] = useState(() => buildInitialForm(payable, defaultMonth));

  useEffect(() => {
    setForm(buildInitialForm(payable, defaultMonth));
  }, [payable, defaultMonth]);

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmedName = form.name.trim();
    if (!trimmedName) return;

    const numericAmount = Number(form.amount);
    const derivedMonthKey =
      form.dueDate && form.dueDate.length >= 7
        ? form.dueDate.slice(0, 7)
        : form.monthKey || defaultMonth;

    const payload = {
      ...(payable || {}),
      name: trimmedName,
      category: form.category || 'Other',
      amount: Number.isFinite(numericAmount) ? numericAmount : 0,
      dueDate: form.dueDate,
      monthKey: derivedMonthKey,
      notes: form.notes.trim(),
      isRecurring: Boolean(form.isRecurring),
      recurringId: form.isRecurring
        ? form.recurringId || `rec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
        : '',
      recurringEndMonth: form.isRecurring ? form.recurringEndMonth || '' : '',
      paid: Boolean(payable?.paid),
      status: payable?.paid ? 'Paid' : 'Unpaid',
    };

    const submitHandler = onSave || onAdd;
    submitHandler?.(payload);
  };

  const panelClass = isDay
    ? 'border-slate-200 bg-white text-slate-900'
    : 'border-slate-700 bg-[#14141c] text-slate-100';

  const labelClass = isDay ? 'text-slate-700' : 'text-slate-300';

  const inputClass = isDay
    ? 'border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:border-violet-500 focus:outline-none'
    : 'border-slate-700 bg-[#1b1b26] text-white placeholder:text-slate-500 focus:border-violet-500 focus:outline-none';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-lg rounded-2xl border p-5 shadow-2xl space-y-4 ${panelClass}`}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">
            {payable ? 'Edit Bill' : 'Add Bill'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className={`rounded-lg px-2 py-1 text-sm ${
              isDay
                ? 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
                : 'text-slate-400 hover:bg-slate-800 hover:text-white'
            }`}
          >
            ✕
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <label className="block space-y-1 sm:col-span-2">
            <span className={`text-xs font-medium ${labelClass}`}>Bill Name</span>
            <input
              type="text"
              value={form.name}
              onChange={(e) => handleChange('name', e.target.value)}
              placeholder="e.g. Electric Bill, Fiber Internet"
              required
              className={`w-full rounded-lg border px-3 py-2 text-sm ${inputClass}`}
            />
          </label>

          <label className="block space-y-1">
            <span className={`text-xs font-medium ${labelClass}`}>Category</span>
            <select
              value={form.category}
              onChange={(e) => handleChange('category', e.target.value)}
              className={`w-full rounded-lg border px-3 py-2 text-sm ${inputClass}`}
            >
              {DEFAULT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1">
            <span className={`text-xs font-medium ${labelClass}`}>Amount</span>
            <input
              type="number"
              step="0.01"
              min="0"
              value={form.amount}
              onChange={(e) => handleChange('amount', e.target.value)}
              placeholder="0.00"
              required
              className={`w-full rounded-lg border px-3 py-2 text-sm ${inputClass}`}
            />
          </label>

          <label className="block space-y-1 sm:col-span-2">
            <span className={`text-xs font-medium ${labelClass}`}>Due Date</span>
            <input
              type="date"
              value={form.dueDate}
              onChange={(e) => handleChange('dueDate', e.target.value)}
              className={`w-full rounded-lg border px-3 py-2 text-sm ${inputClass}`}
            />
          </label>

          <label className="block space-y-1 sm:col-span-2">
            <span className={`text-xs font-medium ${labelClass}`}>Notes</span>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => handleChange('notes', e.target.value)}
              placeholder="Account number, reference, etc."
              className={`w-full rounded-lg border px-3 py-2 text-sm ${inputClass}`}
            />
          </label>

          <label className="flex items-center gap-2.5 sm:col-span-2 pt-1 cursor-pointer">
            <input
              type="checkbox"
              checked={form.isRecurring}
              onChange={(e) => handleChange('isRecurring', e.target.checked)}
              className="h-4 w-4 rounded border-slate-600 text-violet-600 focus:ring-violet-500"
            />
            <span className={`text-sm ${labelClass}`}>Repeat monthly</span>
          </label>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className={`rounded-lg border px-4 py-2 text-sm font-medium ${
              isDay
                ? 'border-slate-300 text-slate-700 hover:bg-slate-50'
                : 'border-slate-700 text-slate-300 hover:bg-slate-800'
            }`}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-500"
          >
            {payable ? 'Save Changes' : 'Add Bill'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default PayableModal;