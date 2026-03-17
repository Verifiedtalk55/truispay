import React, { useState, useEffect } from 'react';
import { useAuthStore } from '../../store/authStore';
import { supabase } from '../../lib/supabase';
import { User, ShieldCheck, AlertCircle, Clock, Upload } from 'lucide-react';

export default function Profile() {
  const { profile } = useAuthStore();
  const [kycStatus, setKycStatus] = useState(profile?.kyc_status || 'none');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  // Form state
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [phone, setPhone] = useState('');
  const [idNumber, setIdNumber] = useState('');
  const [address, setAddress] = useState('');
  const [documentType, setDocumentType] = useState('passport');
  const [documentUrl, setDocumentUrl] = useState('');
  const [documentUrlBack, setDocumentUrlBack] = useState('');

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '');
      setKycStatus(profile.kyc_status || 'none');
    }
  }, [profile]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: fullName,
          phone: phone,
        })
        .eq('id', profile?.id);

      if (error) throw error;
      setSuccess('Profile updated successfully');
    } catch (err: any) {
      setError(err.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitKYC = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      // 1. Submit KYC data
      const { error: kycError } = await supabase
        .from('kyc_submissions')
        .insert({
          user_id: profile?.id,
          document_type: documentType,
          data: {
            id_number: idNumber,
            address: address,
          },
          documents: {
            id_document_front: documentUrl,
            id_document_back: documentType !== 'passport' ? documentUrlBack : null
          },
          status: 'pending'
        });

      if (kycError) throw kycError;

      // 2. Update profile status
      const { error: profileError } = await supabase
        .from('profiles')
        .update({ kyc_status: 'pending' })
        .eq('id', profile?.id);

      if (profileError) throw profileError;

      setKycStatus('pending');
      setSuccess('KYC application submitted successfully. Pending review.');
    } catch (err: any) {
      setError(err.message || 'Failed to submit KYC');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Profile & KYC</h2>
        <p className="mt-1 text-sm text-gray-500">Manage your personal information and verification status.</p>
      </div>

      {error && (
        <div className="bg-red-50 text-red-500 p-4 rounded-md text-sm flex items-center">
          <AlertCircle className="h-5 w-5 mr-2" />
          {error}
        </div>
      )}
      {success && (
        <div className="bg-green-50 text-green-600 p-4 rounded-md text-sm flex items-center">
          <ShieldCheck className="h-5 w-5 mr-2" />
          {success}
        </div>
      )}

      {/* KYC Status Banner */}
      <div className={`rounded-md p-4 ${
        kycStatus === 'approved' ? 'bg-green-50' :
        kycStatus === 'pending' ? 'bg-yellow-50' :
        kycStatus === 'rejected' ? 'bg-red-50' :
        'bg-blue-50'
      }`}>
        <div className="flex">
          <div className="flex-shrink-0">
            {kycStatus === 'approved' ? <ShieldCheck className="h-5 w-5 text-green-400" /> :
             kycStatus === 'pending' ? <Clock className="h-5 w-5 text-yellow-400" /> :
             kycStatus === 'rejected' ? <AlertCircle className="h-5 w-5 text-red-400" /> :
             <User className="h-5 w-5 text-blue-400" />}
          </div>
          <div className="ml-3">
            <h3 className={`text-sm font-medium ${
              kycStatus === 'approved' ? 'text-green-800' :
              kycStatus === 'pending' ? 'text-yellow-800' :
              kycStatus === 'rejected' ? 'text-red-800' :
              'text-blue-800'
            }`}>
              KYC Status: <span className="uppercase">{kycStatus}</span>
            </h3>
            <div className={`mt-2 text-sm ${
              kycStatus === 'approved' ? 'text-green-700' :
              kycStatus === 'pending' ? 'text-yellow-700' :
              kycStatus === 'rejected' ? 'text-red-700' :
              'text-blue-700'
            }`}>
              {kycStatus === 'approved' ? 'Your account is fully verified. You have full access to all features.' :
               kycStatus === 'pending' ? 'Your verification is being reviewed by our team. This usually takes 1-2 business days.' :
               kycStatus === 'rejected' ? 'Your verification was rejected. Please review the requirements and submit again.' :
               'Please complete your KYC verification to unlock all wallet features including deposits and withdrawals.'}
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white shadow rounded-lg overflow-hidden">
        <div className="px-4 py-5 sm:p-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">Personal Information</h3>
          <form onSubmit={handleUpdateProfile} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-1">
              <div>
                <label className="block text-sm font-medium text-gray-700">Full Name</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Email Address</label>
              <input
                type="email"
                disabled
                value={profile?.email || ''}
                className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 bg-gray-50 text-gray-500 sm:text-sm"
              />
              <p className="mt-1 text-xs text-gray-500">Email cannot be changed.</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Phone Number</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={loading}
                className="bg-indigo-600 border border-transparent rounded-md shadow-sm py-2 px-4 inline-flex justify-center text-sm font-medium text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
              >
                {loading ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {(kycStatus === 'none' || kycStatus === 'unverified' || kycStatus === 'rejected') && (
        <div className="bg-white shadow rounded-lg overflow-hidden">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">Submit KYC Verification</h3>
            <form onSubmit={handleSubmitKYC} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Document Type</label>
                <select
                  value={documentType}
                  onChange={(e) => setDocumentType(e.target.value)}
                  className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                >
                  <option value="passport">Passport (Front Only)</option>
                  <option value="national_id">National ID (Front & Back)</option>
                  <option value="drivers_license">Driver's License (Front & Back)</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Government ID Number</label>
                <input
                  type="text"
                  required
                  value={idNumber}
                  onChange={(e) => setIdNumber(e.target.value)}
                  className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                  placeholder="Passport, National ID, or Driver's License Number"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Full Residential Address</label>
                <textarea
                  required
                  rows={3}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                  placeholder="123 Main St, City, Country, Zip Code"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  {documentType === 'passport' ? 'Upload Passport Page' : 'Upload ID Front'}
                </label>
                <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-md">
                  <div className="space-y-1 text-center">
                    <Upload className="mx-auto h-12 w-12 text-gray-400" />
                    <div className="flex text-sm text-gray-600 justify-center">
                      <label htmlFor="file-upload-front" className="relative cursor-pointer bg-white rounded-md font-medium text-indigo-600 hover:text-indigo-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-indigo-500">
                        <span>Upload a file</span>
                        <input id="file-upload-front" name="file-upload-front" type="file" accept="image/*,.pdf" className="sr-only" onChange={(e) => {
                          if (e.target.files && e.target.files[0]) {
                            const file = e.target.files[0];
                            const reader = new FileReader();
                            reader.onloadend = () => {
                              setDocumentUrl(reader.result as string);
                            };
                            reader.readAsDataURL(file);
                          }
                        }} />
                      </label>
                      <p className="pl-1">or drag and drop</p>
                    </div>
                    <p className="text-xs text-gray-500">PNG, JPG, PDF up to 10MB</p>
                    {documentUrl && <p className="text-xs text-green-500 mt-2">Front document selected</p>}
                  </div>
                </div>
              </div>

              {documentType !== 'passport' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700">Upload ID Back</label>
                  <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-md">
                    <div className="space-y-1 text-center">
                      <Upload className="mx-auto h-12 w-12 text-gray-400" />
                      <div className="flex text-sm text-gray-600 justify-center">
                        <label htmlFor="file-upload-back" className="relative cursor-pointer bg-white rounded-md font-medium text-indigo-600 hover:text-indigo-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-indigo-500">
                          <span>Upload a file</span>
                          <input id="file-upload-back" name="file-upload-back" type="file" accept="image/*,.pdf" className="sr-only" onChange={(e) => {
                            if (e.target.files && e.target.files[0]) {
                              const file = e.target.files[0];
                              const reader = new FileReader();
                              reader.onloadend = () => {
                                setDocumentUrlBack(reader.result as string);
                              };
                              reader.readAsDataURL(file);
                            }
                          }} />
                        </label>
                        <p className="pl-1">or drag and drop</p>
                      </div>
                      <p className="text-xs text-gray-500">PNG, JPG, PDF up to 10MB</p>
                      {documentUrlBack && <p className="text-xs text-green-500 mt-2">Back document selected</p>}
                    </div>
                  </div>
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={loading}
                  className="bg-indigo-600 border border-transparent rounded-md shadow-sm py-2 px-4 inline-flex justify-center text-sm font-medium text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
                >
                  {loading ? 'Submitting...' : 'Submit Verification'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
