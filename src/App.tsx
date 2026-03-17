/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useEffect } from 'react';
import { supabase } from './lib/supabase';
import { useAuthStore } from './store/authStore';

// Layouts
import PublicLayout from './components/Layout/PublicLayout';
import UserLayout from './components/Layout/UserLayout';
import AdminLayout from './components/Layout/AdminLayout';

// Public Pages
import Home from './pages/public/Home';
import Blog from './pages/public/Blog';
import BlogPost from './pages/public/BlogPost';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import ContentPage from './pages/public/ContentPage';
import Privacy from './pages/public/Privacy';
import Terms from './pages/public/Terms';
import AcceptableUse from './pages/public/AcceptableUse';
import FAQ from './pages/public/FAQ';

// User Pages
import UserDashboard from './pages/user/Dashboard';
import Wallets from './pages/user/Wallets';
import Transfers from './pages/user/Transfers';
import Profile from './pages/user/Profile';
import Deposits from './pages/user/Deposits';
import Withdrawals from './pages/user/Withdrawals';
import Exchange from './pages/user/Exchange';
import UserSupport from './pages/user/Support';
import VirtualCards from './pages/user/VirtualCards';
import Transactions from './pages/user/Transactions';

// Admin Pages
import AdminDashboard from './pages/admin/Dashboard';
import AdminUsers from './pages/admin/Users';
import AdminTransactions from './pages/admin/Transactions';
import AdminKYC from './pages/admin/KYC';
import AdminContent from './pages/admin/Content';
import NewPost from './pages/admin/NewPost';
import EditPost from './pages/admin/EditPost';
import AdminSettings from './pages/admin/Settings';
import AdminExchangeRates from './pages/admin/ExchangeRates';
import AdminBanners from './pages/admin/Banners';
import AdminSupport from './pages/admin/Support';
import AdminCardManagement from './pages/admin/CardManagement';
import AdminWalletManagement from './pages/admin/WalletManagement';

export default function App() {
  const { setUser, fetchProfile, isLoading } = useAuthStore();

  useEffect(() => {
    // Check active sessions and sets the user
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchProfile(session.user.id);
      } else {
        useAuthStore.setState({ isLoading: false });
      }
    });

    // Listen for changes on auth state (logged in, signed out, etc.)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchProfile(session.user.id);
      } else {
        useAuthStore.setState({ profile: null, isLoading: false });
      }
    });

    return () => subscription.unsubscribe();
  }, [setUser, fetchProfile]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        {/* Public Routes */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/blog" element={<Blog />} />
          <Route path="/blog/:slug" element={<BlogPost />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/content/:slug" element={<ContentPage />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/acceptable-use" element={<AcceptableUse />} />
          <Route path="/faq" element={<FAQ />} />
        </Route>

        {/* User Routes */}
        <Route element={<UserLayout />}>
          <Route path="/dashboard" element={<UserDashboard />} />
          <Route path="/wallets" element={<Wallets />} />
          <Route path="/transfers" element={<Transfers />} />
          <Route path="/deposits" element={<Deposits />} />
          <Route path="/withdrawals" element={<Withdrawals />} />
          <Route path="/exchange" element={<Exchange />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/support" element={<UserSupport />} />
          <Route path="/virtual-cards" element={<VirtualCards />} />
          <Route path="/transactions" element={<Transactions />} />
        </Route>

        {/* Admin Routes */}
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminDashboard />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="transactions" element={<AdminTransactions />} />
          <Route path="kyc" element={<AdminKYC />} />
          <Route path="content" element={<AdminContent />} />
          <Route path="content/new" element={<NewPost />} />
          <Route path="content/edit/:id" element={<EditPost />} />
          <Route path="settings" element={<AdminSettings />} />
          <Route path="exchange-rates" element={<AdminExchangeRates />} />
          <Route path="banners" element={<AdminBanners />} />
          <Route path="support" element={<AdminSupport />} />
          <Route path="cards" element={<AdminCardManagement />} />
          <Route path="wallets" element={<AdminWalletManagement />} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
