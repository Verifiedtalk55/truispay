import { CURRENCY_INFO } from './currencies';

export function formatCurrency(amount: number, currency: string): string {
  const info = CURRENCY_INFO[currency];
  if (info) {
    return `${info.symbol}${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
    }).format(amount);
  } catch (e) {
    // Fallback for non-standard currencies like USDC
    return `${new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount)} ${currency}`;
  }
}
