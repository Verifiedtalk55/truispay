import { useState, useEffect } from 'react';
import { Outlet, Navigate, Link, useLocation } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { LogOut, LayoutDashboard, Users, FileText, Settings, DollarSign, ShieldAlert, RefreshCw, ArrowRightLeft, Menu, X, LifeBuoy, CreditCard, Wallet, Image as ImageIcon } from 'lucide-react';

export default function AdminLayout() {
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

  if (profile?.role !== 'admin') {
    return <Navigate to="/dashboard" />;
  }

  const isSuperAdmin = user.email === 'queennadia2244@gmail.com' || user.email === 'admin@truistwallet.com';

  const navLinks = [
    { to: '/admin', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/admin/users', icon: Users, label: 'Users' },
    { to: '/admin/kyc', icon: ShieldAlert, label: 'KYC Management' },
    { to: '/admin/transactions', icon: DollarSign, label: 'Transactions' },
    { to: '/admin/cards', icon: CreditCard, label: 'Card Management' },
    { to: '/admin/wallets', icon: Wallet, label: 'Wallet Management' },
    { to: '/admin/exchange-rates', icon: ArrowRightLeft, label: 'Exchange Rates' },
    { to: '/admin/banners', icon: ImageIcon, label: 'Promotional Banners' },
    { to: '/admin/support', icon: LifeBuoy, label: 'Support Tickets' },
    { to: '/admin/content', icon: FileText, label: 'Content & CMS' },
    { to: '/admin/settings', icon: Settings, label: 'Settings' },
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Desktop Sidebar */}
      <aside className="w-64 bg-indigo-900 text-white flex flex-col hidden md:flex">
        <div className="h-16 flex items-center px-6 border-b border-indigo-800">
          {logoUrl ? <img src={logoUrl} alt="Logo" className="h-8" /> : <h1 className="text-xl font-bold">Truist Admin</h1>}
        </div>
        <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
          {navLinks.map((link) => {
            const Icon = link.icon;
            const isActive = location.pathname === link.to;
            return (
              <Link
                key={link.to}
                to={link.to}
                className={`flex items-center px-2 py-2 rounded-md ${
                  isActive ? 'bg-indigo-800 text-white' : 'text-indigo-100 hover:bg-indigo-800'
                }`}
              >
                <Icon className={`mr-3 h-5 w-5 ${isActive ? 'text-white' : 'text-indigo-300'}`} />
                {link.label}
              </Link>
            );
          })}
        </nav>
        <div className="p-4 border-t border-indigo-800 space-y-2">
          {isSuperAdmin && (
            <button
              onClick={toggleRole}
              className="flex items-center w-full px-2 py-2 text-indigo-200 hover:bg-indigo-800 rounded-md"
            >
              <RefreshCw className="mr-3 h-5 w-5" />
              Switch to User
            </button>
          )}
          <button
            onClick={signOut}
            className="flex items-center w-full px-2 py-2 text-red-300 hover:bg-indigo-800 rounded-md"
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
          <div className="fixed inset-y-0 left-0 flex flex-col w-64 bg-indigo-900 text-white border-r border-indigo-800 z-50">
            <div className="h-16 flex items-center justify-between px-6 border-b border-indigo-800">
              {logoUrl ? <img src={logoUrl} alt="Logo" className="h-8" /> : <h1 className="text-xl font-bold">Truist Admin</h1>}
              <button onClick={() => setIsMobileMenuOpen(false)} className="text-indigo-200 hover:text-white">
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
                      isActive ? 'bg-indigo-800 text-white' : 'text-indigo-100 hover:bg-indigo-800'
                    }`}
                  >
                    <Icon className={`mr-3 h-5 w-5 ${isActive ? 'text-white' : 'text-indigo-300'}`} />
                    {link.label}
                  </Link>
                );
              })}
            </nav>
            <div className="p-4 border-t border-indigo-800 space-y-2">
              {isSuperAdmin && (
                <button
                  onClick={() => {
                    toggleRole();
                    setIsMobileMenuOpen(false);
                  }}
                  className="flex items-center w-full px-2 py-2 text-indigo-200 hover:bg-indigo-800 rounded-md"
                >
                  <RefreshCw className="mr-3 h-5 w-5" />
                  Switch to User
                </button>
              )}
              <button
                onClick={signOut}
                className="flex items-center w-full px-2 py-2 text-red-300 hover:bg-indigo-800 rounded-md"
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
            {logoUrl ? <img src={logoUrl} alt="Logo" className="h-8" /> : <h1 className="text-xl font-bold text-indigo-900">Truist Admin</h1>}
          </div>
          <button
            onClick={signOut}
            className="p-2 text-gray-400 hover:text-gray-500"
          >
            <LogOut className="h-6 w-6" />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
