-- Create RPC to reject a wallet request and refund the $5 fee
CREATE OR REPLACE FUNCTION reject_wallet_request(
  p_wallet_id UUID
) RETURNS JSON AS $$
DECLARE
  v_user_id UUID;
  v_currency TEXT;
  v_status TEXT;
  v_usd_wallet_id UUID;
  v_fee NUMERIC := 5.00;
  v_transaction_id UUID;
BEGIN
  -- Get wallet details
  SELECT user_id, currency, status INTO v_user_id, v_currency, v_status
  FROM public.wallets
  WHERE id = p_wallet_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Wallet not found';
  END IF;

  IF v_status != 'pending' THEN
    RAISE EXCEPTION 'Only pending wallet requests can be rejected';
  END IF;

  -- Find USD wallet
  SELECT id INTO v_usd_wallet_id
  FROM public.wallets
  WHERE user_id = v_user_id AND currency = 'USD'
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'USD wallet not found for refund';
  END IF;

  -- Refund fee
  UPDATE public.wallets
  SET balance = balance + v_fee
  WHERE id = v_usd_wallet_id;

  -- Record transaction for the refund
  INSERT INTO public.transactions (
    user_id, wallet_id, type, amount, currency, status, description
  ) VALUES (
    v_user_id, v_usd_wallet_id, 'deposit', v_fee, 'USD', 'completed', 'Refund for rejected ' || v_currency || ' wallet request'
  ) RETURNING id INTO v_transaction_id;

  -- Delete the pending wallet
  DELETE FROM public.wallets
  WHERE id = p_wallet_id;

  RETURN json_build_object('success', true, 'transaction_id', v_transaction_id);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
