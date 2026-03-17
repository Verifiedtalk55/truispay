ALTER TABLE public.withdrawals DROP CONSTRAINT IF EXISTS withdrawals_status_check;
ALTER TABLE public.withdrawals ADD CONSTRAINT withdrawals_status_check CHECK (status IN ('pending', 'approved', 'rejected', 'refunded', 'completed', 'failed', 'cancelled', 'reversed'));

ALTER TABLE public.transactions DROP CONSTRAINT IF EXISTS transactions_status_check;
ALTER TABLE public.transactions ADD CONSTRAINT transactions_status_check CHECK (status IN ('pending', 'approved', 'rejected', 'refunded', 'completed', 'failed', 'cancelled', 'reversed'));

ALTER TABLE public.deposits DROP CONSTRAINT IF EXISTS deposits_status_check;
ALTER TABLE public.deposits ADD CONSTRAINT deposits_status_check CHECK (status IN ('pending', 'approved', 'rejected', 'refunded', 'completed', 'failed', 'cancelled', 'reversed'));

-- Also fix the RLS for wallets to allow the user to update their own wallet balance if needed, 
-- but we will use RPC for withdrawals to be secure.
