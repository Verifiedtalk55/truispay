import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { ArrowUpRight, ArrowDownRight, Send, History } from 'lucide-react';
import { formatCurrency } from '../../utils/format';

interface Transaction {
  id: string;
  type: string;
  amount: number;
  currency: string;
  status: string;
  created_at: string;
  description?: string;
  transfers?: {
    receiver_id: string;
    recipient_details: any;
  }[];
}

export default function Transactions() {
  const { user } = useAuthStore();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchTransactions();
    }
  }, [user]);

  const fetchTransactions = async () => {
    try {
      const { data } = await supabase
        .from('transactions')
        .select('*, transfers(*)')
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false })
        .limit(20);

      if (data) setTransactions(data);
    } catch (error) {
      console.error('Error fetching transactions:', error);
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
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Transaction History</h1>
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
                    {transaction.transfers && transaction.transfers.length > 0 && (
                      <p className="text-xs text-gray-500 mt-0.5">
                        To: {transaction.transfers[0].recipient_details?.wallet_id || transaction.transfers[0].recipient_details?.email || transaction.transfers[0].receiver_id}
                      </p>
                    )}
                    <p className="text-xs text-gray-400 mt-0.5 font-mono">ID: {transaction.id.slice(0, 8)}</p>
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
                    {transaction.status === 'completed' ? 'Success' : transaction.status.charAt(0).toUpperCase() + transaction.status.slice(1)}
                  </p>
                </div>
              </div>
            </li>
          ))}
          {transactions.length === 0 && (
            <li className="p-8 text-center text-gray-500 text-sm">
              No transactions found.
            </li>
          )}
        </ul>
      </div>
    </div>
  );
}
