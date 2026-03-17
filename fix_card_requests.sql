-- 1. Enable RLS on card_requests
ALTER TABLE public.card_requests ENABLE ROW LEVEL SECURITY;

-- 2. Allow users to view and insert their own requests
DROP POLICY IF EXISTS "Users can view own requests" ON public.card_requests;
CREATE POLICY "Users can view own requests" ON public.card_requests FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own requests" ON public.card_requests;
CREATE POLICY "Users can insert own requests" ON public.card_requests FOR INSERT WITH CHECK (auth.uid() = user_id);

-- 3. Allow admins to do EVERYTHING (Select, Insert, Update, Delete)
DROP POLICY IF EXISTS "Admins can do everything with requests" ON public.card_requests;
CREATE POLICY "Admins can do everything with requests" ON public.card_requests 
FOR ALL 
USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'))
WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));

-- 4. Virtual Cards Policies
ALTER TABLE public.virtual_cards ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view own cards" ON public.virtual_cards;
CREATE POLICY "Users can view own cards" ON public.virtual_cards FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Admins can manage all cards" ON public.virtual_cards;
CREATE POLICY "Admins can manage all cards" ON public.virtual_cards 
FOR ALL 
USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'))
WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));

-- 5. Ensure the user is an admin in the profiles table
UPDATE public.profiles SET role = 'admin' WHERE email = 'admin@truistwallet.com';

-- 6. Force update existing pending requests to Rejected (to clear user screens)
UPDATE public.card_requests SET request_status = 'Rejected' WHERE request_status = 'Pending';
