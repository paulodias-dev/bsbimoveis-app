const MAX_CURRENCY_INPUT_DIGITS = 12;

function currencyDigits(value: string): string {
  return value.replace(/\D/g, '').slice(0, MAX_CURRENCY_INPUT_DIGITS);
}

/**
 * Formats the raw digits from a currency input as Brazilian Real.
 * The last two digits are cents, matching the BSB Nacional form behavior.
 */
export function formatCurrencyInputBR(value: string): string {
  const digits = currencyDigits(value);
  if (!digits) return '';

  return (Number(digits) / 100).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

/** Converts the raw digits from a currency input to the API number. */
export function parseCurrencyInputBR(value: string): number | null {
  const digits = currencyDigits(value);
  if (!digits) return null;

  const amount = Number(digits) / 100;
  return Number.isFinite(amount) ? amount : null;
}

/**
 * Parses both the masked value used by the form and legacy unmasked values
 * already stored in drafts or returned by older API responses.
 */
export function parseCurrencyValueBR(
  value: string | number | null | undefined,
): number | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;

  const normalized = value.trim();
  if (!normalized) return null;

  if (/R\$|,/.test(normalized)) {
    return parseCurrencyInputBR(normalized);
  }

  // Keep compatibility with the previous form state, which stored values
  // such as "150000" or "150000.25" without a currency mask.
  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) return null;

  const amount = Number(normalized);
  return Number.isFinite(amount) ? amount : null;
}

/** Formats a numeric/API value for display in a Brazilian currency field. */
export function formatCurrencyValueBR(
  value: string | number | null | undefined,
): string {
  const amount = parseCurrencyValueBR(value);
  if (amount === null) return '';

  return amount.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}
