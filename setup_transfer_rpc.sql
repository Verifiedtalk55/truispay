-- RPC to perform internal transfer with transaction logging
CREATE OR REPLACE FUNCTION perform_internal_transfer(
    p_sender_id UUID,
    p_receiver_id UUID,
    p_amount NUMERIC,
    p_currency TEXT,
    p_recipient_details JSONB,
    p_purpose TEXT
) RETURNS VOID AS $$
DECLARE
    v_sender_wallet_id UUID;
    v_receiver_wallet_id UUID;
    v_sender_tx_id UUID;
    v_receiver_tx_id UUID;
BEGIN
    -- 1. Get and lock sender wallet
    SELECT id INTO v_sender_wallet_id FROM public.wallets 
    WHERE user_id = p_sender_id AND currency = p_currency 
    FOR UPDATE;

    IF v_sender_wallet_id IS NULL THEN
        RAISE EXCEPTION 'Sender wallet not found for currency %', p_currency;
    END IF;

    -- 2. Check balance
    IF (SELECT balance FROM public.wallets WHERE id = v_sender_wallet_id) < p_amount THEN
        RAISE EXCEPTION 'Insufficient balance';
    END IF;

    -- 3. Get and lock receiver wallet
    SELECT id INTO v_receiver_wallet_id FROM public.wallets 
    WHERE user_id = p_receiver_id AND currency = p_currency 
    FOR UPDATE;

    IF v_receiver_wallet_id IS NULL THEN
        RAISE EXCEPTION 'Receiver does not have a % wallet', p_currency;
    END IF;

    -- 4. Deduct from sender
    UPDATE public.wallets SET balance = balance - p_amount WHERE id = v_sender_wallet_id;

    -- 5. Add to receiver
    UPDATE public.wallets SET balance = balance + p_amount WHERE id = v_receiver_wallet_id;

    -- 6. Create transaction for sender
    INSERT INTO public.transactions (user_id, wallet_id, type, amount, currency, status, description)
    VALUES (p_sender_id, v_sender_wallet_id, 'transfer_out', p_amount, p_currency, 'completed', 'Transfer to ' || (p_recipient_details->>'email'))
    RETURNING id INTO v_sender_tx_id;

    -- 7. Create transaction for receiver
    INSERT INTO public.transactions (user_id, wallet_id, type, amount, currency, status, description)
    VALUES (p_receiver_id, v_receiver_wallet_id, 'transfer_in', p_amount, p_currency, 'completed', 'Transfer from ' || (SELECT email FROM public.profiles WHERE id = p_sender_id))
    RETURNING id INTO v_receiver_tx_id;

    -- 8. Create transfer record
    INSERT INTO public.transfers (transaction_id, sender_id, receiver_id, amount, currency, type, recipient_details, purpose, status)
    VALUES (v_sender_tx_id, p_sender_id, p_receiver_id, p_amount, p_currency, 'internal', p_recipient_details, p_purpose, 'completed');

END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
