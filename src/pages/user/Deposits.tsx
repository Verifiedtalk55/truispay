import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { ArrowDownRight, Upload, Loader2, CheckCircle } from 'lucide-react';
import { formatCurrency } from '../../utils/format';
import { CURRENCY_INFO } from '../../utils/currencies';

export default function Deposits() {
  const { user } = useAuthStore();
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState('');
  const [method, setMethod] = useState('bank_transfer');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [wallets, setWallets] = useState<any[]>([]);
  const [settings, setSettings] = useState<any>({
    bank_transfer_instructions: 'Bank: Truist Global Bank\nAccount Name: Truist Wallet Inc.\nAccount Number: 1234567890\nRouting Number: 098765432',
    credit_card_instructions: 'Please contact support to process your credit card deposit.',
    crypto_instructions: 'Send USDT (ERC20) to: 0x1234567890abcdef1234567890abcdef12345678',
  });

  useEffect(() => {
    fetchSettings();
    if (user) {
      fetchWallets();
    }
  }, [user]);

  const fetchWallets = async () => {
    const { data } = await supabase
      .from('wallets')
      .select('*')
      .eq('user_id', user?.id)
      .or('status.eq.active,status.is.null');
    if (data) {
      setWallets(data);
      if (data.length > 0 && !currency) {
        setCurrency(data[0].currency);
      }
    }
  };

  const fetchSettings = async () => {
    const { data } = await supabase.from('settings').select('*');
    if (data) {
      const newSettings = { ...settings };
      data.forEach(item => {
        newSettings[item.key] = item.value;
      });
      setSettings(newSettings);
    }
  };

  const handleDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const selectedWallet = wallets.find(w => w.currency === currency);
      if (!selectedWallet) {
        throw new Error('Please select a valid active wallet.');
      }

      // 1. Create a pending transaction
      const { data: txData, error: txError } = await supabase
        .from('transactions')
        .insert({
          user_id: user?.id,
          wallet_id: selectedWallet.id,
          type: 'deposit',
          amount: Number(amount),
          currency,
          status: 'pending',
          description: `Deposit via ${method ? method.replace('_', ' ') : 'Method'}`
        })
        .select()
        .single();

      if (txError) throw txError;

      // 2. Create deposit record
      const { error: depError } = await supabase
        .from('deposits')
        .insert({
          transaction_id: txData.id,
          user_id: user?.id,
          method,
          amount: Number(amount),
          currency,
          status: 'pending'
        });

      if (depError) throw depError;

      setSuccess(true);
    } catch (err: any) {
      setError(err.message || 'Failed to submit deposit request');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="max-w-2xl mx-auto mt-12 bg-white p-8 rounded-2xl shadow-sm border border-gray-100 text-center">
        <div className="flex justify-center mb-6">
          <div className="bg-green-100 p-4 rounded-full">
            <CheckCircle className="h-12 w-12 text-green-600" />
          </div>
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Deposit Request Submitted</h2>
        <p className="text-gray-600 mb-8">
          Your deposit request for {formatCurrency(Number(amount), currency)} is currently pending admin approval.
        </p>
        <button
          onClick={() => {
            setSuccess(false);
            setAmount('');
          }}
          className="bg-indigo-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-indigo-700 transition-colors"
        >
          Make Another Deposit
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Add Money</h1>
        <p className="text-gray-500 mt-1">Fund your wallet using your preferred payment method.</p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sm:p-8">
        <form onSubmit={handleDeposit} className="space-y-6">
          {error && (
            <div className="bg-red-50 text-red-600 p-4 rounded-xl text-sm font-medium">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Amount</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <span className="text-gray-500 sm:text-sm">$</span>
                </div>
                <input
                  type="number"
                  required
                  min="10"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="block w-full pl-7 pr-12 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-600 focus:border-transparent transition-all"
                  placeholder="0.00"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Wallet</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                required
                className="block w-full py-3 px-4 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-600 focus:border-transparent transition-all bg-white"
              >
                <option value="" disabled>Select a wallet</option>
                {wallets.map(w => (
                  <option key={w.id} value={w.currency}>
                    {CURRENCY_INFO[w.currency]?.flag || '🌍'} {w.currency} Wallet
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Payment Method</label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {['bank_transfer', 'credit_card', 'crypto'].map((m) => (
                <label
                  key={m}
                  className={`relative flex cursor-pointer rounded-xl border p-4 focus:outline-none ${
                    method === m
                      ? 'bg-indigo-50 border-indigo-600 z-10'
                      : 'border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="payment_method"
                    value={m}
                    className="sr-only"
                    checked={method === m}
                    onChange={(e) => setMethod(e.target.value)}
                  />
                  <span className="flex flex-col">
                    <span className={`block text-sm font-medium capitalize ${method === m ? 'text-indigo-900' : 'text-gray-900'}`}>
                      {m ? m.replace('_', ' ') : 'Method'}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </div>

          {wallets.find(w => w.currency === currency)?.deposit_instructions ? (
            <div className="bg-blue-50 p-4 rounded-xl border border-blue-100">
              <h4 className="text-sm font-semibold text-blue-900 mb-2">Deposit Instructions for {currency}</h4>
              <div 
                className="space-y-2 text-sm text-blue-900 bg-white/50 p-3 rounded-lg prose prose-sm max-w-none prose-blue"
                dangerouslySetInnerHTML={{ __html: wallets.find(w => w.currency === currency)?.deposit_instructions || '' }}
              />
            </div>
          ) : (
            <>
              {method === 'bank_transfer' && (
                <div className="bg-blue-50 p-4 rounded-xl border border-blue-100">
                  <h4 className="text-sm font-semibold text-blue-900 mb-2">Bank Transfer Instructions</h4>
                  <p className="text-sm text-blue-800 mb-4">Please transfer the funds to the following account. Your deposit will be credited once the transfer is verified.</p>
                  <div 
                    className="space-y-2 text-sm text-blue-900 bg-white/50 p-3 rounded-lg prose prose-sm max-w-none prose-blue"
                    dangerouslySetInnerHTML={{ __html: settings.bank_transfer_instructions || '' }}
                  />
                </div>
              )}

              {method === 'credit_card' && (
                <div className="bg-blue-50 p-4 rounded-xl border border-blue-100">
                  <h4 className="text-sm font-semibold text-blue-900 mb-2">Credit Card Instructions</h4>
                  <div 
                    className="space-y-2 text-sm text-blue-900 bg-white/50 p-3 rounded-lg prose prose-sm max-w-none prose-blue"
                    dangerouslySetInnerHTML={{ __html: settings.credit_card_instructions || '' }}
                  />
                </div>
              )}

              {method === 'crypto' && (
                <div className="bg-blue-50 p-4 rounded-xl border border-blue-100">
                  <h4 className="text-sm font-semibold text-blue-900 mb-2">Crypto Instructions</h4>
                  <div 
                    className="space-y-2 text-sm text-blue-900 bg-white/50 p-3 rounded-lg prose prose-sm max-w-none prose-blue"
                    dangerouslySetInnerHTML={{ __html: settings.crypto_instructions || '' }}
                  />
                </div>
              )}
            </>
          )}

          <div className="pt-4">
            <button
              type="submit"
              disabled={loading || !amount}
              className="w-full flex justify-center items-center py-3 px-4 border border-transparent rounded-xl shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 transition-colors"
            >
              {loading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <>
                  <ArrowDownRight className="mr-2 h-5 w-5" />
                  Submit Deposit Request
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
