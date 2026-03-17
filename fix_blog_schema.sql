-- Add missing columns to blog_posts if they don't exist
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='blog_posts' AND column_name='published_at') THEN
        ALTER TABLE public.blog_posts ADD COLUMN published_at TIMESTAMPTZ;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='blog_posts' AND column_name='is_published') THEN
        ALTER TABLE public.blog_posts ADD COLUMN is_published BOOLEAN DEFAULT false;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='blog_posts' AND column_name='excerpt') THEN
        ALTER TABLE public.blog_posts ADD COLUMN excerpt TEXT;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='blog_posts' AND column_name='seo_title') THEN
        ALTER TABLE public.blog_posts ADD COLUMN seo_title TEXT;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='blog_posts' AND column_name='seo_description') THEN
        ALTER TABLE public.blog_posts ADD COLUMN seo_description TEXT;
    END IF;
END $$;
