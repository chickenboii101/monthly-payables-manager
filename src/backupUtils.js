import { convertBlobToBase64, convertBase64ToBlob } from './db';

const CURRENCY_KEY = 'monthly_payables_currency';

export const CURRENCY_OPTIONS = [
  { code: 'PHP', symbol: '₱', label: 'Philippine Peso (₱)' },
  { code: 'USD', symbol: '$', label: 'US Dollar ($)' },
  { code: 'EUR', symbol: '€', label: 'Euro (€)' },
  { code: 'GBP', symbol: '£', label: 'British Pound (£)' },
];

export function getSavedCurrency() {
  try {
    const saved = localStorage.getItem(CURRENCY_KEY);
    return CURRENCY_OPTIONS.find((c) => c.code === saved) || CURRENCY_OPTIONS[0];
  } catch {
    return CURRENCY_OPTIONS[0];
  }
}

export function saveCurrency(code) {
  try {
    localStorage.setItem(CURRENCY_KEY, code);
  } catch {
    // Ignore storage errors
  }
}

export function formatMoney(amount, currencyCode) {
  const currency =
    CURRENCY_OPTIONS.find((c) => c.code === currencyCode) || getSavedCurrency();
  const num = Number(amount) || 0;
  const formatted = num.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${currency.symbol}${formatted}`;
}

async function toReceiptPayload(item) {
  const raw = item?.receipt ?? item?.image ?? item?.receiptBlob ?? null;
  if (!raw) return null;

  if (raw instanceof Blob) {
    return {
      dataUrl: await convertBlobToBase64(raw),
      name: item?.receiptName || raw.name || 'receipt.jpg',
      type: raw.type || 'image/jpeg',
    };
  }

  if (typeof raw === 'string' && raw.startsWith('data:')) {
    return {
      dataUrl: raw,
      name: item?.receiptName || 'receipt.jpg',
      type: 'image/jpeg',
    };
  }

  return null;
}

export async function exportPayablesBackup(payables, currencyCode = 'PHP') {
  const list = Array.isArray(payables) ? payables : [];
  const items = [];

  for (const item of list) {
    const receiptBackup = await toReceiptPayload(item);
    const { receipt, image, receiptBlob, ...rest } = item;
    items.push({
      ...rest,
      receiptBackup,
    });
  }

  const backup = {
    app: 'monthly-payables',
    version: 1,
    exportedAt: new Date().toISOString(),
    currency: currencyCode,
    payables: items,
  };

  const blob = new Blob([JSON.stringify(backup, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `payables-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export async function importPayablesBackup(file) {
  const text = await file.text();
  const parsed = JSON.parse(text);
  const rawList = Array.isArray(parsed)
    ? parsed
    : Array.isArray(parsed?.payables)
      ? parsed.payables
      : [];

  const restoredPayables = [];

  for (const item of rawList) {
    let receipt = null;
    if (item?.receiptBackup?.dataUrl) {
      try {
        receipt = await convertBase64ToBlob(item.receiptBackup.dataUrl);
      } catch {
        receipt = item.receiptBackup.dataUrl;
      }
    }

    const { receiptBackup, ...rest } = item;
    restoredPayables.push({
      ...rest,
      receipt,
      image: receipt,
    });
  }

  return {
    payables: restoredPayables,
    currency: parsed?.currency || null,
  };
}