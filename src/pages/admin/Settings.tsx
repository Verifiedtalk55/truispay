import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Save, Loader2 } from 'lucide-react';
import { RichTextEditor } from '../../components/RichTextEditor';
import { ErrorBoundary } from '../../components/ErrorBoundary';

export default function AdminSettings() {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  const [settings, setSettings] = useState<any>({
    site_name: 'Truist Wallet',
    logo_url: '',
    support_email: 'support@truistwallet.com',
    allow_registrations: true,
    maintenance_mode: false,
    bank_transfer_instructions: 'Bank: Truist Global Bank\nAccount Name: Truist Wallet Inc.\nAccount Number: 1234567890\nRouting Number: 098765432',
    credit_card_instructions: 'Please contact support to process your credit card deposit.',
    crypto_instructions: 'Send USDT (ERC20) to: 0x1234567890abcdef1234567890abcdef12345678',
  });

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    setLoading(true);
    const { data } = await supabase.from('settings').select('*');
    if (data) {
      const newSettings = { ...settings };
      data.forEach(item => {
        newSettings[item.key] = item.value;
      });
      setSettings(newSettings);
    }
    setLoading(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    
    try {
      const updates = Object.entries(settings).map(([key, value]) => ({
        key,
        value
      }));

      for (const update of updates) {
        await supabase
          .from('settings')
          .upsert(update);
      }
      
      setMessage({ type: 'success', text: 'Settings saved successfully' });
      setTimeout(() => setMessage(null), 3000);
    } catch (error) {
      console.error('Error saving settings:', error);
      setMessage({ type: 'error', text: 'Failed to save settings' });
      setTimeout(() => setMessage(null), 3000);
    } finally {
      setSaving(false);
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
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">System Settings</h1>
          <p className="mt-1 text-sm text-gray-500">Manage global application settings</p>
        </div>
        <div className="flex items-center space-x-4">
          {message && (
            <span className={`text-sm font-medium ${message.type === 'success' ? 'text-green-600' : 'text-red-600'}`}>
              {message.text}
            </span>
          )}
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:opacity-50"
          >
            {saving ? <Loader2 className="h-5 w-5 animate-spin mr-2" /> : <Save className="h-5 w-5 mr-2" />}
            Save Changes
          </button>
        </div>
      </div>

      <div className="bg-white shadow rounded-lg p-6">
        <form className="space-y-6">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-gray-700">Site Name</label>
              <input
                type="text"
                value={settings.site_name}
                onChange={(e) => setSettings({ ...settings, site_name: e.target.value })}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Logo URL</label>
              <input
                type="text"
                value={settings.logo_url}
                onChange={(e) => setSettings({ ...settings, logo_url: e.target.value })}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Support Email</label>
              <input
                type="email"
                value={settings.support_email}
                onChange={(e) => setSettings({ ...settings, support_email: e.target.value })}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border"
              />
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-medium text-gray-900 border-b pb-2">Deposit Instructions</h3>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Bank Transfer Instructions</label>
              <div className="bg-white">
                <ErrorBoundary>
                  <RichTextEditor
                    value={settings.bank_transfer_instructions}
                    onChange={(val) => setSettings({ ...settings, bank_transfer_instructions: val })}
                  />
                </ErrorBoundary>
              </div>
              <p className="mt-1 text-xs text-gray-500">Displayed to users when they select Bank Transfer.</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Credit Card Instructions</label>
              <div className="bg-white">
                <ErrorBoundary>
                  <RichTextEditor
                    value={settings.credit_card_instructions}
                    onChange={(val) => setSettings({ ...settings, credit_card_instructions: val })}
                  />
                </ErrorBoundary>
              </div>
              <p className="mt-1 text-xs text-gray-500">Displayed to users when they select Credit Card.</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Crypto Instructions</label>
              <div className="bg-white">
                <ErrorBoundary>
                  <RichTextEditor
                    value={settings.crypto_instructions}
                    onChange={(val) => setSettings({ ...settings, crypto_instructions: val })}
                  />
                </ErrorBoundary>
              </div>
              <p className="mt-1 text-xs text-gray-500">Displayed to users when they select Crypto.</p>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-medium text-gray-900 border-b pb-2">System Access</h3>
            <div className="flex items-start">
              <div className="flex h-5 items-center">
                <input
                  type="checkbox"
                  checked={settings.allow_registrations}
                  onChange={(e) => setSettings({ ...settings, allow_registrations: e.target.checked })}
                  className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                />
              </div>
              <div className="ml-3 text-sm">
                <label className="font-medium text-gray-700">Allow New Registrations</label>
                <p className="text-gray-500">When disabled, new users cannot sign up.</p>
              </div>
            </div>

            <div className="flex items-start">
              <div className="flex h-5 items-center">
                <input
                  type="checkbox"
                  checked={settings.maintenance_mode}
                  onChange={(e) => setSettings({ ...settings, maintenance_mode: e.target.checked })}
                  className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                />
              </div>
              <div className="ml-3 text-sm">
                <label className="font-medium text-gray-700">Maintenance Mode</label>
                <p className="text-gray-500">When enabled, only admins can access the application.</p>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
