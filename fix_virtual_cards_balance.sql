-- Ensure virtual_cards table exists with balance column
CREATE TABLE IF NOT EXISTS public.virtual_cards (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    card_number TEXT NOT NULL,
    expiry_month TEXT NOT NULL,
    expiry_year TEXT NOT NULL,
    cvv TEXT NOT NULL,
    billing_address TEXT,
    zip_code TEXT,
    balance NUMERIC(15, 2) DEFAULT 0.00,
    status TEXT DEFAULT 'Active' CHECK (status IN ('Active', 'Frozen', 'Deleted')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.virtual_cards ENABLE ROW LEVEL SECURITY;

-- Policies
DROP POLICY IF EXISTS "Users can view own cards" ON public.virtual_cards;
CREATE POLICY "Users can view own cards" ON public.virtual_cards FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own cards" ON public.virtual_cards;
CREATE POLICY "Users can update own cards" ON public.virtual_cards FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins can manage all cards" ON public.virtual_cards;
CREATE POLICY "Admins can manage all cards" ON public.virtual_cards 
FOR ALL 
USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'))
WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));

-- Add balance column if it doesn't exist (in case table already existed)
ALTER TABLE public.virtual_cards ADD COLUMN IF NOT EXISTS balance NUMERIC(15, 2) DEFAULT 0.00;
