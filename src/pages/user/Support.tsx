import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { LifeBuoy, Plus, MessageSquare, Clock, AlertCircle } from 'lucide-react';

interface Ticket {
  id: string;
  subject: string;
  status: string;
  priority: string;
  created_at: string;
}

interface TicketMessage {
  id: string;
  message: string;
  created_at: string;
  sender_id: string;
  profiles: {
    full_name: string;
    role: string;
  };
}

export default function Support() {
  const { profile } = useAuthStore();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [messages, setMessages] = useState<TicketMessage[]>([]);
  
  // New ticket form
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [priority, setPriority] = useState('normal');
  const [file, setFile] = useState<File | null>(null);
  const [submitError, setSubmitError] = useState('');

  // Reply form
  const [replyMessage, setReplyMessage] = useState('');
  const [replyFile, setReplyFile] = useState<File | null>(null);

  useEffect(() => {
    if (profile) {
      fetchTickets();
    }
  }, [profile]);

  useEffect(() => {
    if (selectedTicket) {
      fetchMessages(selectedTicket.id);
    }
  }, [selectedTicket]);

  const fetchTickets = async () => {
    try {
      const { data, error } = await supabase
        .from('tickets')
        .select('*')
        .eq('user_id', profile?.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      if (data) setTickets(data as any);
    } catch (error) {
      console.error('Error fetching tickets:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async (ticketId: string) => {
    try {
      const { data, error } = await supabase
        .from('ticket_messages')
        .select(`
          *,
          profiles:sender_id (full_name, role)
        `)
        .eq('ticket_id', ticketId)
        .order('created_at', { ascending: true });

      if (error) throw error;
      if (data) setMessages(data as any);
    } catch (error) {
      console.error('Error fetching messages:', error);
    }
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    try {
      // 1. Create ticket
      if (!profile) throw new Error('User profile not found');
      const { data: ticketData, error: ticketError } = await supabase
        .from('tickets')
        .insert({
          user_id: profile.id,
          subject,
          priority,
          status: 'open'
        })
        .select()
        .single();

      if (ticketError) throw ticketError;

      // 2. Create initial message
      if (ticketData) {
        let attachmentUrl = null;
        if (file) {
          const fileExt = file.name.split('.').pop();
          const fileName = `${ticketData.id}/${Math.random()}.${fileExt}`;
          const { data: uploadData, error: uploadError } = await supabase.storage
            .from('ticket-attachments')
            .upload(fileName, file);
          
          if (uploadError) throw uploadError;
          attachmentUrl = uploadData.path;
        }

        const { error: msgError } = await supabase
          .from('ticket_messages')
          .insert({
            ticket_id: ticketData.id,
            sender_id: profile?.id,
            message,
            attachments: attachmentUrl ? [attachmentUrl] : null
          });

        if (msgError) throw msgError;
      }

      setIsCreating(false);
      setSubject('');
      setMessage('');
      setPriority('normal');
      setFile(null);
      fetchTickets();
    } catch (error: any) {
      console.error('Error creating ticket:', error);
      setSubmitError(error.message || 'Failed to create ticket');
    }
  };

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !replyMessage.trim()) return;

    try {
      let attachmentUrl = null;
      if (replyFile) {
        const fileExt = replyFile.name.split('.').pop();
        const fileName = `${selectedTicket.id}/${Math.random()}.${fileExt}`;
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('ticket-attachments')
          .upload(fileName, replyFile);
        
        if (uploadError) throw uploadError;
        attachmentUrl = uploadData.path;
      }

      const { error } = await supabase
        .from('ticket_messages')
        .insert({
          ticket_id: selectedTicket.id,
          sender_id: profile?.id,
          message: replyMessage,
          attachments: attachmentUrl ? [attachmentUrl] : null
        });

      if (error) throw error;

      setReplyMessage('');
      setReplyFile(null);
      fetchMessages(selectedTicket.id);
    } catch (error) {
      console.error('Error sending reply:', error);
    }
  };

  if (selectedTicket) {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <button 
              onClick={() => setSelectedTicket(null)}
              className="text-sm text-indigo-600 hover:text-indigo-900 mb-2 inline-block"
            >
              &larr; Back to Tickets
            </button>
            <h2 className="text-2xl font-bold text-gray-900">{selectedTicket.subject}</h2>
            <div className="mt-1 flex items-center space-x-4 text-sm text-gray-500">
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                selectedTicket.status === 'open' ? 'bg-green-100 text-green-800' :
                selectedTicket.status === 'in_progress' ? 'bg-yellow-100 text-yellow-800' :
                'bg-gray-100 text-gray-800'
              }`}>
                {selectedTicket.status ? selectedTicket.status.replace('_', ' ').toUpperCase() : 'UNKNOWN'}
              </span>
              <span className="flex items-center">
                <Clock className="mr-1 h-4 w-4" />
                {new Date(selectedTicket.created_at).toLocaleString()}
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white shadow rounded-lg overflow-hidden flex flex-col" style={{ height: '600px' }}>
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.map((msg) => {
              const isMe = msg.sender_id === profile?.id;
              return (
                <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[75%] rounded-lg px-4 py-2 ${
                    isMe ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-900'
                  }`}>
                    <div className="text-xs opacity-75 mb-1">
                      {isMe ? 'You' : msg.profiles?.full_name || 'Support Agent'}
                    </div>
                    <div className="whitespace-pre-wrap">{msg.message}</div>
                    <div className="text-xs opacity-50 mt-1 text-right">
                      {new Date(msg.created_at).toLocaleTimeString()}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          
          {selectedTicket.status !== 'closed' && (
            <div className="p-4 border-t border-gray-200 bg-gray-50">
              <form onSubmit={handleReply} className="flex flex-col space-y-3">
                <div className="flex space-x-3">
                  <textarea
                    value={replyMessage}
                    onChange={(e) => setReplyMessage(e.target.value)}
                    placeholder="Type your reply..."
                    className="flex-1 min-h-[80px] block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm resize-none"
                    required
                  />
                  <button
                    type="submit"
                    disabled={!replyMessage.trim()}
                    className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
                  >
                    Send
                  </button>
                </div>
                <div className="flex items-center space-x-3">
                  <input
                    type="file"
                    onChange={(e) => setReplyFile(e.target.files?.[0] || null)}
                    className="text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
                  />
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="sm:flex sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Support Tickets</h2>
          <p className="mt-1 text-sm text-gray-500">Need help? Open a ticket and our support team will assist you.</p>
        </div>
        <div className="mt-4 sm:mt-0">
          <button
            onClick={() => setIsCreating(true)}
            className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
          >
            <Plus className="-ml-1 mr-2 h-5 w-5" />
            New Ticket
          </button>
        </div>
      </div>

      {isCreating && (
        <div className="bg-white shadow rounded-lg p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-medium text-gray-900">Create New Ticket</h3>
            <button onClick={() => setIsCreating(false)} className="text-gray-400 hover:text-gray-500">
              Cancel
            </button>
          </div>
          
          {submitError && (
            <div className="mb-4 bg-red-50 text-red-500 p-3 rounded-md text-sm flex items-center">
              <AlertCircle className="h-4 w-4 mr-2" />
              {submitError}
            </div>
          )}

          <form onSubmit={handleCreateTicket} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Subject</label>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                placeholder="Brief description of the issue"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
              >
                <option value="low">Low</option>
                <option value="normal">Normal</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Message</label>
              <textarea
                required
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                placeholder="Provide detailed information about your issue..."
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Attachment (Optional)</label>
              <input
                type="file"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="mt-1 block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
              >
                Submit Ticket
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white shadow rounded-lg overflow-hidden">
        {loading ? (
          <div className="p-6 text-center text-gray-500">Loading tickets...</div>
        ) : tickets.length === 0 ? (
          <div className="p-12 text-center">
            <LifeBuoy className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No tickets</h3>
            <p className="mt-1 text-sm text-gray-500">You haven't opened any support tickets yet.</p>
          </div>
        ) : (
          <ul className="divide-y divide-gray-200">
            {tickets.map((ticket) => (
              <li key={ticket.id}>
                <button
                  onClick={() => setSelectedTicket(ticket)}
                  className="w-full block hover:bg-gray-50 focus:outline-none transition duration-150 ease-in-out"
                >
                  <div className="px-4 py-4 sm:px-6 flex items-center justify-between">
                    <div className="flex flex-col text-left">
                      <p className="text-sm font-medium text-indigo-600 truncate">{ticket.subject}</p>
                      <p className="mt-1 flex items-center text-sm text-gray-500">
                        <Clock className="flex-shrink-0 mr-1.5 h-4 w-4 text-gray-400" />
                        {new Date(ticket.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex items-center space-x-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        ticket.priority === 'urgent' ? 'bg-red-100 text-red-800' :
                        ticket.priority === 'high' ? 'bg-orange-100 text-orange-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {ticket.priority.toUpperCase()}
                      </span>
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        ticket.status === 'open' ? 'bg-green-100 text-green-800' :
                        ticket.status === 'in_progress' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {ticket.status ? ticket.status.replace('_', ' ').toUpperCase() : 'UNKNOWN'}
                      </span>
                      <MessageSquare className="h-5 w-5 text-gray-400" />
                    </div>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
