import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Search, CheckCircle, XCircle, Clock, Eye } from 'lucide-react';
import { formatCurrency } from '../../utils/format';

interface Transaction {
  id: string;
  user_id: string;
  wallet_id: string;
  type: string;
  amount: number;
  currency: string;
  status: string;
  created_at: string;
  metadata?: any;
  profiles: {
    full_name: string;
    email: string;
  };
}

export default function AdminTransactions() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);
  const [txDetails, setTxDetails] = useState<any>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  useEffect(() => {
    fetchTransactions();
  }, []);

  const fetchTransactions = async () => {
    try {
      const { data, error } = await supabase
        .from('transactions')
        .select(`
          *,
          profiles:user_id (full_name, email)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      if (data) setTransactions(data as any);
    } catch (error) {
      console.error('Error fetching transactions:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetails = async (tx: Transaction) => {
    setSelectedTx(tx);
    setTxDetails(null);
    setDetailsLoading(true);
    
    try {
      if (tx.type === 'withdrawal') {
        const { data, error } = await supabase
          .from('withdrawals')
          .select('*')
          .eq('transaction_id', tx.id)
          .single();
        if (!error && data) setTxDetails(data);
      } else if (tx.type === 'deposit') {
        const { data, error } = await supabase
          .from('deposits')
          .select('*')
          .eq('transaction_id', tx.id)
          .single();
        if (!error && data) setTxDetails(data);
      }
    } catch (error) {
      console.error('Error fetching details:', error);
    } finally {
      setDetailsLoading(false);
    }
  };

  const handleApprove = async (tx: Transaction) => {
    setActionError('');
    setActionSuccess('');
    try {
      // 1. Update transaction status
      const { error: txError } = await supabase
        .from('transactions')
        .update({ status: 'completed' })
        .eq('id', tx.id);

      if (txError) {
        // Fallback to 'approved' if 'completed' violates constraint
        const { error: fallbackError } = await supabase
          .from('transactions')
          .update({ status: 'approved' })
          .eq('id', tx.id);
        if (fallbackError) throw fallbackError;
      }

      // 2. If deposit, update deposit status
      if (tx.type === 'deposit') {
        const { error: depError } = await supabase
          .from('deposits')
          .update({ status: 'approved' })
          .eq('transaction_id', tx.id);
        if (depError) console.error('Deposit update error:', depError);
      } else if (tx.type === 'withdrawal') {
        const { error: wdError } = await supabase
          .from('withdrawals')
          .update({ status: 'approved' })
          .eq('transaction_id', tx.id);
        if (wdError) console.error('Withdrawal update error:', wdError);
      }

      // 3. Update wallet balance if applicable
      if (tx.wallet_id) {
        if (tx.type === 'conversion' && tx.metadata) {
          // For conversions, the source wallet was ALREADY deducted by the RPC.
          // We just need to credit the destination wallet.
          const { to_wallet_id, converted_amount } = tx.metadata;
          
          if (to_wallet_id) {
            const { data: destWallet, error: destError } = await supabase
              .from('wallets')
              .select('balance')
              .eq('id', to_wallet_id)
              .single();
              
            if (!destError && destWallet) {
              await supabase
                .from('wallets')
                .update({ balance: Number(destWallet.balance) + Number(converted_amount) })
                .eq('id', to_wallet_id);
            }
          }
        } else {
          // For deposits and withdrawals
          const { data: wallet, error: walletError } = await supabase
            .from('wallets')
            .select('balance')
            .eq('id', tx.wallet_id)
            .single();

          if (!walletError && wallet) {
            let newBalance = Number(wallet.balance);
            if (tx.type === 'deposit' || tx.type === 'transfer_in') {
              newBalance += Number(tx.amount);
            } else if (tx.type === 'withdrawal' || tx.type === 'transfer_out') {
              newBalance -= Number(tx.amount);
            }

            await supabase
              .from('wallets')
              .update({ balance: newBalance })
              .eq('id', tx.wallet_id);
          }
        }
      }

      fetchTransactions();
      setActionSuccess('Transaction approved successfully');
    } catch (error: any) {
      console.error('Error approving transaction:', error);
      setActionError(error.message || 'Failed to approve transaction');
    }
  };

  const handleReject = async (tx: Transaction) => {
    setActionError('');
    setActionSuccess('');
    try {
      // 1. Update transaction status
      const { error: txError } = await supabase
        .from('transactions')
        .update({ status: 'rejected' })
        .eq('id', tx.id);

      if (txError) {
        // Fallback to 'failed' if 'rejected' violates constraint
        const { error: fallbackError } = await supabase
          .from('transactions')
          .update({ status: 'failed' })
          .eq('id', tx.id);
        if (fallbackError) throw fallbackError;
      }

      // 2. If deposit, update deposit status
      if (tx.type === 'deposit') {
        const { error: depError } = await supabase
          .from('deposits')
          .update({ status: 'rejected' })
          .eq('transaction_id', tx.id);
        if (depError) console.error('Deposit update error:', depError);
      } else if (tx.type === 'withdrawal') {
        const { error: wdError } = await supabase
          .from('withdrawals')
          .update({ status: 'rejected' })
          .eq('transaction_id', tx.id);
        if (wdError) console.error('Withdrawal update error:', wdError);
      } else if (tx.type === 'conversion' && tx.wallet_id) {
        // Refund the source wallet since the conversion was rejected
        // (The RPC deducted it immediately, so we must refund it now)
        const { data: sourceWallet, error: walletError } = await supabase
          .from('wallets')
          .select('balance')
          .eq('id', tx.wallet_id)
          .single();

        if (!walletError && sourceWallet) {
          await supabase
            .from('wallets')
            .update({ balance: Number(sourceWallet.balance) + Number(tx.amount) })
            .eq('id', tx.wallet_id);
        }
      }

      fetchTransactions();
      setActionSuccess('Transaction rejected successfully');
    } catch (error: any) {
      console.error('Error rejecting transaction:', error);
      setActionError(error.message || 'Failed to reject transaction');
    }
  };

  const filteredTransactions = transactions.filter(tx => 
    tx.profiles?.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    tx.type.toLowerCase().includes(searchTerm.toLowerCase()) ||
    tx.status.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="sm:flex sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Transactions</h2>
          <p className="mt-1 text-sm text-gray-500">View and manage all system transactions.</p>
        </div>
      </div>

      {actionError && (
        <div className="bg-red-50 text-red-600 p-4 rounded-md text-sm font-medium">
          {actionError}
        </div>
      )}
      {actionSuccess && (
        <div className="bg-green-50 text-green-600 p-4 rounded-md text-sm font-medium">
          {actionSuccess}
        </div>
      )}

      <div className="bg-white shadow rounded-lg overflow-hidden">
        <div className="p-4 border-b border-gray-200 sm:flex sm:items-center sm:justify-between">
          <div className="relative rounded-md shadow-sm max-w-sm w-full">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
              <Search className="h-5 w-5 text-gray-400" aria-hidden="true" />
            </div>
            <input
              type="text"
              className="block w-full rounded-md border-gray-300 pl-10 focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm py-2 border"
              placeholder="Search transactions..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  User
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Type
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Amount
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Date
                </th>
                <th scope="col" className="relative px-6 py-3">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-4 text-center text-sm text-gray-500">
                    Loading transactions...
                  </td>
                </tr>
              ) : filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-4 text-center text-sm text-gray-500">
                    No transactions found.
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((tx) => (
                  <tr key={tx.id}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">
                        {tx.profiles?.full_name}
                      </div>
                      <div className="text-sm text-gray-500">{tx.profiles?.email}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-gray-100 text-gray-800 capitalize">
                        {tx.type ? tx.type.replace('_', ' ') : 'Transaction'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 font-medium">
                        {formatCurrency(tx.amount, tx.currency)}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        tx.status === 'completed' ? 'bg-green-100 text-green-800' :
                        tx.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                        {tx.status === 'completed' && <CheckCircle className="-ml-0.5 mr-1.5 h-3 w-3" />}
                        {tx.status === 'pending' && <Clock className="-ml-0.5 mr-1.5 h-3 w-3" />}
                        {(tx.status === 'failed' || tx.status === 'cancelled') && <XCircle className="-ml-0.5 mr-1.5 h-3 w-3" />}
                        <span className="capitalize">{tx.status}</span>
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(tx.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex items-center justify-end space-x-3">
                        <button 
                          onClick={() => handleViewDetails(tx)}
                          className="text-indigo-600 hover:text-indigo-900 flex items-center" 
                          title="View Details"
                        >
                          <Eye className="h-4 w-4 mr-1" /> View
                        </button>
                        {tx.status === 'pending' && (
                          <>
                            <button 
                              onClick={() => handleApprove(tx)}
                              className="text-green-600 hover:text-green-900 flex items-center" 
                              title="Approve"
                            >
                              <CheckCircle className="h-4 w-4 mr-1" /> Approve
                            </button>
                            <button 
                              onClick={() => handleReject(tx)}
                              className="text-red-600 hover:text-red-900 flex items-center" 
                              title="Reject"
                            >
                              <XCircle className="h-4 w-4 mr-1" /> Reject
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Transaction Details Modal */}
      {selectedTx && (
        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center">
              <h3 className="text-lg font-bold text-gray-900">Transaction Details</h3>
              <button 
                onClick={() => setSelectedTx(null)}
                className="text-gray-400 hover:text-gray-500"
              >
                <XCircle className="h-6 w-6" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-gray-500">User</p>
                  <p className="font-medium text-gray-900">{selectedTx.profiles?.full_name}</p>
                  <p className="text-gray-500 text-xs">{selectedTx.profiles?.email}</p>
                </div>
                <div>
                  <p className="text-gray-500">Amount</p>
                  <p className="font-medium text-gray-900">{formatCurrency(selectedTx.amount, selectedTx.currency)}</p>
                </div>
                <div>
                  <p className="text-gray-500">Type</p>
                  <p className="font-medium text-gray-900 capitalize">{selectedTx.type ? selectedTx.type.replace('_', ' ') : 'Transaction'}</p>
                </div>
                <div>
                  <p className="text-gray-500">Status</p>
                  <p className="font-medium text-gray-900 capitalize">{selectedTx.status}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-gray-500">Date</p>
                  <p className="font-medium text-gray-900">{new Date(selectedTx.created_at).toLocaleString()}</p>
                </div>
              </div>

              {detailsLoading ? (
                <div className="py-4 text-center text-gray-500 text-sm">Loading details...</div>
              ) : txDetails ? (
                <div className="mt-6 pt-6 border-t border-gray-100">
                  <h4 className="text-sm font-bold text-gray-900 mb-4">Additional Information</h4>
                  
                  {selectedTx.type === 'withdrawal' && txDetails.bank_details && (
                    <div className="bg-gray-50 p-4 rounded-lg space-y-2 text-sm">
                      {txDetails.bank_details.walletAddress ? (
                        <>
                          <div className="flex justify-between">
                            <span className="text-gray-500">Wallet Address:</span>
                            <span className="font-medium text-gray-900 break-all ml-4 text-right">{txDetails.bank_details.walletAddress}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-500">Network:</span>
                            <span className="font-medium text-gray-900">{txDetails.bank_details.network}</span>
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="flex justify-between">
                            <span className="text-gray-500">Bank Name:</span>
                            <span className="font-medium text-gray-900">{txDetails.bank_details.bankName}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-500">Account Name:</span>
                            <span className="font-medium text-gray-900">{txDetails.bank_details.accountName}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-500">Account Number:</span>
                            <span className="font-medium text-gray-900">{txDetails.bank_details.accountNumber}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-500">Routing Number:</span>
                            <span className="font-medium text-gray-900">{txDetails.bank_details.routingNumber}</span>
                          </div>
                        </>
                      )}
                    </div>
                  )}

                  {selectedTx.type === 'deposit' && txDetails.payment_method && (
                    <div className="bg-gray-50 p-4 rounded-lg space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-500">Payment Method:</span>
                        <span className="font-medium text-gray-900 capitalize">{txDetails.payment_method ? txDetails.payment_method.replace('_', ' ') : 'N/A'}</span>
                      </div>
                      {txDetails.reference_number && (
                        <div className="flex justify-between">
                          <span className="text-gray-500">Reference:</span>
                          <span className="font-medium text-gray-900">{txDetails.reference_number}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ) : null}
            </div>
            <div className="p-6 border-t border-gray-100 flex justify-end">
              <button
                onClick={() => setSelectedTx(null)}
                className="px-4 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 font-medium"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
