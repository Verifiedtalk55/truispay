import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { CreditCard, Plus, ArrowRight, XCircle, Loader2 } from 'lucide-react';
import { formatCurrency } from '../../utils/format';
import { CURRENCY_INFO } from '../../utils/currencies';

interface Wallet {
  id: string;
  currency: string;
  balance: number;
  status: string;
  deposit_instructions?: string;
}

export default function Wallets() {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [selectedWallet, setSelectedWallet] = useState<Wallet | null>(null);
  const [selectedCurrency, setSelectedCurrency] = useState('USDT');
  const [requestLoading, setRequestLoading] = useState(false);
  const [error, setError] = useState('');

  const openDetails = (wallet: Wallet) => {
    setSelectedWallet(wallet);
    setIsDetailsModalOpen(true);
  };

  const AVAILABLE_CURRENCIES = [
    'USDT', 'AED', 'PKN', 'INR', 'NGN', 'CAD', 'MXN', 'CHF', 'SEK', 'NOK', 
    'DKK', 'PLN', 'CZK', 'HUF', 'RON', 'BGN', 'TRY', 'EUR', 'JPY', 'CNY', 
    'SGD', 'HKD', 'KRW', 'THB', 'MYR', 'IDR', 'PHP', 'VND', 'BDT', 'SAR', 
    'QAR', 'KWD', 'BHD', 'OMR', 'ILS', 'BRL', 'ARS', 'CLP', 'COP', 'PEN', 
    'ZAR', 'KES', 'GHS', 'EGP', 'MAD', 'TND', 'TZS', 'UGX', 'RWF', 'ETB'
  ];

  useEffect(() => {
    if (user) {
      fetchWallets();
    }
  }, [user]);

  const fetchWallets = async () => {
    try {
      const { data, error } = await supabase
        .from('wallets')
        .select('*')
        .eq('user_id', user?.id);

      if (error) throw error;
      if (data) setWallets(data);
    } catch (error) {
      console.error('Error fetching wallets:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRequestWallet = async () => {
    if (!user) return;
    setRequestLoading(true);
    setError('');

    try {
      const { data, error } = await supabase.rpc('request_wallet_with_fee', {
        p_currency: selectedCurrency
      });

      if (error) throw error;

      setIsModalOpen(false);
      fetchWallets();
    } catch (err: any) {
      setError(err.message || 'Failed to request wallet');
    } finally {
      setRequestLoading(false);
    }
  };

  const availableToRequest = AVAILABLE_CURRENCIES.filter(
    c => !wallets.some(w => w.currency === c)
  );

  useEffect(() => {
    if (availableToRequest.length > 0 && !availableToRequest.includes(selectedCurrency)) {
      setSelectedCurrency(availableToRequest[0]);
    }
  }, [availableToRequest, selectedCurrency]);

  if (loading) {
    return <div>Loading wallets...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">My Wallets</h2>
          <p className="mt-1 text-sm text-gray-500">Manage your currency balances and virtual accounts.</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="flex items-center px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
        >
          <Plus className="h-5 w-5 mr-2" />
          Request New Wallet
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {wallets.map((wallet) => (
          <div key={wallet.id} className="bg-white overflow-hidden shadow rounded-lg border border-gray-200">
            <div className="p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <div className="flex-shrink-0 bg-indigo-100 rounded-full p-3">
                    <CreditCard className="h-6 w-6 text-indigo-600" />
                  </div>
                  <div className="ml-4">
                    <h3 className="text-lg font-medium text-gray-900">
                      {CURRENCY_INFO[wallet.currency]?.flag || '🌍'} {wallet.currency} Wallet
                    </h3>
                    <p className={`text-sm ${
                      wallet.status === 'active' || !wallet.status ? 'text-green-500' : 
                      wallet.status === 'pending' ? 'text-yellow-500' : 'text-red-500'
                    } capitalize`}>
                      {wallet.status || 'active'}
                    </p>
                  </div>
                </div>
              </div>
              <div className="mt-6">
                <p className="text-3xl font-bold text-gray-900">
                  {formatCurrency(wallet.balance, wallet.currency)}
                </p>
              </div>
            </div>
            <div className="bg-gray-50 px-5 py-3 border-t border-gray-200 flex justify-between items-center">
              <button 
                onClick={() => openDetails(wallet)}
                className="text-sm font-medium text-indigo-600 hover:text-indigo-900 flex items-center"
              >
                View Details <ArrowRight className="ml-1 h-4 w-4" />
              </button>
              <div className="flex space-x-2">
                <button 
                  onClick={() => navigate('/deposits')}
                  disabled={wallet.status !== 'active' && wallet.status !== undefined}
                  className="text-sm font-medium text-green-600 hover:text-green-900 disabled:opacity-50"
                >
                  Deposit
                </button>
                <span className="text-gray-300">|</span>
                <button 
                  onClick={() => navigate('/withdrawals')}
                  disabled={wallet.status !== 'active' && wallet.status !== undefined}
                  className="text-sm font-medium text-gray-600 hover:text-gray-900 disabled:opacity-50"
                >
                  Withdraw
                </button>
              </div>
            </div>
          </div>
        ))}
        {wallets.length === 0 && (
          <div className="col-span-full bg-white p-12 rounded-lg shadow text-center border border-dashed border-gray-300">
            <CreditCard className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-semibold text-gray-900">No wallets</h3>
            <p className="mt-1 text-sm text-gray-500">Get started by requesting a new currency wallet.</p>
            <div className="mt-6">
              <button 
                onClick={() => setIsModalOpen(true)}
                className="inline-flex items-center rounded-md bg-indigo-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
              >
                <Plus className="-ml-0.5 mr-1.5 h-5 w-5" aria-hidden="true" />
                Request Wallet
              </button>
            </div>
          </div>
        )}
      </div>

      {isDetailsModalOpen && selectedWallet && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:p-0">
            <div className="fixed inset-0 transition-opacity bg-gray-500 bg-opacity-75" onClick={() => setIsDetailsModalOpen(false)} />
            <div className="relative inline-block px-4 pt-5 pb-4 overflow-hidden text-left align-bottom transition-all transform bg-white rounded-lg shadow-xl sm:my-8 sm:align-middle sm:max-w-lg sm:w-full sm:p-6">
              <div className="absolute top-0 right-0 pt-4 pr-4">
                <button
                  onClick={() => setIsDetailsModalOpen(false)}
                  className="text-gray-400 hover:text-gray-500"
                >
                  <XCircle className="w-6 h-6" />
                </button>
              </div>
              <div className="sm:flex sm:items-start">
                <div className="mt-3 text-center sm:mt-0 sm:ml-4 sm:text-left w-full">
                  <h3 className="text-lg font-medium leading-6 text-gray-900">
                    {selectedWallet.currency} Wallet Details
                  </h3>
                  <div className="mt-4 space-y-4">
                    <p className="text-sm text-gray-500">Wallet ID: {selectedWallet.id}</p>
                    <p className="text-sm text-gray-500">Status: {selectedWallet.status || 'active'}</p>
                    <p className="text-sm text-gray-500">Balance: {formatCurrency(selectedWallet.balance, selectedWallet.currency)}</p>
                    {selectedWallet.deposit_instructions && (
                      <div className="mt-4 p-4 bg-gray-50 rounded-md">
                        <p className="text-sm font-medium text-gray-900">Deposit Instructions:</p>
                        <p className="text-sm text-gray-600 mt-1">{selectedWallet.deposit_instructions}</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
              <div className="mt-5 sm:mt-4 sm:flex sm:flex-row-reverse">
                <button
                  type="button"
                  onClick={() => setIsDetailsModalOpen(false)}
                  className="inline-flex justify-center w-full px-4 py-2 text-base font-medium text-white bg-indigo-600 border border-transparent rounded-md shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:ml-3 sm:w-auto sm:text-sm"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:p-0">
            <div className="fixed inset-0 transition-opacity bg-gray-500 bg-opacity-75" onClick={() => setIsModalOpen(false)} />

            <div className="relative inline-block px-4 pt-5 pb-4 overflow-hidden text-left align-bottom transition-all transform bg-white rounded-lg shadow-xl sm:my-8 sm:align-middle sm:max-w-lg sm:w-full sm:p-6">
              <div className="absolute top-0 right-0 pt-4 pr-4">
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="text-gray-400 hover:text-gray-500"
                >
                  <XCircle className="w-6 h-6" />
                </button>
              </div>

              <div className="sm:flex sm:items-start">
                <div className="flex items-center justify-center flex-shrink-0 w-12 h-12 mx-auto bg-indigo-100 rounded-full sm:mx-0 sm:h-10 sm:w-10">
                  <CreditCard className="w-6 h-6 text-indigo-600" />
                </div>
                <div className="mt-3 text-center sm:mt-0 sm:ml-4 sm:text-left w-full">
                  <h3 className="text-lg font-medium leading-6 text-gray-900">
                    Request New Wallet
                  </h3>
                  <div className="mt-2">
                    <p className="text-sm text-gray-500">
                      Select a currency to request a new wallet. Admin approval is required.
                    </p>
                    <div className="mt-3 p-3 bg-blue-50 text-blue-700 rounded-md text-sm border border-blue-100">
                      <strong>Note:</strong> A $5.00 fee will be deducted from your USD wallet for this request.
                    </div>
                  </div>

                  {error && (
                    <div className="mt-4 bg-red-50 text-red-600 p-3 rounded-md text-sm">
                      {error}
                    </div>
                  )}

                  <div className="mt-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Currency
                    </label>
                    <select
                      value={selectedCurrency}
                      onChange={(e) => setSelectedCurrency(e.target.value)}
                      className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                    >
                      {availableToRequest.length > 0 ? (
                        availableToRequest.map(c => (
                          <option key={c} value={c}>
                            {CURRENCY_INFO[c]?.flag || '🌍'} {c} - {CURRENCY_INFO[c]?.name || c}
                          </option>
                        ))
                      ) : (
                        <option value="" disabled>No more currencies available</option>
                      )}
                    </select>
                  </div>
                </div>
              </div>
              <div className="mt-5 sm:mt-4 sm:flex sm:flex-row-reverse">
                <button
                  type="button"
                  disabled={requestLoading || availableToRequest.length === 0}
                  onClick={handleRequestWallet}
                  className="inline-flex justify-center w-full px-4 py-2 text-base font-medium text-white bg-indigo-600 border border-transparent rounded-md shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:ml-3 sm:w-auto sm:text-sm disabled:opacity-50"
                >
                  {requestLoading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                  Submit Request
                </button>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="inline-flex justify-center w-full px-4 py-2 mt-3 text-base font-medium text-gray-700 bg-white border border-gray-300 rounded-md shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:mt-0 sm:w-auto sm:text-sm"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
