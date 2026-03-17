import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import VirtualCard from '../../components/VirtualCard';
import { PlusCircle, X } from 'lucide-react';

export default function VirtualCards() {
  const [card, setCard] = useState<any>(null);
  const [request, setRequest] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [usdWallet, setUsdWallet] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showTopUpModal, setShowTopUpModal] = useState(false);
  const [topUpAmount, setTopUpAmount] = useState('');
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  const [showConfirmCancel, setShowConfirmCancel] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      console.log('Fetching data for user:', user.id);
      
      const { data: profileData } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('id', user.id)
        .single();
      if (profileData) setProfile(profileData);

      const { data: cardData, error: cardError } = await supabase
        .from('virtual_cards')
        .select('*')
        .eq('user_id', user.id)
        .neq('status', 'Deleted')
        .maybeSingle();
      console.log('Card data:', cardData, 'Card error:', cardError);
      if (cardData) setCard(cardData);
      else setCard(null);

      const { data: requestData, error: requestError } = await supabase
        .from('card_requests')
        .select('*')
        .eq('user_id', user.id)
        .eq('request_status', 'Pending');
      console.log('Request data:', requestData, 'Request error:', requestError);
      if (requestData && requestData.length > 0) {
        setRequest(requestData[0]);
      } else {
        setRequest(null);
      }

      const { data: walletData } = await supabase
        .from('wallets')
        .select('*')
        .eq('user_id', user.id)
        .eq('currency', 'USD')
        .maybeSingle();
      if (walletData) setUsdWallet(walletData);
    }
    setLoading(false);
  }

  async function handleAction(action: string) {
    if (!card) return;
    
    let updates = {};
    if (action === 'Activate') updates = { status: 'Active' };
    if (action === 'Freeze') updates = { status: 'Frozen' };
    if (action === 'Delete') updates = { status: 'Deleted' };

    const { error } = await supabase
      .from('virtual_cards')
      .update(updates)
      .eq('id', card.id);
      
    if (!error) fetchData();
  }

  async function handleTopUp() {
    if (!card || !usdWallet || !topUpAmount || isSubmitting) return;
    
    const amount = parseFloat(topUpAmount);
    if (isNaN(amount) || amount <= 0) {
      setMessage({ type: 'error', text: 'Please enter a valid amount.' });
      return;
    }

    if (amount > usdWallet.balance) {
      setMessage({ type: 'error', text: 'Insufficient USD balance.' });
      return;
    }

    setIsSubmitting(true);
    try {
      const { data, error: rpcError } = await supabase.rpc('top_up_virtual_card', {
        p_wallet_id: usdWallet.id,
        p_card_id: card.id,
        p_amount: amount
      });

      if (rpcError) throw rpcError;

      setMessage({ type: 'success', text: 'Card topped up successfully!' });
      setShowTopUpModal(false);
      setTopUpAmount('');
      fetchData();
    } catch (error: any) {
      console.error('Top up error:', error);
      setMessage({ type: 'error', text: 'Failed to top up card: ' + error.message });
    } finally {
      setIsSubmitting(false);
    }
  }

  async function requestCard() {
    if (isSubmitting) return;
    
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setMessage({ type: 'error', text: 'Please log in to request a card.' });
      return;
    }

    // Double check if a request is already pending before submitting
    const { data: existingRequest, error: checkError } = await supabase
      .from('card_requests')
      .select('id')
      .eq('user_id', user.id)
      .eq('request_status', 'Pending')
      .maybeSingle();

    if (checkError) {
      console.error('Error checking existing requests:', checkError);
    }

    if (existingRequest) {
      setMessage({ type: 'error', text: 'You already have a pending card request.' });
      fetchData();
      return;
    }
    
    setIsSubmitting(true);
    try {
      const { error } = await supabase.from('card_requests').insert({ 
        user_id: user.id, 
        request_status: 'Pending',
        requested_at: new Date().toISOString()
      });
      
      if (error) throw error;
      
      setMessage({ type: 'success', text: 'Card request submitted successfully!' });
      fetchData();
    } catch (error: any) {
      console.error('Request error:', error);
      setMessage({ type: 'error', text: 'Failed to submit request: ' + error.message });
    } finally {
      setIsSubmitting(false);
    }
  }

  async function cancelRequest() {
    if (!request || isSubmitting) return;
    
    setIsSubmitting(true);
    try {
      const { error } = await supabase
        .from('card_requests')
        .update({ request_status: 'Rejected' })
        .eq('id', request.id);
      
      if (error) throw error;
      
      setMessage({ type: 'success', text: 'Request cancelled successfully.' });
      setShowConfirmCancel(false);
      fetchData();
    } catch (error: any) {
      console.error('Cancel error:', error);
      setMessage({ type: 'error', text: 'Failed to cancel request: ' + error.message });
      setShowConfirmCancel(false);
    } finally {
      setIsSubmitting(false);
    }
  }

  if (loading) return (
    <div className="p-6 flex items-center justify-center min-h-[400px]">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
    </div>
  );

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Virtual Cards</h1>
        {card && card.status === 'Active' && (
          <button 
            onClick={() => setShowTopUpModal(true)}
            className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors font-semibold"
          >
            <PlusCircle className="h-5 w-5" /> Add Money
          </button>
        )}
      </div>

      {card ? (
        <VirtualCard 
          card={card} 
          userName={profile?.full_name || 'TRUIST CUSTOMER'} 
          onAction={handleAction} 
        />
      ) : request ? (
        <div className="flex flex-col gap-4">
          <div className="p-4 bg-yellow-100 text-yellow-800 rounded-lg flex justify-between items-center">
            <span>Card Request Pending</span>
            <button 
              onClick={() => setShowConfirmCancel(true)}
              disabled={isSubmitting}
              className="text-red-600 hover:text-red-800 text-sm font-bold bg-red-50 px-3 py-1 rounded-md border border-red-200"
            >
              {isSubmitting ? 'Cancelling...' : 'Cancel Request'}
            </button>
          </div>
        </div>
      ) : (
        <button 
          onClick={requestCard} 
          disabled={isSubmitting}
          className="bg-indigo-600 text-white px-6 py-3 rounded-lg hover:bg-indigo-700 disabled:bg-gray-400"
        >
          {isSubmitting ? 'Submitting...' : 'Request Virtual Card'}
        </button>
      )}

      {/* Top Up Modal */}
      {showTopUpModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-gray-900">Add Money to Card</h2>
              <button onClick={() => setShowTopUpModal(false)} className="text-gray-400 hover:text-gray-600">
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="p-4 bg-indigo-50 rounded-xl">
                <p className="text-sm text-indigo-600 mb-1">Available USD Balance</p>
                <p className="text-2xl font-bold text-indigo-900">${usdWallet?.balance?.toFixed(2) || '0.00'}</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Amount to Add (USD)</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 font-bold">$</span>
                  <input 
                    type="number" 
                    value={topUpAmount}
                    onChange={(e) => setTopUpAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full pl-8 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all font-bold text-lg"
                  />
                </div>
              </div>

              <button 
                onClick={handleTopUp}
                disabled={isSubmitting || !topUpAmount}
                className="w-full bg-indigo-600 text-white py-4 rounded-xl font-bold hover:bg-indigo-700 transition-all active:scale-[0.98] disabled:bg-gray-300 disabled:cursor-not-allowed mt-2 shadow-lg shadow-indigo-200"
              >
                {isSubmitting ? 'Processing...' : 'Confirm Top Up'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showConfirmCancel && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-xl">
            <h3 className="text-xl font-bold mb-4">Cancel Request</h3>
            <p className="text-gray-600 mb-6">Are you sure you want to cancel this card request?</p>
            <div className="flex gap-4">
              <button
                onClick={() => setShowConfirmCancel(false)}
                className="flex-1 py-3 px-4 border border-gray-200 rounded-xl font-medium text-gray-700 hover:bg-gray-50 transition-colors"
              >
                No, Keep It
              </button>
              <button
                onClick={cancelRequest}
                disabled={isSubmitting}
                className="flex-1 py-3 px-4 bg-red-600 text-white rounded-xl font-medium hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                {isSubmitting ? 'Cancelling...' : 'Yes, Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}

      {message && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-xl text-center">
            <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${message.type === 'success' ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
              {message.type === 'success' ? (
                <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              ) : (
                <X className="w-8 h-8" />
              )}
            </div>
            <h3 className="text-xl font-bold mb-2">{message.type === 'success' ? 'Success' : 'Error'}</h3>
            <p className="text-gray-600 mb-6">{message.text}</p>
            <button
              onClick={() => setMessage(null)}
              className="w-full py-3 px-4 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-700 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
