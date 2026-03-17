-- 1. Enable RLS
ALTER TABLE public.blog_posts ENABLE ROW LEVEL SECURITY;

-- 2. Drop all existing policies to ensure a clean state
DROP POLICY IF EXISTS "View blog posts" ON public.blog_posts;
DROP POLICY IF EXISTS "Admins can manage all blog posts" ON public.blog_posts;
DROP POLICY IF EXISTS "Authors can manage their own blog posts" ON public.blog_posts;
DROP POLICY IF EXISTS "Authenticated users can insert" ON public.blog_posts;

-- 3. Policy: Anyone can view published posts, Admins can view all
CREATE POLICY "View blog posts" ON public.blog_posts 
FOR SELECT USING (is_published = true OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));

-- 4. Policy: Admins can do anything
CREATE POLICY "Admins can manage all blog posts" ON public.blog_posts 
FOR ALL 
USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')) 
WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));

-- 5. Policy: Authenticated users can insert posts
CREATE POLICY "Authenticated users can insert" ON public.blog_posts 
FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- 6. Policy: Authors can update/delete their own posts
CREATE POLICY "Authors can manage their own blog posts" ON public.blog_posts 
FOR UPDATE USING (auth.uid() = author_id) 
WITH CHECK (auth.uid() = author_id);

CREATE POLICY "Authors can delete their own blog posts" ON public.blog_posts 
FOR DELETE USING (auth.uid() = author_id);
