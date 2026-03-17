-- Create RPC to request a wallet with a $5 fee
CREATE OR REPLACE FUNCTION request_wallet_with_fee(
  p_currency TEXT
) RETURNS JSON AS $$
DECLARE
  v_user_id UUID;
  v_usd_wallet_id UUID;
  v_usd_balance NUMERIC;
  v_fee NUMERIC := 5.00;
  v_transaction_id UUID;
  v_new_wallet_id UUID;
BEGIN
  -- Get user ID
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  -- Check if wallet already exists
  IF EXISTS (SELECT 1 FROM public.wallets WHERE user_id = v_user_id AND currency = p_currency) THEN
    RAISE EXCEPTION 'Wallet for this currency already exists';
  END IF;

  -- Find USD wallet
  SELECT id, balance INTO v_usd_wallet_id, v_usd_balance
  FROM public.wallets
  WHERE user_id = v_user_id AND currency = 'USD'
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'USD wallet not found. A USD wallet is required to pay the request fee.';
  END IF;

  IF v_usd_balance < v_fee THEN
    RAISE EXCEPTION 'Insufficient USD balance. A $5 fee is required to request a new wallet.';
  END IF;

  -- Deduct fee
  UPDATE public.wallets
  SET balance = balance - v_fee
  WHERE id = v_usd_wallet_id;

  -- Record transaction for the fee
  INSERT INTO public.transactions (
    user_id, wallet_id, type, amount, currency, status, description
  ) VALUES (
    v_user_id, v_usd_wallet_id, 'withdrawal', v_fee, 'USD', 'completed', 'Wallet request fee for ' || p_currency
  ) RETURNING id INTO v_transaction_id;

  -- Create the new wallet (pending status)
  INSERT INTO public.wallets (
    user_id, currency, status, balance
  ) VALUES (
    v_user_id, p_currency, 'pending', 0
  ) RETURNING id INTO v_new_wallet_id;

  RETURN json_build_object('success', true, 'wallet_id', v_new_wallet_id, 'transaction_id', v_transaction_id);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
