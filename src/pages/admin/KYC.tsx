import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { ShieldAlert, Search, CheckCircle, XCircle, Eye, X } from 'lucide-react';

interface KYCSubmission {
  id: string;
  user_id: string;
  status: string;
  data: any;
  documents: any;
  created_at: string;
  profiles: {
    full_name: string;
    email: string;
  };
}

export default function AdminKYC() {
  const [submissions, setSubmissions] = useState<KYCSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSubmission, setSelectedSubmission] = useState<KYCSubmission | null>(null);

  useEffect(() => {
    fetchSubmissions();
  }, []);

  const fetchSubmissions = async () => {
    try {
      const { data, error } = await supabase
        .from('kyc_submissions')
        .select(`
          *,
          profiles:user_id (full_name, email)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      if (data) setSubmissions(data as any);
    } catch (error) {
      console.error('Error fetching KYC submissions:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (id: string, userId: string) => {
    try {
      // Update submission status
      await supabase
        .from('kyc_submissions')
        .update({ status: 'approved' })
        .eq('id', id);

      // Update profile status
      await supabase
        .from('profiles')
        .update({ kyc_status: 'approved' })
        .eq('id', userId);

      fetchSubmissions();
    } catch (error) {
      console.error('Error approving KYC:', error);
    }
  };

  const handleReject = async (id: string, userId: string) => {
    try {
      // Update submission status
      await supabase
        .from('kyc_submissions')
        .update({ status: 'rejected', rejection_reason: 'Documents unclear or invalid' })
        .eq('id', id);

      // Update profile status
      await supabase
        .from('profiles')
        .update({ kyc_status: 'rejected' })
        .eq('id', userId);

      fetchSubmissions();
    } catch (error) {
      console.error('Error rejecting KYC:', error);
    }
  };

  const filteredSubmissions = submissions.filter(sub => 
    sub.profiles?.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    sub.status.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="sm:flex sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">KYC Management</h2>
          <p className="mt-1 text-sm text-gray-500">Review and approve user verification documents.</p>
        </div>
      </div>

      <div className="bg-white shadow rounded-lg overflow-hidden">
        <div className="p-4 border-b border-gray-200 sm:flex sm:items-center sm:justify-between">
          <div className="relative rounded-md shadow-sm max-w-sm w-full">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
              <Search className="h-5 w-5 text-gray-400" aria-hidden="true" />
            </div>
            <input
              type="text"
              className="block w-full rounded-md border-gray-300 pl-10 focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm py-2 border"
              placeholder="Search submissions..."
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
                  Submitted Date
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th scope="col" className="relative px-6 py-3">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-6 py-4 text-center text-sm text-gray-500">
                    Loading submissions...
                  </td>
                </tr>
              ) : filteredSubmissions.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-4 text-center text-sm text-gray-500">
                    No KYC submissions found.
                  </td>
                </tr>
              ) : (
                filteredSubmissions.map((sub) => (
                  <tr key={sub.id}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">
                        {sub.profiles?.full_name}
                      </div>
                      <div className="text-sm text-gray-500">{sub.profiles?.email}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(sub.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        sub.status === 'approved' ? 'bg-green-100 text-green-800' :
                        sub.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                        <span className="capitalize">{sub.status}</span>
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex items-center justify-end space-x-3">
                        <button 
                          onClick={() => setSelectedSubmission(sub)}
                          className="text-indigo-600 hover:text-indigo-900 flex items-center" 
                          title="View Details"
                        >
                          <Eye className="h-4 w-4 mr-1" /> View
                        </button>
                        {sub.status === 'pending' && (
                          <>
                            <button 
                              onClick={() => handleApprove(sub.id, sub.user_id)}
                              className="text-green-600 hover:text-green-900 flex items-center" 
                              title="Approve"
                            >
                              <CheckCircle className="h-4 w-4 mr-1" /> Approve
                            </button>
                            <button 
                              onClick={() => handleReject(sub.id, sub.user_id)}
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

      {/* View Modal */}
      {selectedSubmission && (
        <div className="fixed z-50 inset-0 overflow-y-auto">
          <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 transition-opacity" aria-hidden="true">
              <div className="absolute inset-0 bg-gray-500 opacity-75" onClick={() => setSelectedSubmission(null)}></div>
            </div>
            <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
            <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-2xl sm:w-full">
              <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                <div className="sm:flex sm:items-start">
                  <div className="mt-3 text-center sm:mt-0 sm:ml-4 sm:text-left w-full">
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="text-lg leading-6 font-medium text-gray-900">
                        KYC Details: {selectedSubmission.profiles?.full_name}
                      </h3>
                      <button onClick={() => setSelectedSubmission(null)} className="text-gray-400 hover:text-gray-500">
                        <X className="h-6 w-6" />
                      </button>
                    </div>
                    <div className="mt-2 space-y-4">
                      <div>
                        <h4 className="text-sm font-medium text-gray-500">Email</h4>
                        <p className="mt-1 text-sm text-gray-900">{selectedSubmission.profiles?.email}</p>
                      </div>
                      <div>
                        <h4 className="text-sm font-medium text-gray-500">ID Number</h4>
                        <p className="mt-1 text-sm text-gray-900">{selectedSubmission.data?.id_number || 'N/A'}</p>
                      </div>
                      <div>
                        <h4 className="text-sm font-medium text-gray-500">Document Type</h4>
                        <p className="mt-1 text-sm text-gray-900 capitalize">
                          {selectedSubmission.data?.document_type ? selectedSubmission.data.document_type.replace('_', ' ') : 'Unknown'}
                        </p>
                      </div>
                      <div>
                        <h4 className="text-sm font-medium text-gray-500">Address</h4>
                        <p className="mt-1 text-sm text-gray-900">{selectedSubmission.data?.address || 'N/A'}</p>
                      </div>
                      <div>
                        <h4 className="text-sm font-medium text-gray-500">Document(s)</h4>
                        <div className="mt-2 space-y-4">
                          {/* Legacy support for single document */}
                          {selectedSubmission.documents?.id_document && (
                            <div className="border rounded-md p-2 bg-gray-50 flex flex-col items-center">
                              <span className="text-xs text-gray-500 mb-2">ID Document</span>
                              {selectedSubmission.documents.id_document.startsWith('data:image') ? (
                                <img src={selectedSubmission.documents.id_document} alt="ID Document" className="max-h-96 object-contain" />
                              ) : (
                                <a href={selectedSubmission.documents.id_document} target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:text-indigo-900 underline">
                                  View Document
                                </a>
                              )}
                            </div>
                          )}

                          {/* New support for front/back documents */}
                          {selectedSubmission.documents?.id_document_front && (
                            <div className="border rounded-md p-2 bg-gray-50 flex flex-col items-center">
                              <span className="text-xs text-gray-500 mb-2">Front</span>
                              {selectedSubmission.documents.id_document_front.startsWith('data:image') ? (
                                <img src={selectedSubmission.documents.id_document_front} alt="ID Document Front" className="max-h-96 object-contain" />
                              ) : (
                                <a href={selectedSubmission.documents.id_document_front} target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:text-indigo-900 underline">
                                  View Front Document
                                </a>
                              )}
                            </div>
                          )}

                          {selectedSubmission.documents?.id_document_back && (
                            <div className="border rounded-md p-2 bg-gray-50 flex flex-col items-center">
                              <span className="text-xs text-gray-500 mb-2">Back</span>
                              {selectedSubmission.documents.id_document_back.startsWith('data:image') ? (
                                <img src={selectedSubmission.documents.id_document_back} alt="ID Document Back" className="max-h-96 object-contain" />
                              ) : (
                                <a href={selectedSubmission.documents.id_document_back} target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:text-indigo-900 underline">
                                  View Back Document
                                </a>
                              )}
                            </div>
                          )}

                          {!selectedSubmission.documents?.id_document && !selectedSubmission.documents?.id_document_front && (
                            <p className="text-sm text-gray-500">No documents uploaded</p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
                {selectedSubmission.status === 'pending' && (
                  <>
                    <button
                      type="button"
                      className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-green-600 text-base font-medium text-white hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 sm:ml-3 sm:w-auto sm:text-sm"
                      onClick={() => {
                        handleApprove(selectedSubmission.id, selectedSubmission.user_id);
                        setSelectedSubmission(null);
                      }}
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      className="mt-3 w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-red-600 text-base font-medium text-white hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm"
                      onClick={() => {
                        handleReject(selectedSubmission.id, selectedSubmission.user_id);
                        setSelectedSubmission(null);
                      }}
                    >
                      Reject
                    </button>
                  </>
                )}
                <button
                  type="button"
                  className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm"
                  onClick={() => setSelectedSubmission(null)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
