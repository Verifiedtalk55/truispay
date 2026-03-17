import React, { useState, useEffect } from 'react';
import { useAuthStore } from '../../store/authStore';
import { supabase } from '../../lib/supabase';
import { ArrowRightLeft, Send, Building } from 'lucide-react';
import { CURRENCY_INFO } from '../../utils/currencies';

interface Wallet {
  id: string;
  currency: string;
  balance: number;
}

export default function Transfers() {
  const { user } = useAuthStore();
  const [activeTab, setActiveTab] = useState<'internal' | 'external'>('internal');
  const [transferMethod, setTransferMethod] = useState<'email' | 'walletId'>('email');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [recipientWalletId, setRecipientWalletId] = useState('');
  const [recipientBank, setRecipientBank] = useState('');
  const [purpose, setPurpose] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [wallets, setWallets] = useState<Wallet[]>([]);

  useEffect(() => {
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
      if (data.length > 0) {
        setCurrency(data[0].currency);
      }
    }
  };

  const handleInternalTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      let receiverId: string;
      let recipientDetails: any;

      if (transferMethod === 'email') {
        const { data: recipientProfile, error: recipientError } = await supabase
          .from('profiles')
          .select('id')
          .ilike('email', recipientEmail.trim())
          .single();

        if (recipientError || !recipientProfile) {
          console.error('Recipient lookup error:', recipientError);
          throw new Error('Recipient not found');
        }
        receiverId = recipientProfile.id;
        recipientDetails = { email: recipientEmail };
      } else {
        const { data: recipientWallet, error: walletError } = await supabase
          .rpc('get_wallet_details', { p_wallet_id: recipientWalletId.trim() });

        if (walletError) {
          console.error('Wallet lookup error:', walletError);
          throw new Error(`Wallet lookup failed: ${walletError.message}`);
        }
        
        if (!recipientWallet || recipientWallet.length === 0) {
          console.error('Wallet not found for ID:', recipientWalletId.trim());
          throw new Error('Wallet not found');
        }

        const wallet = recipientWallet[0];

        if (wallet.currency !== currency) {
          throw new Error(`Wallet currency mismatch. Expected ${currency}, found ${wallet.currency}`);
        }

        receiverId = wallet.user_id;
        recipientDetails = { wallet_id: recipientWalletId };
      }

      if (receiverId === user?.id) {
        throw new Error('Cannot transfer to yourself');
      }

      // 2. Perform atomic transfer
      const { data: transferResult, error: transferError } = await supabase
        .rpc('perform_internal_transfer', {
          p_sender_id: user?.id,
          p_receiver_id: receiverId,
          p_amount: parseFloat(amount),
          p_currency: currency,
          p_recipient_details: recipientDetails,
          p_purpose: purpose
        });

      if (transferError) {
        console.error('Transfer error:', transferError);
        throw new Error(transferError.message || 'Failed to perform transfer');
      }

      setSuccess('Transfer completed successfully.');
      setAmount('');
      setRecipientEmail('');
      setRecipientWalletId('');
      setPurpose('');
    } catch (err: any) {
      setError(err.message || 'Failed to submit transfer request');
    } finally {
      setLoading(false);
    }
  };

  const handleExternalTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const { error: transferError } = await supabase
        .from('transfers')
        .insert({
          sender_id: user?.id,
          amount: parseFloat(amount),
          currency,
          type: 'external',
          recipient_details: { bank_details: recipientBank },
          purpose,
          status: 'pending' // Requires admin approval
        });

      if (transferError) throw transferError;

      setSuccess('External transfer request submitted successfully. Pending admin approval.');
      setAmount('');
      setRecipientBank('');
      setPurpose('');
    } catch (err: any) {
      setError(err.message || 'Failed to submit transfer request');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Transfers</h2>
        <p className="mt-1 text-sm text-gray-500">Send money internally or to external bank accounts.</p>
      </div>

      <div className="bg-white shadow rounded-lg overflow-hidden">
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex" aria-label="Tabs">
            <button
              onClick={() => setActiveTab('internal')}
              className={`w-1/2 py-4 px-1 text-center border-b-2 font-medium text-sm flex items-center justify-center ${
                activeTab === 'internal'
                  ? 'border-indigo-500 text-indigo-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <Send className="mr-2 h-5 w-5" />
              Internal Transfer
            </button>
            <button
              onClick={() => setActiveTab('external')}
              className={`w-1/2 py-4 px-1 text-center border-b-2 font-medium text-sm flex items-center justify-center ${
                activeTab === 'external'
                  ? 'border-indigo-500 text-indigo-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <Building className="mr-2 h-5 w-5" />
              External Bank Transfer
            </button>
          </nav>
        </div>

        <div className="p-6">
          {error && (
            <div className="mb-4 bg-red-50 text-red-500 p-3 rounded-md text-sm">
              {error}
            </div>
          )}
          {success && (
            <div className="mb-4 bg-green-50 text-green-600 p-3 rounded-md text-sm">
              {success}
            </div>
          )}

          {activeTab === 'internal' ? (
            <form onSubmit={handleInternalTransfer} className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Amount</label>
                  <div className="mt-1 relative rounded-md shadow-sm">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <span className="text-gray-500 sm:text-sm">$</span>
                    </div>
                    <input
                      type="number"
                      required
                      min="1"
                      step="0.01"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      className="focus:ring-indigo-500 focus:border-indigo-500 block w-full pl-7 pr-12 sm:text-sm border-gray-300 rounded-md py-2 px-3 border"
                      placeholder="0.00"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Currency</label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md border"
                  >
                    {wallets.map(w => (
                      <option key={w.id} value={w.currency}>
                        {CURRENCY_INFO[w.currency]?.flag || '🌍'} {w.currency}
                      </option>
                    ))}
                    {wallets.length === 0 && <option value="USD">🇺🇸 USD</option>}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Transfer Method</label>
                <div className="mt-2 flex space-x-4">
                  <label className="inline-flex items-center">
                    <input
                      type="radio"
                      className="form-radio h-4 w-4 text-indigo-600"
                      value="email"
                      checked={transferMethod === 'email'}
                      onChange={() => setTransferMethod('email')}
                    />
                    <span className="ml-2 text-sm text-gray-700">Email</span>
                  </label>
                  <label className="inline-flex items-center">
                    <input
                      type="radio"
                      className="form-radio h-4 w-4 text-indigo-600"
                      value="walletId"
                      checked={transferMethod === 'walletId'}
                      onChange={() => setTransferMethod('walletId')}
                    />
                    <span className="ml-2 text-sm text-gray-700">Wallet ID</span>
                  </label>
                </div>
              </div>

              {transferMethod === 'email' ? (
                <div>
                  <label className="block text-sm font-medium text-gray-700">Recipient Email</label>
                  <input
                    type="email"
                    required
                    value={recipientEmail}
                    onChange={(e) => setRecipientEmail(e.target.value)}
                    className="mt-1 focus:ring-indigo-500 focus:border-indigo-500 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md py-2 px-3 border"
                    placeholder="user@example.com"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-sm font-medium text-gray-700">Recipient Wallet ID</label>
                  <input
                    type="text"
                    required
                    value={recipientWalletId}
                    onChange={(e) => setRecipientWalletId(e.target.value)}
                    className="mt-1 focus:ring-indigo-500 focus:border-indigo-500 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md py-2 px-3 border"
                    placeholder="Enter wallet ID"
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700">Purpose</label>
                <input
                  type="text"
                  required
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  className="mt-1 focus:ring-indigo-500 focus:border-indigo-500 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md py-2 px-3 border"
                  placeholder="Payment for services"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
                >
                  {loading ? 'Processing...' : 'Send Transfer Request'}
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleExternalTransfer} className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Amount</label>
                  <div className="mt-1 relative rounded-md shadow-sm">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <span className="text-gray-500 sm:text-sm">$</span>
                    </div>
                    <input
                      type="number"
                      required
                      min="1"
                      step="0.01"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      className="focus:ring-indigo-500 focus:border-indigo-500 block w-full pl-7 pr-12 sm:text-sm border-gray-300 rounded-md py-2 px-3 border"
                      placeholder="0.00"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Currency</label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md border"
                  >
                    {wallets.map(w => (
                      <option key={w.id} value={w.currency}>
                        {CURRENCY_INFO[w.currency]?.flag || '🌍'} {w.currency}
                      </option>
                    ))}
                    {wallets.length === 0 && <option value="USD">🇺🇸 USD</option>}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Recipient Bank Details</label>
                <textarea
                  required
                  rows={4}
                  value={recipientBank}
                  onChange={(e) => setRecipientBank(e.target.value)}
                  className="mt-1 focus:ring-indigo-500 focus:border-indigo-500 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md py-2 px-3 border"
                  placeholder="Bank Name:&#10;Account Name:&#10;Account Number:&#10;Routing/Sort Code/IBAN:"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Purpose</label>
                <input
                  type="text"
                  required
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  className="mt-1 focus:ring-indigo-500 focus:border-indigo-500 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md py-2 px-3 border"
                  placeholder="Invoice #12345"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
                >
                  {loading ? 'Processing...' : 'Submit External Transfer'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
