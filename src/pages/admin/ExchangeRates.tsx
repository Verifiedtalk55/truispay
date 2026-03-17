import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Plus, Edit2, Trash2, Loader2, RefreshCw } from 'lucide-react';
import { CURRENCY_INFO } from '../../utils/currencies';

interface ExchangeRate {
  id: string;
  from_currency: string;
  to_currency: string;
  rate: number;
  fee_percentage: number;
  is_active: boolean;
}

export default function AdminExchangeRates() {
  const [rates, setRates] = useState<ExchangeRate[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRate, setEditingRate] = useState<ExchangeRate | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  const [rateToDelete, setRateToDelete] = useState<string | null>(null);
  
  const [formData, setFormData] = useState({
    from_currency: 'USD',
    to_currency: 'EUR',
    rate: '',
    fee_percentage: '0',
    is_active: true
  });

  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchRates();

    // Subscribe to exchange rate changes
    const rateSubscription = supabase
      .channel('admin_rate_changes')
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'exchange_rates'
      }, () => {
        fetchRates();
      })
      .subscribe();

    return () => {
      rateSubscription.unsubscribe();
    };
  }, []);

  const fetchRates = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('exchange_rates')
      .select('*')
      .order('from_currency', { ascending: true });
      
    if (error) {
      console.error('Error fetching rates:', error);
    } else {
      setRates(data || []);
    }
    setLoading(false);
  };

  const handleOpenModal = (rate?: ExchangeRate) => {
    if (rate) {
      setEditingRate(rate);
      setFormData({
        from_currency: rate.from_currency,
        to_currency: rate.to_currency,
        rate: rate.rate.toString(),
        fee_percentage: rate.fee_percentage.toString(),
        is_active: rate.is_active
      });
    } else {
      setEditingRate(null);
      setFormData({
        from_currency: 'USD',
        to_currency: 'EUR',
        rate: '',
        fee_percentage: '0',
        is_active: true
      });
    }
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const payload = {
        from_currency: formData.from_currency,
        to_currency: formData.to_currency,
        rate: Number(formData.rate),
        fee_percentage: Number(formData.fee_percentage),
        is_active: formData.is_active
      };

      if (editingRate) {
        const { error } = await supabase
          .from('exchange_rates')
          .update(payload)
          .eq('id', editingRate.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('exchange_rates')
          .insert([payload]);
        if (error) throw error;
      }

      setIsModalOpen(false);
      setMessage({ type: 'success', text: 'Exchange rate saved successfully.' });
      fetchRates();
    } catch (error: any) {
      console.error('Error saving rate:', error);
      setMessage({ type: 'error', text: error.message || 'Failed to save exchange rate' });
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!rateToDelete) return;
    
    try {
      const { error } = await supabase
        .from('exchange_rates')
        .delete()
        .eq('id', rateToDelete);
        
      if (error) throw error;
      setMessage({ type: 'success', text: 'Exchange rate deleted successfully.' });
      fetchRates();
    } catch (error: any) {
      console.error('Error deleting rate:', error);
      setMessage({ type: 'error', text: 'Failed to delete exchange rate' });
    } finally {
      setRateToDelete(null);
    }
  };

  const handleDelete = (id: string) => {
    setRateToDelete(id);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-full">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {message && (
        <div className={`p-4 rounded-md ${message.type === 'success' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'} flex justify-between items-center`}>
          <span>{message.text}</span>
          <button onClick={() => setMessage(null)} className="text-sm font-bold">X</button>
        </div>
      )}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Exchange Rates</h1>
          <p className="mt-1 text-sm text-gray-500">Manage currency exchange rates and fees.</p>
        </div>
        <div className="flex space-x-3">
          <button
            onClick={fetchRates}
            className="flex items-center px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors"
            title="Refresh Rates"
          >
            <RefreshCw className={`h-5 w-5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={() => handleOpenModal()}
            className="flex items-center px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 transition-colors shadow-sm"
          >
            <Plus className="h-5 w-5 mr-2" />
            Add Rate
          </button>
        </div>
      </div>

      <div className="bg-white shadow rounded-lg overflow-x-auto border border-gray-200">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Pair</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Rate</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Fee (%)</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {rates.map((rate) => (
              <tr key={rate.id}>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm font-medium text-gray-900">
                    {CURRENCY_INFO[rate.from_currency]?.flag || '🌍'} {rate.from_currency} → {CURRENCY_INFO[rate.to_currency]?.flag || '🌍'} {rate.to_currency}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm text-gray-900">{rate.rate}</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm text-gray-900">{rate.fee_percentage}%</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${rate.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                    {rate.is_active ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  <div className="flex justify-end items-center space-x-3">
                    <button
                      onClick={() => handleOpenModal(rate)}
                      className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors"
                    >
                      <Edit2 className="h-3.5 w-3.5 mr-1.5" />
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(rate.id)}
                      className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded-md shadow-sm text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5 mr-1.5" />
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {rates.length === 0 && (
              <tr>
                <td colSpan={5} className="px-6 py-4 text-center text-sm text-gray-500">
                  No exchange rates found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">
              {editingRate ? 'Edit Exchange Rate' : 'Add Exchange Rate'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">From Currency</label>
                  {editingRate ? (
                    <div className="mt-1 block w-full rounded-md border-gray-200 bg-gray-50 p-2 border text-gray-500 sm:text-sm">
                      {formData.from_currency}
                    </div>
                  ) : (
                    <select
                      required
                      value={formData.from_currency}
                      onChange={(e) => setFormData({ ...formData, from_currency: e.target.value })}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border"
                    >
                      {Object.keys(CURRENCY_INFO).sort().map(code => (
                        <option key={code} value={code}>
                          {CURRENCY_INFO[code].flag} {code}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">To Currency</label>
                  {editingRate ? (
                    <div className="mt-1 block w-full rounded-md border-gray-200 bg-gray-50 p-2 border text-gray-500 sm:text-sm">
                      {formData.to_currency}
                    </div>
                  ) : (
                    <select
                      required
                      value={formData.to_currency}
                      onChange={(e) => setFormData({ ...formData, to_currency: e.target.value })}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border"
                    >
                      {Object.keys(CURRENCY_INFO).sort().map(code => (
                        <option key={code} value={code}>
                          {CURRENCY_INFO[code].flag} {code}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Exchange Rate</label>
                <input
                  type="number"
                  step="0.000001"
                  required
                  value={formData.rate}
                  onChange={(e) => setFormData({ ...formData, rate: e.target.value })}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border"
                  placeholder="0.85"
                />
                <p className="mt-1 text-xs text-gray-500">1 {formData.from_currency || 'From'} = {formData.rate || 'X'} {formData.to_currency || 'To'}</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Fee Percentage (%)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={formData.fee_percentage}
                  onChange={(e) => setFormData({ ...formData, fee_percentage: e.target.value })}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border"
                  placeholder="1.5"
                />
              </div>

              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="is_active"
                  checked={formData.is_active}
                  onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                  className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                />
                <label htmlFor="is_active" className="ml-2 block text-sm text-gray-900">
                  Active
                </label>
              </div>

              <div className="flex justify-end space-x-3 mt-6">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50"
                >
                  {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {rateToDelete && (
        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-sm w-full p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Confirm Deletion</h3>
            <p className="text-sm text-gray-500 mb-6">
              Are you sure you want to delete this exchange rate? This action cannot be undone.
            </p>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setRateToDelete(null)}
                className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-red-600 hover:bg-red-700"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
