-- 1. Fix Check Constraints for Statuses
ALTER TABLE public.withdrawals DROP CONSTRAINT IF EXISTS withdrawals_status_check;
ALTER TABLE public.withdrawals ADD CONSTRAINT withdrawals_status_check CHECK (status IN ('pending', 'approved', 'rejected', 'refunded', 'completed', 'failed', 'cancelled', 'reversed'));

ALTER TABLE public.transactions DROP CONSTRAINT IF EXISTS transactions_status_check;
ALTER TABLE public.transactions ADD CONSTRAINT transactions_status_check CHECK (status IN ('pending', 'approved', 'rejected', 'refunded', 'completed', 'failed', 'cancelled', 'reversed'));

ALTER TABLE public.deposits DROP CONSTRAINT IF EXISTS deposits_status_check;
ALTER TABLE public.deposits ADD CONSTRAINT deposits_status_check CHECK (status IN ('pending', 'approved', 'rejected', 'refunded', 'completed', 'failed', 'cancelled', 'reversed'));

-- 2. Create RPC for Secure Withdrawals
CREATE OR REPLACE FUNCTION process_withdrawal_request(
  p_wallet_id UUID,
  p_amount NUMERIC,
  p_currency TEXT,
  p_bank_name TEXT,
  p_account_name TEXT,
  p_account_number TEXT,
  p_routing_number TEXT
) RETURNS JSON AS $$
DECLARE
  v_user_id UUID;
  v_wallet_balance NUMERIC;
  v_transaction_id UUID;
BEGIN
  -- Get user ID
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  -- Verify wallet and get balance
  SELECT balance INTO v_wallet_balance
  FROM public.wallets
  WHERE id = p_wallet_id AND user_id = v_user_id AND currency = p_currency
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Wallet not found or not authorized';
  END IF;

  IF v_wallet_balance < p_amount THEN
    RAISE EXCEPTION 'Insufficient balance';
  END IF;

  -- Deduct from wallet immediately (optimistic lock)
  UPDATE public.wallets
  SET balance = balance - p_amount
  WHERE id = p_wallet_id;

  -- Record transaction
  INSERT INTO public.transactions (
    user_id, wallet_id, type, amount, currency, status, description
  ) VALUES (
    v_user_id, p_wallet_id, 'withdrawal', p_amount, p_currency, 'pending',
    'Withdrawal to ' || p_bank_name || ' ending in ' || right(p_account_number, 4)
  ) RETURNING id INTO v_transaction_id;

  -- Record withdrawal request
  INSERT INTO public.withdrawals (
    transaction_id, user_id, amount, currency, bank_details, status
  ) VALUES (
    v_transaction_id, v_user_id, p_amount, p_currency, 
    jsonb_build_object(
      'bankName', p_bank_name,
      'accountName', p_account_name,
      'accountNumber', p_account_number,
      'routingNumber', p_routing_number
    ),
    'pending'
  );

  RETURN json_build_object('success', true, 'transaction_id', v_transaction_id);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
