import React, { useEffect, useMemo, useState } from 'react';

const ReceiptPreview = ({ receipt, payable, onClose, onRemoveReceipt }) => {
  const [removedLocally, setRemovedLocally] = useState(false);

  const source = useMemo(() => {
    if (removedLocally) return null;
    if (receipt instanceof Blob || typeof receipt === 'string') return receipt;
    if (receipt?.blob instanceof Blob || typeof receipt?.url === 'string') {
      return receipt.blob ?? receipt.url;
    }
    if (receipt?.image) return receipt.image;
    if (payable?.receipt) return payable.receipt;
    if (payable?.receiptBlob) return payable.receiptBlob;
    return null;
  }, [receipt, payable, removedLocally]);

  const imageUrl = useMemo(() => {
    if (!source) return null;
    if (typeof source === 'string') return source;
    if (source instanceof Blob) return URL.createObjectURL(source);
    return null;
  }, [source]);

  useEffect(() => {
    if (!imageUrl || !imageUrl.startsWith('blob:')) return undefined;
    return () => URL.revokeObjectURL(imageUrl);
  }, [imageUrl]);

  if (!imageUrl) return null;

  const filename =
    receipt?.name ||
    payable?.receiptName ||
    (payable?.name ? `${payable.name.toLowerCase().replace(/\s+/g, '-')}-receipt.jpg` : 'receipt.jpg');

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = imageUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleRemove = () => {
    setRemovedLocally(true);
    if (typeof onRemoveReceipt === 'function') {
      onRemoveReceipt(payable ?? receipt);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Receipt Preview"
    >
      <div className="w-full max-w-2xl rounded-lg bg-white p-4 shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b pb-2">
          <h2 className="text-lg font-semibold text-slate-900">Receipt Preview</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded px-2 py-1 text-sm text-slate-600 hover:bg-slate-100"
          >
            Close
          </button>
        </div>

        <div className="flex max-h-[70vh] items-center justify-center overflow-auto rounded bg-slate-100 p-3">
          <img
            src={imageUrl}
            alt="Receipt"
            className="max-h-[65vh] w-auto rounded object-contain"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleRemove}
            className="rounded bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-700"
          >
            Remove Receipt
          </button>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleDownload}
              className="rounded bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700"
            >
              Download
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded border px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReceiptPreview;