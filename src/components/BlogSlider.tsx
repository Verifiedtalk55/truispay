import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function BlogSlider() {
  const [posts, setPosts] = useState<any[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLatestPosts();
  }, []);

  useEffect(() => {
    if (posts.length > 0) {
      const timer = setInterval(() => {
        nextSlide();
      }, 5000);
      return () => clearInterval(timer);
    }
  }, [posts, currentIndex]);

  const fetchLatestPosts = async () => {
    try {
      const { data, error } = await supabase
        .from('blog_posts')
        .select('*')
        .eq('is_published', true)
        .order('published_at', { ascending: false })
        .limit(5);

      if (error) throw error;
      if (data) {
        setPosts(data);
      }
    } catch (error) {
      console.error('Error fetching posts for slider:', error);
    } finally {
      setLoading(false);
    }
  };

  const extractFirstImage = (html: string) => {
    const div = document.createElement('div');
    div.innerHTML = html;
    const img = div.querySelector('img');
    return img ? img.src : 'https://picsum.photos/seed/blog/800/300';
  };

  const nextSlide = () => {
    setCurrentIndex((prev) => (prev === posts.length - 1 ? 0 : prev + 1));
  };

  const prevSlide = () => {
    setCurrentIndex((prev) => (prev === 0 ? posts.length - 1 : prev - 1));
  };

  if (loading) {
    return (
      <div className="w-full h-[250px] max-w-4xl mx-auto mt-8 bg-gray-100 animate-pulse rounded-2xl flex items-center justify-center">
        <span className="text-gray-400">Loading insights...</span>
      </div>
    );
  }

  if (posts.length === 0) {
    return null;
  }

  const currentPost = posts[currentIndex];
  const imageUrl = extractFirstImage(currentPost.content);

  return (
    <div className="relative group max-w-4xl mx-auto mt-8 overflow-hidden rounded-2xl shadow-lg bg-white">
      <Link to={`/blog/${currentPost.slug}`} className="block relative h-[250px]">
        <img
          src={imageUrl}
          alt={currentPost.title}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-8 text-left">
          <h3 className="text-2xl md:text-3xl font-bold text-white mb-2">
            {currentPost.title}
          </h3>
          <p className="text-gray-200 line-clamp-2 text-sm md:text-base">
            {currentPost.excerpt || 'Read more about this insight...'}
          </p>
        </div>
      </Link>

      {/* Navigation Arrows */}
      <button
        onClick={(e) => { e.preventDefault(); prevSlide(); }}
        className="absolute left-4 top-1/2 -translate-y-1/2 bg-white/20 hover:bg-white/40 backdrop-blur-sm text-white p-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
      >
        <ChevronLeft className="h-6 w-6" />
      </button>
      <button
        onClick={(e) => { e.preventDefault(); nextSlide(); }}
        className="absolute right-4 top-1/2 -translate-y-1/2 bg-white/20 hover:bg-white/40 backdrop-blur-sm text-white p-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
      >
        <ChevronRight className="h-6 w-6" />
      </button>

      {/* Indicators */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex space-x-2">
        {posts.map((_, index) => (
          <button
            key={index}
            onClick={(e) => { e.preventDefault(); setCurrentIndex(index); }}
            className={`h-1.5 rounded-full transition-all ${
              index === currentIndex ? 'w-8 bg-white' : 'w-2 bg-white/50'
            }`}
          />
        ))}
      </div>
    </div>
  );
}
