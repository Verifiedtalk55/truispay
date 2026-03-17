-- Drop the existing constraint
ALTER TABLE public.wallets DROP CONSTRAINT IF EXISTS wallets_currency_check;

-- Add the new constraint with all supported currencies
ALTER TABLE public.wallets ADD CONSTRAINT wallets_currency_check 
CHECK (currency IN (
  'USD', 'GBP', 'EUR', 'USDC', 'USDT', 'AED', 'PKN', 'INR', 'NGN', 
  'CAD', 'MXN', 'CHF', 'SEK', 'NOK', 'DKK', 'PLN', 'CZK', 'HUF', 
  'RON', 'BGN', 'TRY', 'JPY', 'CNY', 'SGD', 'HKD', 'KRW', 'THB', 
  'MYR', 'IDR', 'PHP', 'VND', 'BDT', 'SAR', 'QAR', 'KWD', 'BHD', 
  'OMR', 'ILS', 'BRL', 'ARS', 'CLP', 'COP', 'PEN', 'ZAR', 'KES', 
  'GHS', 'EGP', 'MAD', 'TND', 'TZS', 'UGX', 'RWF', 'ETB'
));
