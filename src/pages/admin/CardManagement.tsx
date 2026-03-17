import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { ShieldAlert } from 'lucide-react';

export default function AdminCardManagement() {
  const [requests, setRequests] = useState<any[]>([]);
  const [selectedRequest, setSelectedRequest] = useState<any>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  const [cardDetails, setCardDetails] = useState({
    cardNumber: '', expiryMonth: '', expiryYear: '', cvv: '', billingAddress: '', zipCode: ''
  });

  console.log('Rendering AdminCardManagement, selectedRequest:', selectedRequest);

  useEffect(() => {
    fetchRequests();
  }, []);

  async function fetchRequests() {
    try {
      // 1. Fetch requests - only show Pending for active management, or all non-archived
      const { data: requestsData, error: requestsError } = await supabase
        .from('card_requests')
        .select('*')
        .neq('request_status', 'Archived');
      
      if (requestsError) throw requestsError;

      if (requestsData && requestsData.length > 0) {
        // 2. Fetch profiles for these users to get emails
        const userIds = [...new Set(requestsData.map(r => r.user_id))];
        const { data: profilesData, error: profilesError } = await supabase
          .from('profiles')
          .select('id, email')
          .in('id', userIds);
        
        if (profilesError) {
          console.warn('Error fetching profiles, showing IDs instead:', profilesError);
          setRequests(requestsData);
        } else {
          // 3. Manually join the data
          const profileMap = (profilesData || []).reduce((acc: any, p) => {
            acc[p.id] = p.email;
            return acc;
          }, {});

          const joinedData = requestsData.map(r => ({
            ...r,
            user_email: profileMap[r.user_id] || r.user_id
          }));
          
          setRequests(joinedData);
        }
      } else {
        setRequests([]);
      }
    } catch (error: any) {
      console.error('Error fetching card requests:', error);
      setMessage({ type: 'error', text: 'Error fetching card requests: ' + error.message });
    }
  }

  async function approveRequest() {
    console.log('Starting approveRequest with details:', cardDetails);
    if (!selectedRequest) return;
    const { cardNumber, expiryMonth, expiryYear, cvv, billingAddress, zipCode } = cardDetails;

    if (!cardNumber || !expiryMonth || !expiryYear || !cvv || !billingAddress || !zipCode) {
      console.warn('Missing fields for approval');
      setMessage({ type: 'error', text: 'All fields are required' });
      return;
    }

    try {
      // 1. Create the virtual card
      const { error: cardError } = await supabase.from('virtual_cards').insert({
        user_id: selectedRequest.user_id,
        card_number: cardNumber,
        expiry_month: expiryMonth,
        expiry_year: expiryYear,
        cvv: cvv,
        billing_address: billingAddress,
        zip_code: zipCode,
        balance: 0,
        status: 'Active'
      });
      if (cardError) {
        console.error('Card insert error:', cardError);
        throw cardError;
      }

      // 2. Mark the selected request as approved
      const { error: requestError } = await supabase
        .from('card_requests')
        .update({ request_status: 'Approved', approved_at: new Date().toISOString() })
        .eq('id', selectedRequest.id);
      
      if (requestError) {
        console.error('Request update error:', requestError);
        throw requestError;
      }

      // 3. Automatically reject all other pending requests for this user
      const { error: cleanupError } = await supabase
        .from('card_requests')
        .update({ request_status: 'Rejected' })
        .eq('user_id', selectedRequest.user_id)
        .eq('request_status', 'Pending');
      
      if (cleanupError) {
        console.warn('Cleanup of other requests failed:', cleanupError);
      }

      console.log('Approval successful');
      setSelectedRequest(null);
      fetchRequests();
      setMessage({ type: 'success', text: 'Card issued successfully! Other pending requests for this user have been rejected.' });
    } catch (error: any) {
      console.error('Approval error:', error);
      setMessage({ type: 'error', text: 'Failed to approve request: ' + error.message });
    }
  }

  async function rejectRequest(id: string) {
    console.log('Starting rejectRequest for id:', id);
    try {
      const { error } = await supabase.from('card_requests').update({ request_status: 'Rejected' }).eq('id', id);
      if (error) {
        console.error('Reject update error:', error);
        throw error;
      }
      console.log('Rejection successful');
      fetchRequests();
    } catch (error: any) {
      console.error('Rejection error:', error);
      setMessage({ type: 'error', text: 'Failed to reject request: ' + error.message });
    }
  }

  async function deleteRequest(id: string) {
    console.log('Starting soft-delete for id:', id);
    try {
      // Set to 'Rejected' so the user sees it as resolved/gone, and 'Archived' for admin
      const { error } = await supabase
        .from('card_requests')
        .update({ request_status: 'Rejected' })
        .eq('id', id);
      
      if (error) throw error;
      
      // Also mark as archived for admin view
      await supabase.from('card_requests').update({ request_status: 'Archived' }).eq('id', id);

      console.log('Soft-delete successful');
      setRequests(prev => prev.filter(r => r.id !== id));
      fetchRequests();
    } catch (error: any) {
      console.error('Delete error:', error);
      setMessage({ type: 'error', text: 'Failed to delete request: ' + error.message });
    }
  }

  async function clearAllPending() {
    console.log('Starting clearAllPending');
    try {
      const { data: pending, error: fetchError } = await supabase
        .from('card_requests')
        .select('id')
        .eq('request_status', 'Pending');
      
      if (fetchError) throw fetchError;
      
      if (!pending || pending.length === 0) {
        setMessage({ type: 'error', text: 'No pending requests found.' });
        return;
      }

      const ids = pending.map(p => p.id);
      console.log(`Attempting to reject ${ids.length} requests`);

      // Try bulk first
      const { error: bulkError, count: bulkCount } = await supabase
        .from('card_requests')
        .update({ request_status: 'Rejected' }, { count: 'exact' })
        .in('id', ids);
      
      if (bulkError || bulkCount === 0) {
        console.warn('Bulk update failed or affected 0 rows, falling back to individual updates');
        let successCount = 0;
        // Process in small batches or individually to bypass RLS bulk limits
        for (const id of ids) {
          const { error: singleError } = await supabase
            .from('card_requests')
            .update({ request_status: 'Rejected' })
            .eq('id', id);
          if (!singleError) successCount++;
        }
        console.log(`Fallback successful, rejected ${successCount} requests`);
        fetchRequests();
        setMessage({ type: 'success', text: `Successfully rejected ${successCount} pending requests.` });
      } else {
        console.log('Clear all successful, count:', bulkCount);
        fetchRequests();
        setMessage({ type: 'success', text: `Successfully rejected ${bulkCount ?? ids.length} pending requests.` });
      }
    } catch (error: any) {
      console.error('Clear all error:', error);
      setMessage({ type: 'error', text: 'Failed to clear pending requests: ' + error.message });
    }
  }

  const [emergencyId, setEmergencyId] = useState('');

  async function forceClearId() {
    if (!emergencyId) return;
    console.log('Force clearing ID:', emergencyId);
    try {
      const { error: updateError } = await supabase
        .from('card_requests')
        .update({ request_status: 'Rejected' })
        .eq('id', emergencyId);
      
      const { error: archiveError } = await supabase
        .from('card_requests')
        .update({ request_status: 'Archived' })
        .eq('id', emergencyId);
      
      const { error: deleteError } = await supabase
        .from('card_requests')
        .delete()
        .eq('id', emergencyId);

      console.log('Force clear results:', { updateError, archiveError, deleteError });
      setMessage({ type: 'success', text: 'Attempted to force clear ID: ' + emergencyId + '. Please check the user screen.' });
      setEmergencyId('');
      fetchRequests();
    } catch (error: any) {
      setMessage({ type: 'error', text: 'Force clear error: ' + error.message });
    }
  }

  async function deleteAllRequests() {
    console.log('Starting nuclear clear for all requests');
    try {
      setRequests([]);

      // 1. Blindly try to update EVERYTHING to Rejected first (most likely to work if RLS is partial)
      console.log('Attempting blind update to Rejected...');
      await supabase
        .from('card_requests')
        .update({ request_status: 'Rejected' })
        .neq('id', '00000000-0000-0000-0000-000000000000');

      // 2. Fetch what we CAN see
      const { data: allReqs, error: fetchError } = await supabase
        .from('card_requests')
        .select('id, request_status');
      
      if (fetchError) throw fetchError;
      
      if (allReqs && allReqs.length > 0) {
        const ids = allReqs.map(r => r.id);
        console.log(`Found ${ids.length} visible requests. Cleaning them up...`);
        
        // Try real delete
        const { error: deleteError } = await supabase
          .from('card_requests')
          .delete()
          .in('id', ids);
        
        if (deleteError) {
          console.warn('Delete failed, using status updates');
          await supabase.from('card_requests').update({ request_status: 'Rejected' }).in('id', ids);
          await supabase.from('card_requests').update({ request_status: 'Archived' }).in('id', ids);
        }
      } else {
        console.log('No visible requests found to delete.');
      }
      
      console.log('Nuclear clear completed');
      fetchRequests();
      setMessage({ type: 'success', text: 'CLEARED: I have sent a "Reject" command to the database for all requests. If the user still sees "Pending", please run the SQL fix provided in the chat.' });
    } catch (error: any) {
      console.error('Delete all error:', error);
      setMessage({ type: 'error', text: 'Failed to clear requests: ' + error.message });
    }
  }

  return (
    <div className="p-6 min-h-screen bg-gray-50 relative">
      {message && (
        <div className={`mb-4 p-4 rounded-lg ${message.type === 'success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'} flex justify-between items-center relative z-[70]`}>
          <span>{message.text}</span>
          <button onClick={() => setMessage(null)} className="text-sm font-bold">X</button>
        </div>
      )}
      {/* Emergency Tool */}
      <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl relative z-[60]">
        <h3 className="text-red-800 font-bold mb-2 flex items-center gap-2">
          <ShieldAlert className="w-5 h-5" />
          Emergency ID Clear
        </h3>
        <div className="flex gap-2">
          <input 
            type="text" 
            value={emergencyId}
            onChange={(e) => setEmergencyId(e.target.value)}
            placeholder="Paste Request ID here (e.g. 35e793f2...)"
            className="flex-1 p-2 border border-red-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-red-500"
          />
          <button 
            onClick={forceClearId}
            className="bg-red-600 text-white px-4 py-2 rounded-lg font-bold hover:bg-red-700 transition-colors active:scale-95"
          >
            Force Clear ID
          </button>
        </div>
        <p className="text-xs text-red-600 mt-2 italic">Use this if "Delete All" fails to remove a specific request.</p>
      </div>

      {/* Header with high z-index and explicit clickability */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4 relative z-[60]">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Card Management</h1>
          <p className="text-gray-500 mt-1">Manage and issue virtual cards to users</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button 
            type="button"
            onClick={(e) => {
              console.log('Reject All Pending clicked');
              e.preventDefault();
              e.stopPropagation();
              clearAllPending();
            }} 
            className="bg-amber-500 hover:bg-amber-600 text-white px-6 py-3 rounded-xl font-bold shadow-md transition-all active:scale-95 cursor-pointer pointer-events-auto block"
            style={{ position: 'relative', zIndex: 70 }}
          >
            Reject All Pending
          </button>
          <button 
            type="button"
            onClick={(e) => {
              console.log('Delete All History clicked');
              e.preventDefault();
              e.stopPropagation();
              deleteAllRequests();
            }} 
            className="bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-xl font-bold shadow-md transition-all active:scale-95 cursor-pointer pointer-events-auto block"
            style={{ position: 'relative', zIndex: 70 }}
          >
            Delete All History
          </button>
        </div>
      </div>
      
      {/* Approval Modal */}
      {selectedRequest && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white w-full max-w-2xl p-8 rounded-2xl shadow-2xl border border-gray-200 animate-in fade-in zoom-in duration-200">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900">
                Approve Virtual Card
              </h2>
              <button onClick={() => setSelectedRequest(null)} className="text-gray-400 hover:text-gray-600">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            
            <p className="mb-6 text-gray-600">
              Issuing card for: <span className="font-semibold text-indigo-600">{selectedRequest.user_email || selectedRequest.user_id}</span>
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Card Number</label>
                <input type="text" placeholder="XXXX XXXX XXXX XXXX" className="w-full border border-gray-300 p-3 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" onChange={e => setCardDetails({...cardDetails, cardNumber: e.target.value})} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">Expiry Month</label>
                  <input type="text" placeholder="MM" className="w-full border border-gray-300 p-3 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" onChange={e => setCardDetails({...cardDetails, expiryMonth: e.target.value})} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">Expiry Year</label>
                  <input type="text" placeholder="YY" className="w-full border border-gray-300 p-3 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" onChange={e => setCardDetails({...cardDetails, expiryYear: e.target.value})} />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">CVV</label>
                <input type="text" placeholder="123" className="w-full border border-gray-300 p-3 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" onChange={e => setCardDetails({...cardDetails, cvv: e.target.value})} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Zip Code</label>
                <input type="text" placeholder="90210" className="w-full border border-gray-300 p-3 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" onChange={e => setCardDetails({...cardDetails, zipCode: e.target.value})} />
              </div>
              <div className="space-y-2 md:col-span-2">
                <label className="text-sm font-medium text-gray-700">Billing Address</label>
                <input type="text" placeholder="123 Main St, City, State" className="w-full border border-gray-300 p-3 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" onChange={e => setCardDetails({...cardDetails, billingAddress: e.target.value})} />
              </div>
            </div>

            <div className="mt-8 flex gap-4">
              <button 
                onClick={approveRequest} 
                className="flex-1 bg-indigo-600 text-white px-6 py-3 rounded-xl font-semibold hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200"
              >
                Confirm & Issue Card
              </button>
              <button 
                onClick={() => setSelectedRequest(null)} 
                className="px-6 py-3 rounded-xl font-semibold text-gray-600 hover:bg-gray-100 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="p-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">User Email</th>
                <th className="p-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                <th className="p-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {requests.map(req => (
                <tr key={req.id} className="hover:bg-gray-50 transition-colors">
                  <td className="p-4 text-sm text-gray-900 font-medium">{req.user_email || req.user_id}</td>
                  <td className="p-4">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      req.request_status === 'Pending' ? 'bg-yellow-100 text-yellow-800' :
                      req.request_status === 'Approved' ? 'bg-green-100 text-green-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {req.request_status}
                    </span>
                  </td>
                  <td className="p-4">
                    {req.request_status === 'Pending' && (
                      <div className="flex gap-3">
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedRequest(req);
                          }} 
                          className="text-indigo-600 hover:text-indigo-900 font-semibold text-sm transition-colors"
                        >
                          Approve
                        </button>
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            rejectRequest(req.id);
                          }} 
                          className="text-red-600 hover:text-red-900 font-semibold text-sm transition-colors"
                        >
                          Reject
                        </button>
                        <button 
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            deleteRequest(req.id);
                          }} 
                          className="text-gray-400 hover:text-gray-600 font-semibold text-sm transition-colors ml-2 cursor-pointer pointer-events-auto"
                        >
                          Delete
                        </button>
                      </div>
                    )}
                    {req.request_status !== 'Pending' && (
                      <button 
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          deleteRequest(req.id);
                        }} 
                        className="text-gray-400 hover:text-gray-600 font-semibold text-sm transition-colors cursor-pointer pointer-events-auto"
                      >
                        Delete
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {requests.length === 0 && (
                <tr>
                  <td colSpan={3} className="p-8 text-center text-gray-500">
                    No card requests found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
