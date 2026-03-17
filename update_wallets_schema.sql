-- Update wallets table to support new currencies, status, and deposit instructions

-- 1. Drop existing currency check constraint
ALTER TABLE public.wallets DROP CONSTRAINT IF EXISTS wallets_currency_check;

-- 2. Add new currency check constraint including new currencies
ALTER TABLE public.wallets ADD CONSTRAINT wallets_currency_check 
CHECK (currency IN (
  'USD', 'GBP', 'EUR', 'USDC', 'USDT', 'AED', 'PKN', 'INR', 'NGN', 
  'CAD', 'MXN', 'CHF', 'SEK', 'NOK', 'DKK', 'PLN', 'CZK', 'HUF', 
  'RON', 'BGN', 'TRY', 'JPY', 'CNY', 'SGD', 'HKD', 'KRW', 'THB', 
  'MYR', 'IDR', 'PHP', 'VND', 'BDT', 'SAR', 'QAR', 'KWD', 'BHD', 
  'OMR', 'ILS', 'BRL', 'ARS', 'CLP', 'COP', 'PEN', 'ZAR', 'KES', 
  'GHS', 'EGP', 'MAD', 'TND', 'TZS', 'UGX', 'RWF', 'ETB'
));

-- 3. Add status column
ALTER TABLE public.wallets ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'active' CHECK (status IN ('pending', 'active', 'inactive'));

-- 4. Add deposit_instructions column
ALTER TABLE public.wallets ADD COLUMN IF NOT EXISTS deposit_instructions TEXT;

-- 5. Update process_withdrawal_request_v2 to only allow active wallets
CREATE OR REPLACE FUNCTION process_withdrawal_request_v2(
  p_wallet_id UUID,
  p_amount NUMERIC,
  p_currency TEXT,
  p_details JSONB
) RETURNS JSON AS $$
DECLARE
  v_user_id UUID;
  v_wallet_balance NUMERIC;
  v_wallet_status TEXT;
  v_transaction_id UUID;
  v_description TEXT;
BEGIN
  -- Get user ID
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  -- Verify wallet and get balance
  SELECT balance, status INTO v_wallet_balance, v_wallet_status
  FROM public.wallets
  WHERE id = p_wallet_id AND user_id = v_user_id AND currency = p_currency
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Wallet not found or not authorized';
  END IF;

  IF v_wallet_status != 'active' THEN
    RAISE EXCEPTION 'Wallet is not active';
  END IF;

  IF v_wallet_balance < p_amount THEN
    RAISE EXCEPTION 'Insufficient balance';
  END IF;

  -- Deduct from wallet immediately (optimistic lock)
  UPDATE public.wallets
  SET balance = balance - p_amount
  WHERE id = p_wallet_id;

  -- Determine description based on details
  IF p_details ? 'bankName' THEN
    v_description := 'Withdrawal to ' || (p_details->>'bankName') || ' ending in ' || right(p_details->>'accountNumber', 4);
  ELSIF p_details ? 'walletAddress' THEN
    v_description := 'Crypto withdrawal to ' || left(p_details->>'walletAddress', 6) || '...' || right(p_details->>'walletAddress', 4);
  ELSE
    v_description := 'Withdrawal';
  END IF;

  -- Record transaction
  INSERT INTO public.transactions (
    user_id, wallet_id, type, amount, currency, status, description
  ) VALUES (
    v_user_id, p_wallet_id, 'withdrawal', p_amount, p_currency, 'pending', v_description
  ) RETURNING id INTO v_transaction_id;

  -- Record withdrawal request
  INSERT INTO public.withdrawals (
    transaction_id, user_id, amount, currency, bank_details, status
  ) VALUES (
    v_transaction_id, v_user_id, p_amount, p_currency, p_details, 'pending'
  );

  RETURN json_build_object('success', true, 'transaction_id', v_transaction_id);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
