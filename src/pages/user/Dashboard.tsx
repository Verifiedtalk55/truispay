import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { ArrowUpRight, ArrowDownRight, Activity, Plus, Send, Building, CreditCard, History as HistoryIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatCurrency } from '../../utils/format';
import { CURRENCY_INFO } from '../../utils/currencies';

import BannerCarousel from '../../components/Dashboard/BannerCarousel';

interface Wallet {
  id: string;
  currency: string;
  balance: number;
}

interface Transaction {
  id: string;
  type: string;
  amount: number;
  currency: string;
  status: string;
  created_at: string;
}

export default function UserDashboard() {
  const { user, profile } = useAuthStore();
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalBalanceUsd, setTotalBalanceUsd] = useState(0);

  useEffect(() => {
    if (user) {
      fetchDashboardData();
      
      // Subscribe to wallet changes
      const walletSubscription = supabase
        .channel('wallet_changes')
        .on('postgres_changes', { 
          event: '*', 
          schema: 'public', 
          table: 'wallets',
          filter: `user_id=eq.${user.id}`
        }, () => {
          fetchDashboardData();
        })
        .subscribe();

      // Subscribe to exchange rate changes
      const rateSubscription = supabase
        .channel('rate_changes')
        .on('postgres_changes', { 
          event: '*', 
          schema: 'public', 
          table: 'exchange_rates'
        }, () => {
          fetchDashboardData();
        })
        .subscribe();

      return () => {
        walletSubscription.unsubscribe();
        rateSubscription.unsubscribe();
      };
    }
  }, [user]);

  const fetchDashboardData = async () => {
    try {
      // Fetch wallets
      const { data: walletsData } = await supabase
        .from('wallets')
        .select('*')
        .eq('user_id', user?.id);
      
      if (walletsData) {
        setWallets(walletsData);
        
        // Fetch all active exchange rates to calculate total balance more accurately
        const { data: ratesData } = await supabase
          .from('exchange_rates')
          .select('from_currency, to_currency, rate')
          .eq('is_active', true);
        
        const rates: Record<string, number> = {};
        
        // First pass: Direct rates to USD
        ratesData?.forEach(r => {
          if (r.to_currency === 'USD') {
            rates[r.from_currency] = Number(r.rate);
          }
        });
        
        // Second pass: Inverse rates (if USD -> CUR exists but CUR -> USD doesn't)
        ratesData?.forEach(r => {
          if (r.from_currency === 'USD' && !rates[r.to_currency]) {
            rates[r.to_currency] = 1 / Number(r.rate);
          }
        });
        
        rates['USD'] = 1;

        const total = walletsData.reduce((acc, w) => {
          const rate = rates[w.currency];
          // If no direct or inverse rate found, try to find any path (simplified: just use 0 for now but log it)
          if (rate === undefined) {
            console.warn(`No exchange rate found for ${w.currency} to USD`);
          }
          return acc + (Number(w.balance) * (rate || 0));
        }, 0);
        setTotalBalanceUsd(total);
      }

      // Fetch recent transactions
      const { data: txData } = await supabase
        .from('transactions')
        .select('*')
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false })
        .limit(5);

      if (txData) setTransactions(txData);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-full">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Header & Total Balance */}
      <div className="bg-gradient-to-br from-gray-900 to-indigo-900 rounded-3xl p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 rounded-full bg-white opacity-5 blur-3xl"></div>
        <div className="absolute bottom-0 left-0 -ml-16 -mb-16 w-48 h-48 rounded-full bg-indigo-500 opacity-20 blur-2xl"></div>
        
        <div className="relative z-10">
          <p className="text-indigo-200 font-medium tracking-wide text-xs uppercase">Total Balance</p>
          <h1 className="text-3xl font-semibold mt-1 tracking-tight">
            ${totalBalanceUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </h1>
          <p className="text-indigo-200 mt-1 text-xs">Welcome back, {profile?.full_name}</p>

          {/* Wallets Slider */}
          <div className="mt-8">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-medium text-indigo-100 uppercase tracking-wider">Your Wallets</h2>
              <Link to="/wallets" className="text-xs font-medium text-indigo-300 hover:text-white transition-colors">View All</Link>
            </div>
            <div className="flex overflow-x-auto gap-3 pb-2 snap-x [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
              {wallets.map((wallet) => (
                <div key={wallet.id} className="snap-start shrink-0 bg-white/10 backdrop-blur-sm border border-white/10 rounded-xl p-2.5 w-28 hover:bg-white/20 transition-colors">
                  <div className="flex justify-between items-start mb-1.5">
                    <span className="text-[10px] text-indigo-200 font-medium">
                      {CURRENCY_INFO[wallet.currency]?.flag || '🌍'} {wallet.currency}
                    </span>
                    <CreditCard className="h-3 w-3 text-indigo-300" />
                  </div>
                  <p className="text-xs font-semibold text-white">
                    {formatCurrency(wallet.balance, wallet.currency)}
                  </p>
                </div>
              ))}
              {wallets.length === 0 && (
                <div className="w-full bg-white/5 p-3 rounded-xl border border-dashed border-white/20 text-center">
                  <p className="text-[10px] text-indigo-200">No wallets found.</p>
                </div>
              )}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex gap-4 mt-8">
            <Link to="/deposits" className="flex flex-col items-center justify-center bg-white/10 hover:bg-white/20 transition-colors rounded-2xl p-4 w-24 backdrop-blur-sm border border-white/10">
              <Plus className="h-6 w-6 mb-2" />
              <span className="text-xs font-medium">Add Money</span>
            </Link>
            <Link to="/transfers" className="flex flex-col items-center justify-center bg-white/10 hover:bg-white/20 transition-colors rounded-2xl p-4 w-24 backdrop-blur-sm border border-white/10">
              <Send className="h-6 w-6 mb-2" />
              <span className="text-xs font-medium">Transfer</span>
            </Link>
            <Link to="/withdrawals" className="flex flex-col items-center justify-center bg-white/10 hover:bg-white/20 transition-colors rounded-2xl p-4 w-24 backdrop-blur-sm border border-white/10">
              <ArrowUpRight className="h-6 w-6 mb-2" />
              <span className="text-xs font-medium">Withdraw</span>
            </Link>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8">
        {/* Recent Activity */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900">Recent Activity</h2>
            <Link to="/transactions" className="p-2 text-gray-400 hover:text-indigo-600 transition-colors">
              <HistoryIcon className="h-5 w-5" />
            </Link>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <ul className="divide-y divide-gray-50">
              {transactions.map((transaction) => (
                <li key={transaction.id} className="p-4 hover:bg-gray-50 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className={`p-2.5 rounded-xl ${
                        transaction.type === 'deposit' ? 'bg-green-50 text-green-600' :
                        transaction.type === 'withdrawal' ? 'bg-gray-100 text-gray-900' :
                        'bg-indigo-50 text-indigo-600'
                      }`}>
                        {transaction.type === 'deposit' ? <ArrowDownRight className="h-5 w-5" /> :
                         transaction.type === 'withdrawal' ? <ArrowUpRight className="h-5 w-5" /> :
                         <Send className="h-5 w-5" />}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-gray-900 capitalize">
                          {transaction.description || (transaction.type ? transaction.type.replace('_', ' ') : 'Transaction')}
                        </p>
                        <p className="text-xs text-gray-500 mt-0.5">{new Date(transaction.created_at).toLocaleDateString()}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`text-sm font-semibold ${
                        transaction.type === 'deposit' ? 'text-green-600' : 'text-gray-900'
                      }`}>
                        {transaction.type === 'deposit' ? '+' : '-'}{formatCurrency(transaction.amount, transaction.currency)}
                      </p>
                      <p className={`text-xs font-medium mt-0.5 ${
                        transaction.status === 'completed' ? 'text-green-600' :
                        transaction.status === 'pending' ? 'text-yellow-600' :
                        'text-red-600'
                      }`}>
                        {transaction.status}
                      </p>
                    </div>
                  </div>
                </li>
              ))}
              {transactions.length === 0 && (
                <li className="p-8 text-center text-gray-500 text-sm">
                  No recent activity.
                </li>
              )}
            </ul>
          </div>
        </div>

        {/* Promotional Banner Carousel */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900">Special Offers</h2>
          </div>
          <BannerCarousel />
        </div>
      </div>
    </div>
  );
}

