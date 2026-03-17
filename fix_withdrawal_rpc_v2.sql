CREATE OR REPLACE FUNCTION process_withdrawal_request_v2(
  p_wallet_id UUID,
  p_amount NUMERIC,
  p_currency TEXT,
  p_details JSONB
) RETURNS JSON AS $$
DECLARE
  v_user_id UUID;
  v_wallet_balance NUMERIC;
  v_transaction_id UUID;
  v_description TEXT;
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
