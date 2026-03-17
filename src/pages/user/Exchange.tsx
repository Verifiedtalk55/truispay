import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { RefreshCw, ArrowRight, Loader2, CheckCircle } from 'lucide-react';
import { formatCurrency } from '../../utils/format';
import { CURRENCY_INFO } from '../../utils/currencies';

interface Wallet {
  id: string;
  currency: string;
  balance: number;
}

interface ExchangeRate {
  id: string;
  from_currency: string;
  to_currency: string;
  rate: number;
  fee_percentage: number;
}

export default function Exchange() {
  const { user } = useAuthStore();
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [rates, setRates] = useState<ExchangeRate[]>([]);
  
  const [fromCurrency, setFromCurrency] = useState('USD');
  const [toCurrency, setToCurrency] = useState('EUR');
  const [amount, setAmount] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) {
      fetchData();
      
      // Subscribe to wallet changes
      const walletSubscription = supabase
        .channel('exchange_wallet_changes')
        .on('postgres_changes', { 
          event: '*', 
          schema: 'public', 
          table: 'wallets',
          filter: `user_id=eq.${user.id}`
        }, () => {
          fetchData();
        })
        .subscribe();

      // Subscribe to exchange rate changes
      const rateSubscription = supabase
        .channel('exchange_rate_changes')
        .on('postgres_changes', { 
          event: '*', 
          schema: 'public', 
          table: 'exchange_rates'
        }, () => {
          fetchData();
        })
        .subscribe();

      return () => {
        walletSubscription.unsubscribe();
        rateSubscription.unsubscribe();
      };
    }
  }, [user]);

  const fetchData = async () => {
    // Fetch wallets
    const { data: wData } = await supabase
      .from('wallets')
      .select('*')
      .eq('user_id', user?.id);
    
    if (wData) setWallets(wData);

    // Fetch exchange rates
    const { data: rData } = await supabase
      .from('exchange_rates')
      .select('*')
      .eq('is_active', true);
      
    if (rData) setRates(rData);
  };

  const fromWallet = wallets.find(w => w.currency === fromCurrency);
  const toWallet = wallets.find(w => w.currency === toCurrency);
  
  // Find applicable rate
  const applicableRate = rates.find(r => r.from_currency === fromCurrency && r.to_currency === toCurrency);
  
  const exchangeRate = applicableRate?.rate || 0;
  const feePercentage = applicableRate?.fee_percentage || 0;
  
  const parsedAmount = Number(amount) || 0;
  const feeAmount = parsedAmount * (feePercentage / 100);
  const amountAfterFee = parsedAmount - feeAmount;
  const convertedAmount = amountAfterFee * exchangeRate;

  const handleExchange = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    if (!fromWallet) {
      setError(`You do not have a ${fromCurrency} wallet.`);
      setLoading(false);
      return;
    }

    if (!toWallet) {
      setError(`You do not have a ${toCurrency} wallet. Please create one first.`);
      setLoading(false);
      return;
    }

    if (parsedAmount <= 0) {
      setError('Please enter a valid amount.');
      setLoading(false);
      return;
    }

    if (parsedAmount > fromWallet.balance) {
      setError('Insufficient funds.');
      setLoading(false);
      return;
    }

    if (!applicableRate) {
      setError('Exchange rate not available for this pair.');
      setLoading(false);
      return;
    }

    try {
      // Use RPC for atomic exchange request with immediate deduction
      const { data, error: rpcError } = await supabase.rpc('process_currency_exchange_request', {
        p_user_id: user?.id,
        p_from_wallet_id: fromWallet.id,
        p_to_wallet_id: toWallet.id,
        p_amount: parsedAmount,
        p_from_currency: fromCurrency,
        p_to_currency: toCurrency,
        p_exchange_rate: exchangeRate,
        p_fee_percentage: feePercentage,
        p_fee_amount: feeAmount,
        p_converted_amount: convertedAmount
      });

      if (rpcError) throw rpcError;
      if (data && !data.success) throw new Error(data.message);

      setSuccess(true);
      setAmount('');
    } catch (err: any) {
      setError(err.message || 'Failed to submit exchange request');
    } finally {
      setLoading(false);
    }
  };

  const allCurrencies = Array.from(new Set([
    ...wallets.map(w => w.currency),
    ...rates.flatMap(r => [r.from_currency, r.to_currency]),
    'USD', 'EUR', 'GBP', 'USDC'
  ])).sort();

  if (success) {
    return (
      <div className="max-w-2xl mx-auto mt-12 bg-white p-8 rounded-2xl shadow-sm border border-gray-100 text-center">
        <div className="flex justify-center mb-6">
          <div className="bg-green-100 p-4 rounded-full">
            <CheckCircle className="h-12 w-12 text-green-600" />
          </div>
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Exchange Request Submitted</h2>
        <p className="text-gray-600 mb-8">
          Your request to convert {fromCurrency} to {toCurrency} is pending admin approval.
        </p>
        <button
          onClick={() => {
            setSuccess(false);
            fetchData();
          }}
          className="bg-indigo-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-indigo-700 transition-colors"
        >
          Make Another Exchange
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Currency Exchange</h1>
        <p className="text-gray-500 mt-1">Convert funds between your wallets at competitive rates.</p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sm:p-8">
        <form onSubmit={handleExchange} className="space-y-6">
          {error && (
            <div className="bg-red-50 text-red-600 p-4 rounded-xl text-sm font-medium">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-4 items-center">
            {/* From */}
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">From</label>
                <select
                  value={fromCurrency}
                  onChange={(e) => setFromCurrency(e.target.value)}
                  className="block w-full py-3 px-4 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-600 focus:border-transparent transition-all bg-white"
                >
                  {allCurrencies.map(c => (
                    <option key={c} value={c}>
                      {CURRENCY_INFO[c]?.flag || '🌍'} {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <div className="relative">
                  <input
                    type="number"
                    required
                    min="1"
                    step="0.01"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="block w-full pl-4 pr-12 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-600 focus:border-transparent transition-all"
                    placeholder="0.00"
                  />
                  <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none">
                    <span className="text-gray-500 sm:text-sm font-medium">{fromCurrency}</span>
                  </div>
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  Balance: {fromWallet ? formatCurrency(fromWallet.balance, fromCurrency) : '0.00'}
                </p>
              </div>
            </div>

            {/* Swap Icon */}
            <div className="flex justify-center pt-6 md:pt-0">
              <button
                type="button"
                onClick={() => {
                  setFromCurrency(toCurrency);
                  setToCurrency(fromCurrency);
                }}
                className="p-3 bg-gray-50 text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-full transition-colors border border-gray-200"
              >
                <RefreshCw className="h-5 w-5" />
              </button>
            </div>

            {/* To */}
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">To</label>
                <select
                  value={toCurrency}
                  onChange={(e) => setToCurrency(e.target.value)}
                  className="block w-full py-3 px-4 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-600 focus:border-transparent transition-all bg-white"
                >
                  {allCurrencies.filter(c => c !== fromCurrency).map(c => (
                    <option key={c} value={c}>
                      {CURRENCY_INFO[c]?.flag || '🌍'} {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <div className="relative">
                  <input
                    type="text"
                    readOnly
                    value={convertedAmount > 0 ? convertedAmount.toFixed(2) : ''}
                    className="block w-full pl-4 pr-12 py-3 border border-gray-200 rounded-xl bg-gray-50 text-gray-700"
                    placeholder="0.00"
                  />
                  <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none">
                    <span className="text-gray-500 sm:text-sm font-medium">{toCurrency}</span>
                  </div>
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  Balance: {toWallet ? formatCurrency(toWallet.balance, toCurrency) : '0.00'}
                </p>
              </div>
            </div>
          </div>

          {/* Exchange Details */}
          <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 space-y-3 text-sm">
            <div className="flex justify-between text-gray-600">
              <span>Exchange Rate</span>
              <span className="font-medium text-gray-900">
                1 {fromCurrency} = {exchangeRate} {toCurrency}
              </span>
            </div>
            <div className="flex justify-between text-gray-600">
              <span>Fee ({feePercentage}%)</span>
              <span className="font-medium text-gray-900">
                {feeAmount.toFixed(2)} {fromCurrency}
              </span>
            </div>
            <div className="pt-3 border-t border-gray-200 flex justify-between font-medium">
              <span className="text-gray-900">You will receive</span>
              <span className="text-indigo-600 text-lg">
                {convertedAmount.toFixed(2)} {toCurrency}
              </span>
            </div>
          </div>

          <div className="pt-4">
            <button
              type="submit"
              disabled={loading || !amount || parsedAmount <= 0 || !applicableRate}
              className="w-full flex justify-center items-center py-3 px-4 border border-transparent rounded-xl shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 transition-colors"
            >
              {loading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <>
                  <ArrowRight className="mr-2 h-5 w-5" />
                  Convert Funds
                </>
              )}
            </button>
            {!applicableRate && fromCurrency !== toCurrency && (
              <p className="text-center text-sm text-red-500 mt-3">
                Exchange rate not available for this pair.
              </p>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
