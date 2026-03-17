export const CURRENCY_INFO: Record<string, { symbol: string, flag: string, name: string }> = {
  USD: { symbol: '$', flag: '🇺🇸', name: 'US Dollar' },
  EUR: { symbol: '€', flag: '🇪🇺', name: 'Euro' },
  GBP: { symbol: '£', flag: '🇬🇧', name: 'British Pound' },
  USDC: { symbol: 'USDC', flag: '🪙', name: 'USD Coin' },
  USDT: { symbol: 'USDT', flag: '🪙', name: 'Tether' },
  AED: { symbol: 'د.إ', flag: '🇦🇪', name: 'UAE Dirham' },
  PKN: { symbol: 'PKR', flag: '🇵🇰', name: 'Pakistani Rupee' },
  INR: { symbol: '₹', flag: '🇮🇳', name: 'Indian Rupee' },
  NGN: { symbol: '₦', flag: '🇳🇬', name: 'Nigerian Naira' },
  CAD: { symbol: '$', flag: '🇨🇦', name: 'Canadian Dollar' },
  MXN: { symbol: '$', flag: '🇲🇽', name: 'Mexican Peso' },
  CHF: { symbol: 'Fr', flag: '🇨🇭', name: 'Swiss Franc' },
  SEK: { symbol: 'kr', flag: '🇸🇪', name: 'Swedish Krona' },
  NOK: { symbol: 'kr', flag: '🇳🇴', name: 'Norwegian Krone' },
  DKK: { symbol: 'kr', flag: '🇩🇰', name: 'Danish Krone' },
  PLN: { symbol: 'zł', flag: '🇵🇱', name: 'Polish Zloty' },
  CZK: { symbol: 'Kč', flag: '🇨🇿', name: 'Czech Koruna' },
  HUF: { symbol: 'Ft', flag: '🇭🇺', name: 'Hungarian Forint' },
  RON: { symbol: 'lei', flag: '🇷🇴', name: 'Romanian Leu' },
  BGN: { symbol: 'лв', flag: '🇧🇬', name: 'Bulgarian Lev' },
  TRY: { symbol: '₺', flag: '🇹🇷', name: 'Turkish Lira' },
  JPY: { symbol: '¥', flag: '🇯🇵', name: 'Japanese Yen' },
  CNY: { symbol: '¥', flag: '🇨🇳', name: 'Chinese Yuan' },
  SGD: { symbol: '$', flag: '🇸🇬', name: 'Singapore Dollar' },
  HKD: { symbol: '$', flag: '🇭🇰', name: 'Hong Kong Dollar' },
  KRW: { symbol: '₩', flag: '🇰🇷', name: 'South Korean Won' },
  THB: { symbol: '฿', flag: '🇹🇭', name: 'Thai Baht' },
  MYR: { symbol: 'RM', flag: '🇲🇾', name: 'Malaysian Ringgit' },
  IDR: { symbol: 'Rp', flag: '🇮🇩', name: 'Indonesian Rupiah' },
  PHP: { symbol: '₱', flag: '🇵🇭', name: 'Philippine Peso' },
  VND: { symbol: '₫', flag: '🇻🇳', name: 'Vietnamese Dong' },
  BDT: { symbol: '৳', flag: '🇧🇩', name: 'Bangladeshi Taka' },
  SAR: { symbol: '﷼', flag: '🇸🇦', name: 'Saudi Riyal' },
  QAR: { symbol: '﷼', flag: '🇶🇦', name: 'Qatari Riyal' },
  KWD: { symbol: 'د.ك', flag: '🇰🇼', name: 'Kuwaiti Dinar' },
  BHD: { symbol: '.د.ب', flag: '🇧🇭', name: 'Bahraini Dinar' },
  OMR: { symbol: 'ر.ع.', flag: '🇴🇲', name: 'Omani Rial' },
  ILS: { symbol: '₪', flag: '🇮🇱', name: 'Israeli New Shekel' },
  BRL: { symbol: 'R$', flag: '🇧🇷', name: 'Brazilian Real' },
  ARS: { symbol: '$', flag: '🇦🇷', name: 'Argentine Peso' },
  CLP: { symbol: '$', flag: '🇨🇱', name: 'Chilean Peso' },
  COP: { symbol: '$', flag: '🇨🇴', name: 'Colombian Peso' },
  PEN: { symbol: 'S/', flag: '🇵🇪', name: 'Peruvian Sol' },
  ZAR: { symbol: 'R', flag: '🇿🇦', name: 'South African Rand' },
  KES: { symbol: 'KSh', flag: '🇰🇪', name: 'Kenyan Shilling' },
  GHS: { symbol: 'GH₵', flag: '🇬🇭', name: 'Ghanaian Cedi' },
  EGP: { symbol: 'E£', flag: '🇪🇬', name: 'Egyptian Pound' },
  MAD: { symbol: 'DH', flag: '🇲🇦', name: 'Moroccan Dirham' },
  TND: { symbol: 'DT', flag: '🇹🇳', name: 'Tunisian Dinar' },
  TZS: { symbol: 'TSh', flag: '🇹🇿', name: 'Tanzanian Shilling' },
  UGX: { symbol: 'USh', flag: '🇺🇬', name: 'Ugandan Shilling' },
  RWF: { symbol: 'FRw', flag: '🇷🇼', name: 'Rwandan Franc' },
  ETB: { symbol: 'Br', flag: '🇪🇹', name: 'Ethiopian Birr' }
};

export function formatCurrency(amount: number, currencyCode: string): string {
  const info = CURRENCY_INFO[currencyCode];
  if (info) {
    return `${info.symbol}${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  // Fallback
  return `${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currencyCode}`;
}
