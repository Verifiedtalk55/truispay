CREATE OR REPLACE FUNCTION process_currency_exchange_request(
  p_user_id UUID,
  p_from_wallet_id UUID,
  p_to_wallet_id UUID,
  p_amount NUMERIC,
  p_from_currency TEXT,
  p_to_currency TEXT,
  p_exchange_rate NUMERIC,
  p_fee_percentage NUMERIC,
  p_fee_amount NUMERIC,
  p_converted_amount NUMERIC
) RETURNS JSONB AS $$
DECLARE
  v_from_balance NUMERIC;
  v_transaction_id UUID;
BEGIN
  -- 1. Check if user owns the from_wallet and has enough balance
  SELECT balance INTO v_from_balance
  FROM public.wallets
  WHERE id = p_from_wallet_id AND user_id = p_user_id
  FOR UPDATE;

  IF v_from_balance IS NULL THEN
    RETURN jsonb_build_object('success', false, 'message', 'Source wallet not found');
  END IF;

  IF v_from_balance < p_amount THEN
    RETURN jsonb_build_object('success', false, 'message', 'Insufficient funds');
  END IF;

  -- 2. Deduct from source wallet
  UPDATE public.wallets
  SET balance = balance - p_amount,
      updated_at = NOW()
  WHERE id = p_from_wallet_id;

  -- 3. Create pending transaction
  INSERT INTO public.transactions (
    user_id,
    wallet_id,
    type,
    amount,
    currency,
    status,
    description,
    metadata
  ) VALUES (
    p_user_id,
    p_from_wallet_id,
    'conversion',
    p_amount,
    p_from_currency,
    'pending',
    'Convert ' || p_from_currency || ' to ' || p_to_currency,
    jsonb_build_object(
      'to_wallet_id', p_to_wallet_id,
      'to_currency', p_to_currency,
      'exchange_rate', p_exchange_rate,
      'fee_percentage', p_fee_percentage,
      'fee_amount', p_fee_amount,
      'converted_amount', p_converted_amount
    )
  ) RETURNING id INTO v_transaction_id;

  RETURN jsonb_build_object('success', true, 'transaction_id', v_transaction_id);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant access to authenticated users
GRANT EXECUTE ON FUNCTION process_currency_exchange_request TO authenticated;
