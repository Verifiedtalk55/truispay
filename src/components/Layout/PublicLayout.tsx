import { Outlet, Link } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Wallet } from 'lucide-react';

export default function PublicLayout() {
  const [logoUrl, setLogoUrl] = useState('');

  useEffect(() => {
    fetchLogo();
  }, []);

  const fetchLogo = async () => {
    const { data } = await supabase.from('settings').select('value').eq('key', 'logo_url').single();
    if (data) setLogoUrl(data.value);
  };

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <header className="bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center">
              <Link to="/" className="flex items-center gap-2">
                {logoUrl ? <img src={logoUrl} alt="Logo" className="h-8" /> : <Wallet className="h-8 w-8 text-indigo-600" />}
                <span className="text-xl font-bold text-gray-900">Truist Wallet</span>
              </Link>
            </div>
            <div className="flex items-center space-x-4">
              <Link to="/login" className="text-gray-500 hover:text-gray-900 font-medium">
                Log in
              </Link>
              <Link
                to="/register"
                className="bg-indigo-600 text-white px-4 py-2 rounded-md font-medium hover:bg-indigo-700 transition-colors"
              >
                Sign up
              </Link>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="bg-gray-900 text-gray-300 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <div>
              <h4 className="text-white font-semibold mb-4">PRODUCTS</h4>
              <ul className="space-y-2 text-sm">
                <li><Link to="/content/transfer">Money transfer</Link></li>
                <li><Link to="/content/exchange">Currency exchange</Link></li>
                <li><Link to="/content/accounts">Foreign accounts</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-4">COMPANY</h4>
              <ul className="space-y-2 text-sm">
                <li><Link to="/content/about">About us</Link></li>
                <li><Link to="/content/careers">Careers</Link></li>
                <li><Link to="/content/blog">Blog</Link></li>
                <li><Link to="/content/press">Press</Link></li>
                <li><Link to="/content/contact">Contact</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-4">LIFESTYLE</h4>
              <ul className="space-y-2 text-sm">
                <li><Link to="/content/freelancers">For freelancers</Link></li>
                <li><Link to="/content/nomads">For digital nomads</Link></li>
                <li><Link to="/content/travellers">For travellers</Link></li>
                <li><Link to="/content/community">Join our community</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-4">LEGAL</h4>
              <ul className="space-y-2 text-sm">
                <li><Link to="/privacy">Privacy policy</Link></li>
                <li><Link to="/terms">Terms of service</Link></li>
                <li><Link to="/acceptable-use">Acceptable use policy</Link></li>
                <li><Link to="/faq">FAQ</Link></li>
              </ul>
            </div>
          </div>
          <div className="mt-12 pt-8 border-t border-gray-800 text-center text-sm">
            <p>&copy; {new Date().getFullYear()} Truist Wallet. All rights reserved.</p>
            <p className="mt-2 text-xs text-gray-500">TRUIST WALLET IS A WALLET TECHNOLOGY, NOT A BANK.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
