-- Create an RPC function to securely top up a virtual card
CREATE OR REPLACE FUNCTION top_up_virtual_card(
  p_wallet_id UUID,
  p_card_id UUID,
  p_amount NUMERIC
) RETURNS JSON AS $$
DECLARE
  v_user_id UUID;
  v_wallet_balance NUMERIC;
  v_card_balance NUMERIC;
  v_card_number TEXT;
BEGIN
  -- Get user ID
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  -- Verify wallet and get balance
  SELECT balance INTO v_wallet_balance
  FROM public.wallets
  WHERE id = p_wallet_id AND user_id = v_user_id AND currency = 'USD'
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Wallet not found or not authorized';
  END IF;

  IF v_wallet_balance < p_amount THEN
    RAISE EXCEPTION 'Insufficient balance';
  END IF;

  -- Verify card and get balance
  SELECT balance, card_number INTO v_card_balance, v_card_number
  FROM public.virtual_cards
  WHERE id = p_card_id AND user_id = v_user_id AND status != 'Deleted'
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Card not found or not authorized';
  END IF;

  -- Deduct from wallet
  UPDATE public.wallets
  SET balance = balance - p_amount
  WHERE id = p_wallet_id;

  -- Add to card
  UPDATE public.virtual_cards
  SET balance = COALESCE(balance, 0) + p_amount
  WHERE id = p_card_id;

  -- Record transaction
  INSERT INTO public.transactions (
    user_id, wallet_id, type, amount, currency, status, description
  ) VALUES (
    v_user_id, p_wallet_id, 'withdrawal', p_amount, 'USD', 'completed',
    'Card Deposit (Card ending in ' || right(v_card_number, 4) || ')'
  );

  RETURN json_build_object('success', true);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
