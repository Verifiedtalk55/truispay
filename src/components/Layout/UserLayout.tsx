import { useState, useEffect } from 'react';
import { Outlet, Navigate, Link, useLocation } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { LogOut, LayoutDashboard, Wallet, ArrowRightLeft, Settings, User, RefreshCw, Menu, X, LifeBuoy, CreditCard, History as HistoryIcon, Home, MoreHorizontal } from 'lucide-react';

export default function UserLayout() {
  const { user, profile, signOut, toggleRole } = useAuthStore();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [logoUrl, setLogoUrl] = useState('');
  const location = useLocation();

  useEffect(() => {
    fetchLogo();
  }, []);

  const fetchLogo = async () => {
    const { data } = await supabase.from('settings').select('value').eq('key', 'logo_url').single();
    if (data) setLogoUrl(data.value);
  };

  if (!user) {
    return <Navigate to="/login" />;
  }

  if (profile?.role === 'admin') {
    return <Navigate to="/admin" />;
  }

  const isSuperAdmin = user.email === 'queennadia2244@gmail.com' || user.email === 'admin@truistwallet.com';

  const navLinks = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/wallets', icon: Wallet, label: 'Wallets' },
    { to: '/virtual-cards', icon: CreditCard, label: 'Virtual Cards' },
    { to: '/exchange', icon: RefreshCw, label: 'Exchange' },
    { to: '/transfers', icon: ArrowRightLeft, label: 'Transfers' },
    { to: '/transactions', icon: HistoryIcon, label: 'Transactions' },
    { to: '/profile', icon: User, label: 'Profile & KYC' },
    { to: '/support', icon: LifeBuoy, label: 'Support Tickets' },
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Desktop Sidebar */}
      <aside className="w-64 bg-white border-r border-gray-200 hidden md:flex flex-col">
        <div className="h-16 flex items-center px-6 border-b border-gray-200">
          {logoUrl ? <img src={logoUrl} alt="Logo" className="h-8" /> : <h1 className="text-xl font-bold text-indigo-600">Truist Wallet</h1>}
        </div>
        <nav className="flex-1 px-4 py-6 space-y-1">
          {navLinks.map((link) => {
            const Icon = link.icon;
            const isActive = location.pathname === link.to;
            return (
              <Link
                key={link.to}
                to={link.to}
                className={`flex items-center px-2 py-2 rounded-md ${
                  isActive ? 'bg-indigo-50 text-indigo-700' : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <Icon className={`mr-3 h-5 w-5 ${isActive ? 'text-indigo-700' : 'text-gray-400'}`} />
                {link.label}
              </Link>
            );
          })}
        </nav>
        <div className="p-4 border-t border-gray-200 space-y-2">
          {isSuperAdmin && (
            <button
              onClick={toggleRole}
              className="flex items-center w-full px-2 py-2 text-indigo-600 hover:bg-indigo-50 rounded-md"
            >
              <RefreshCw className="mr-3 h-5 w-5" />
              Switch to Admin
            </button>
          )}
          <button
            onClick={signOut}
            className="flex items-center w-full px-2 py-2 text-red-600 hover:bg-red-50 rounded-md"
          >
            <LogOut className="mr-3 h-5 w-5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="fixed inset-0 bg-gray-600 bg-opacity-75" onClick={() => setIsMobileMenuOpen(false)}></div>
          <div className="fixed inset-y-0 left-0 flex flex-col w-64 bg-white border-r border-gray-200 z-50">
            <div className="h-16 flex items-center justify-between px-6 border-b border-gray-200">
              {logoUrl ? <img src={logoUrl} alt="Logo" className="h-8" /> : <h1 className="text-xl font-bold text-indigo-600">Truist Wallet</h1>}
              <button onClick={() => setIsMobileMenuOpen(false)} className="text-gray-500 hover:text-gray-700">
                <X className="h-6 w-6" />
              </button>
            </div>
            <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
              {navLinks.map((link) => {
                const Icon = link.icon;
                const isActive = location.pathname === link.to;
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={`flex items-center px-2 py-2 rounded-md ${
                      isActive ? 'bg-indigo-50 text-indigo-700' : 'text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    <Icon className={`mr-3 h-5 w-5 ${isActive ? 'text-indigo-700' : 'text-gray-400'}`} />
                    {link.label}
                  </Link>
                );
              })}
            </nav>
            <div className="p-4 border-t border-gray-200 space-y-2">
              {isSuperAdmin && (
                <button
                  onClick={() => {
                    toggleRole();
                    setIsMobileMenuOpen(false);
                  }}
                  className="flex items-center w-full px-2 py-2 text-indigo-600 hover:bg-indigo-50 rounded-md"
                >
                  <RefreshCw className="mr-3 h-5 w-5" />
                  Switch to Admin
                </button>
              )}
              <button
                onClick={signOut}
                className="flex items-center w-full px-2 py-2 text-red-600 hover:bg-red-50 rounded-md"
              >
                <LogOut className="mr-3 h-5 w-5" />
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-4 sm:px-6 lg:px-8 md:hidden">
          <div className="flex items-center">
            <button
              onClick={() => setIsMobileMenuOpen(true)}
              className="p-2 -ml-2 mr-2 text-gray-500 hover:text-gray-700"
            >
              <Menu className="h-6 w-6" />
            </button>
            {logoUrl ? <img src={logoUrl} alt="Logo" className="h-8" /> : <h1 className="text-xl font-bold text-indigo-600">Truist Wallet</h1>}
          </div>
          <button
            onClick={signOut}
            className="p-2 text-gray-400 hover:text-gray-500"
          >
            <LogOut className="h-6 w-6" />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 pb-20 md:pb-8">
          <Outlet />
        </div>

        {/* Bottom Navigation for Mobile */}
        <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 flex justify-around items-center h-16 z-30">
          <Link
            to="/dashboard"
            className={`flex flex-col items-center justify-center w-full h-full ${
              location.pathname === '/dashboard' ? 'text-indigo-600' : 'text-gray-500'
            }`}
          >
            <Home className="h-6 w-6" />
            <span className="text-[10px] mt-1">Home</span>
          </Link>
          <Link
            to="/virtual-cards"
            className={`flex flex-col items-center justify-center w-full h-full ${
              location.pathname === '/virtual-cards' ? 'text-indigo-600' : 'text-gray-500'
            }`}
          >
            <CreditCard className="h-6 w-6" />
            <span className="text-[10px] mt-1">Card</span>
          </Link>
          <Link
            to="/exchange"
            className={`flex flex-col items-center justify-center w-full h-full ${
              location.pathname === '/exchange' ? 'text-indigo-600' : 'text-gray-500'
            }`}
          >
            <RefreshCw className="h-6 w-6" />
            <span className="text-[10px] mt-1">Exchange</span>
          </Link>
          <button
            onClick={() => setIsMobileMenuOpen(true)}
            className="flex flex-col items-center justify-center w-full h-full text-gray-500"
          >
            <MoreHorizontal className="h-6 w-6" />
            <span className="text-[10px] mt-1">More</span>
          </button>
        </nav>
      </main>
    </div>
  );
}
