import React, { useEffect, useMemo, useState } from 'react';

const toDateInputValue = (value) => {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) return new Date().toISOString().slice(0, 10);
  return date.toISOString().slice(0, 10);
};

const compressReceipt = (file) =>
  new Promise((resolve) => {
    if (!(file instanceof Blob) || typeof document === 'undefined') {
      resolve(file);
      return;
    }

    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const maxDim = 1280;
        const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(file);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(
          (blob) => resolve(blob || file),
          'image/jpeg',
          0.8
        );
      } catch {
        resolve(file);
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };
    img.src = url;
  });

const MarkPaidModal = ({ payable, theme = 'night', onMarkPaid, onClose }) => {
  const isDay = theme === 'day';
  const [paidDate, setPaidDate] = useState(() => toDateInputValue(payable?.paidDate));
  const [receipt, setReceipt] = useState(payable?.receipt ?? payable?.image ?? null);
  const [isDragActive, setIsDragActive] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');

  const previewUrl = useMemo(() => {
    if (!receipt) return null;
    if (typeof receipt === 'string') return receipt;
    if (receipt instanceof Blob) return URL.createObjectURL(receipt);
    if (receipt?.blob instanceof Blob) return URL.createObjectURL(receipt.blob);
    if (typeof receipt?.url === 'string') return receipt.url;
    return null;
  }, [receipt]);

  useEffect(() => {
    if (!previewUrl || !previewUrl.startsWith('blob:')) return undefined;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  const handleFile = async (file) => {
    if (!file) return;
    setError('');
    setProcessing(true);
    try {
      const processed = await compressReceipt(file);
      setReceipt(processed ?? file);
    } catch {
      setError('Image compression failed; keeping original file.');
      setReceipt(file);
    } finally {
      setProcessing(false);
    }
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    setIsDragActive(false);
    const file = e.dataTransfer.files?.[0];
    await handleFile(file);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onMarkPaid?.({
      ...payable,
      paid: true,
      status: 'paid',
      paidDate,
      receipt,
      image: receipt,
    });
    onClose?.();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Mark as Paid"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-md rounded-xl border p-5 shadow-2xl space-y-4 ${
          isDay
            ? 'border-slate-200 bg-white text-slate-900'
            : 'border-slate-700 bg-[#14141c] text-slate-100'
        }`}
      >
        <div
          className={`flex items-center justify-between border-b pb-2 ${
            isDay ? 'border-slate-200' : 'border-slate-800'
          }`}
        >
          <h2 className="text-lg font-semibold">
            Mark as Paid{payable?.name ? ` — ${payable.name}` : ''}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className={`rounded px-2 py-1 text-sm ${
              isDay
                ? 'text-slate-600 hover:bg-slate-100'
                : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            Close
          </button>
        </div>

        <label className="block space-y-1">
          <span
            className={`text-sm font-medium ${
              isDay ? 'text-slate-700' : 'text-slate-300'
            }`}
          >
            Paid Date
          </span>
          <input
            type="date"
            value={paidDate}
            onChange={(e) => setPaidDate(e.target.value)}
            required
            className={`w-full rounded-lg border px-3 py-2 text-sm ${
              isDay
                ? 'border-slate-300 bg-white text-slate-900'
                : 'border-slate-700 bg-[#1b1b26] text-slate-100'
            }`}
          />
        </label>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragActive(true);
          }}
          onDragLeave={() => setIsDragActive(false)}
          onDrop={handleDrop}
          className={`rounded-lg border-2 border-dashed p-4 text-center transition ${
            isDragActive
              ? isDay
                ? 'border-blue-500 bg-blue-50'
                : 'border-violet-500 bg-violet-950/30'
              : isDay
                ? 'border-slate-300 bg-slate-50'
                : 'border-slate-700 bg-[#191924]'
          }`}
        >
          <p
            className={`text-sm ${
              isDay ? 'text-slate-700' : 'text-slate-300'
            }`}
          >
            Drag and drop a receipt image here, or{' '}
            <label
              className={`cursor-pointer font-medium hover:underline ${
                isDay ? 'text-blue-600' : 'text-violet-400'
              }`}
            >
              choose file
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleFile(e.target.files?.[0])}
              />
            </label>
          </p>
          {receipt && (
            <p
              className={`mt-1 text-xs ${
                isDay ? 'text-slate-500' : 'text-slate-400'
              }`}
            >
              {receipt.name || 'receipt-image'}
            </p>
          )}
        </div>

        {previewUrl && (
          <div
            className={`flex justify-center rounded-lg p-2 ${
              isDay ? 'bg-slate-100' : 'bg-[#191924]'
            }`}
          >
            <img
              src={previewUrl}
              alt="Receipt preview"
              className="max-h-48 w-auto rounded object-contain"
            />
          </div>
        )}

        {error && (
          <p
            className={`text-xs ${
              isDay ? 'text-red-600' : 'text-rose-400'
            }`}
          >
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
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
            disabled={processing}
            className="rounded-lg bg-emerald-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {processing ? 'Processing...' : 'Mark as Paid'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default MarkPaidModal;