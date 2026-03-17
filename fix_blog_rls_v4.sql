-- 1. Enable RLS on blog_posts
ALTER TABLE public.blog_posts ENABLE ROW LEVEL SECURITY;

-- 2. Drop all existing policies for blog_posts
DROP POLICY IF EXISTS "View blog posts" ON public.blog_posts;
DROP POLICY IF EXISTS "Admins can manage all blog posts" ON public.blog_posts;
DROP POLICY IF EXISTS "Authors can manage their own blog posts" ON public.blog_posts;
DROP POLICY IF EXISTS "Authenticated users can insert" ON public.blog_posts;
DROP POLICY IF EXISTS "Authors can delete their own blog posts" ON public.blog_posts;
DROP POLICY IF EXISTS "Anyone can view published posts" ON public.blog_posts;
DROP POLICY IF EXISTS "Admins can manage everything" ON public.blog_posts;

-- 3. Policy: Anyone can view published posts
CREATE POLICY "Anyone can view published posts" 
ON public.blog_posts FOR SELECT 
USING (is_published = true);

-- 4. Policy: Admins can do everything (using a more robust check including email)
CREATE POLICY "Admins can manage everything" 
ON public.blog_posts FOR ALL 
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role = 'admin'
  ) OR auth.jwt() ->> 'email' IN ('queennadia2244@gmail.com', 'admin@truistwallet.com')
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role = 'admin'
  ) OR auth.jwt() ->> 'email' IN ('queennadia2244@gmail.com', 'admin@truistwallet.com')
);

-- 5. Policy: Authenticated users can insert posts (explicitly allow all inserts for logged in users)
CREATE POLICY "Authenticated users can insert" 
ON public.blog_posts FOR INSERT 
TO authenticated
WITH CHECK (true);

-- 6. Policy: Authors can update/delete their own posts (as a fallback for non-admins)
CREATE POLICY "Authors can manage own posts" 
ON public.blog_posts FOR UPDATE 
TO authenticated
USING (auth.uid() = author_id)
WITH CHECK (auth.uid() = author_id);

CREATE POLICY "Authors can delete own posts" 
ON public.blog_posts FOR DELETE 
TO authenticated
USING (auth.uid() = author_id);

-- 7. Ensure storage bucket policies are also correct
-- Note: These might need to be run in the storage section or as a superuser
-- INSERT INTO storage.buckets (id, name, public) VALUES ('blog-images', 'blog-images', true) ON CONFLICT (id) DO NOTHING;

-- Policy for storage (if possible to run here)
-- CREATE POLICY "Public Access" ON storage.objects FOR SELECT USING (bucket_id = 'blog-images');
-- CREATE POLICY "Authenticated users can upload" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'blog-images' AND auth.role() = 'authenticated');
