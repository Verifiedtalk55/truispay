import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { ArrowUpRight, Loader2, CheckCircle, Building, Wallet as WalletIcon } from 'lucide-react';
import { formatCurrency } from '../../utils/format';
import { CURRENCY_INFO } from '../../utils/currencies';

interface Wallet {
  id: string;
  currency: string;
  balance: number;
}

export default function Withdrawals() {
  const { user } = useAuthStore();
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [amount, setAmount] = useState('');
  const [submittedAmount, setSubmittedAmount] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [bankName, setBankName] = useState('');
  const [accountName, setAccountName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [routingNumber, setRoutingNumber] = useState('');
  const [walletAddress, setWalletAddress] = useState('');
  const [network, setNetwork] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) {
      fetchWallets();
    }
  }, [user]);

  const fetchWallets = async () => {
    const { data } = await supabase
      .from('wallets')
      .select('*')
      .eq('user_id', user?.id);
    if (data) {
      setWallets(data);
      if (data.length > 0) {
        setCurrency(data[0].currency);
      }
    }
  };

  const selectedWallet = wallets.find(w => w.currency === currency);
  const cryptoCurrencies = ['BTC', 'ETH', 'USDT', 'USDC', 'SOL', 'ADA', 'XRP', 'DOGE', 'DOT', 'LTC', 'BCH', 'LINK', 'XLM', 'BNB', 'MATIC', 'TRX', 'AVAX', 'SHIB', 'UNI', 'ATOM'];
  const isCrypto = cryptoCurrencies.includes(currency?.toUpperCase() || '');

  const handleWithdrawal = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    if (!selectedWallet) {
      setError('Selected wallet not found.');
      setLoading(false);
      return;
    }

    if (Number(amount) > selectedWallet.balance) {
      setError('Insufficient funds.');
      setLoading(false);
      return;
    }

    try {
      const details = isCrypto 
        ? { walletAddress, network }
        : { bankName, accountName, accountNumber, routingNumber };

      const { data, error: rpcError } = await supabase.rpc('process_withdrawal_request_v2', {
        p_wallet_id: selectedWallet.id,
        p_amount: Number(amount),
        p_currency: currency,
        p_details: details
      });

      if (rpcError) throw rpcError;

      setSubmittedAmount(amount);
      setSuccess(true);
      setAmount('');
      setBankName('');
      setAccountName('');
      setAccountNumber('');
      setRoutingNumber('');
      setWalletAddress('');
      setNetwork('');
    } catch (err: any) {
      setError(err.message || 'Failed to submit withdrawal request');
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
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Withdrawal Request Submitted</h2>
        <p className="text-gray-600 mb-8">
          Your withdrawal request for {formatCurrency(Number(submittedAmount), currency)} is currently pending admin approval.
        </p>
        <button
          onClick={() => {
            setSuccess(false);
            fetchWallets();
          }}
          className="bg-indigo-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-indigo-700 transition-colors"
        >
          Make Another Withdrawal
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Withdraw Funds</h1>
        <p className="text-gray-500 mt-1">Transfer money from your wallet to your bank account.</p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sm:p-8">
        <form onSubmit={handleWithdrawal} className="space-y-6">
          {error && (
            <div className="bg-red-50 text-red-600 p-4 rounded-xl text-sm font-medium">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">From Wallet</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="block w-full py-3 px-4 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-600 focus:border-transparent transition-all bg-white"
              >
                {wallets.map(w => (
                  <option key={w.id} value={w.currency}>
                    {CURRENCY_INFO[w.currency]?.flag || '🌍'} {w.currency} - Balance: {formatCurrency(w.balance, w.currency)}
                  </option>
                ))}
              </select>
            </div>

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
                  max={selectedWallet?.balance || 0}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="block w-full pl-7 pr-12 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-600 focus:border-transparent transition-all"
                  placeholder="0.00"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-gray-100 pt-6 mt-6">
            {isCrypto ? (
              <>
                <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
                  <WalletIcon className="h-5 w-5 mr-2 text-gray-400" />
                  Crypto Wallet Details
                </h3>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">Wallet Address</label>
                    <input
                      type="text"
                      required
                      value={walletAddress}
                      onChange={(e) => setWalletAddress(e.target.value)}
                      className="block w-full py-3 px-4 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-600 focus:border-transparent transition-all"
                      placeholder={`Enter your ${currency} wallet address`}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">Network</label>
                    <input
                      type="text"
                      required
                      value={network}
                      onChange={(e) => setNetwork(e.target.value)}
                      className="block w-full py-3 px-4 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-600 focus:border-transparent transition-all"
                      placeholder="e.g. ERC20, TRC20, BEP20"
                    />
                  </div>
                </div>
              </>
            ) : (
              <>
                <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
                  <Building className="h-5 w-5 mr-2 text-gray-400" />
                  Bank Details
                </h3>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Bank Name</label>
                    <input
                      type="text"
                      required
                      value={bankName}
                      onChange={(e) => setBankName(e.target.value)}
                      className="block w-full py-3 px-4 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-600 focus:border-transparent transition-all"
                      placeholder="e.g. Chase Bank"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Account Name</label>
                    <input
                      type="text"
                      required
                      value={accountName}
                      onChange={(e) => setAccountName(e.target.value)}
                      className="block w-full py-3 px-4 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-600 focus:border-transparent transition-all"
                      placeholder="John Doe"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Account Number</label>
                    <input
                      type="text"
                      required
                      value={accountNumber}
                      onChange={(e) => setAccountNumber(e.target.value)}
                      className="block w-full py-3 px-4 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-600 focus:border-transparent transition-all"
                      placeholder="1234567890"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Routing Number</label>
                    <input
                      type="text"
                      required
                      value={routingNumber}
                      onChange={(e) => setRoutingNumber(e.target.value)}
                      className="block w-full py-3 px-4 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-600 focus:border-transparent transition-all"
                      placeholder="098765432"
                    />
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="pt-4">
            <button
              type="submit"
              disabled={loading || !amount || !selectedWallet || Number(amount) > selectedWallet.balance}
              className="w-full flex justify-center items-center py-3 px-4 border border-transparent rounded-xl shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 transition-colors"
            >
              {loading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <>
                  <ArrowUpRight className="mr-2 h-5 w-5" />
                  Submit Withdrawal Request
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
