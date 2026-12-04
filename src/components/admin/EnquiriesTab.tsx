import React, { useState, useEffect } from 'react';
import { Mail, Phone, Trash2, CheckCircle2, Clock, X, MessageSquare, ExternalLink } from 'lucide-react';
import { Enquiry } from '../../types';
import { adminFetch } from '../../utils/adminAuth';

export const EnquiriesTab: React.FC = () => {
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedEnquiry, setSelectedEnquiry] = useState<Enquiry | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  useEffect(() => {
    fetchEnquiries();
  }, []);

  const fetchEnquiries = async () => {
    try {
      const res = await adminFetch('/api/admin/enquiries');
      const data = await res.json();
      if (data.success) {
        setEnquiries(data.enquiries);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusToggle = async (enquiry: Enquiry) => {
    const newStatus = enquiry.status === 'pending' ? 'completed' : 'pending';
    try {
      await adminFetch(`/api/admin/enquiries/${enquiry.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      fetchEnquiries();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await adminFetch(`/api/admin/enquiries/${id}`, { method: 'DELETE' });
      setConfirmDeleteId(null);
      fetchEnquiries();
      if (selectedEnquiry?.id === id) setSelectedEnquiry(null);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xl font-bold text-white">Contact Enquiries Management</h3>
          <p className="text-xs text-slate-400">View visitor messages, phone numbers, emails, and mark status as pending or completed.</p>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-20 text-slate-400">Loading enquiries...</div>
      ) : enquiries.length === 0 ? (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-16 text-center space-y-4">
          <MessageSquare className="w-12 h-12 text-slate-600 mx-auto" />
          <h4 className="font-bold text-white text-lg">No Contact Enquiries Yet</h4>
          <p className="text-slate-400 text-sm">When visitors submit the contact form on your public website, enquiries will appear here instantly.</p>
        </div>
      ) : (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-950/80 border-b border-slate-800 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  <th className="py-4 px-6">Visitor</th>
                  <th className="py-4 px-6">Contact Info</th>
                  <th className="py-4 px-6">Message Snippet</th>
                  <th className="py-4 px-6">Status</th>
                  <th className="py-4 px-6">Date</th>
                  <th className="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-sm">
                {enquiries.map((enq) => (
                  <tr key={enq.id} className="hover:bg-slate-950/50 transition-colors">
                    <td className="py-4 px-6 font-bold text-white">
                      {enq.name}
                    </td>
                    <td className="py-4 px-6 space-y-1">
                      <div className="flex items-center space-x-1.5 text-xs text-slate-300">
                        <Mail className="w-3.5 h-3.5 text-blue-400" />
                        <span>{enq.email}</span>
                      </div>
                      {enq.phone && (
                        <div className="flex items-center space-x-1.5 text-xs text-slate-400">
                          <Phone className="w-3.5 h-3.5 text-emerald-400" />
                          <span>{enq.phone}</span>
                        </div>
                      )}
                    </td>
                    <td className="py-4 px-6 text-slate-300 text-xs max-w-xs truncate">
                      {enq.message}
                    </td>
                    <td className="py-4 px-6">
                      <button
                        onClick={() => handleStatusToggle(enq)}
                        className={`flex items-center space-x-1 px-3 py-1 rounded-full text-xs font-semibold ${
                          enq.status === 'pending'
                            ? 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                            : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                        }`}
                      >
                        {enq.status === 'pending' ? <Clock className="w-3 h-3" /> : <CheckCircle2 className="w-3 h-3" />}
                        <span className="capitalize">{enq.status}</span>
                      </button>
                    </td>
                    <td className="py-4 px-6 text-xs text-slate-400">
                      {new Date(enq.created_at).toLocaleString()}
                    </td>
                    <td className="py-4 px-6 text-right space-x-2">
                      {confirmDeleteId === enq.id ? (
                        <div className="inline-flex items-center space-x-2">
                          <button
                            type="button"
                            onClick={() => handleDelete(enq.id)}
                            className="px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-semibold transition-colors"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => setSelectedEnquiry(enq)}
                            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-400 text-xs font-semibold transition-colors"
                          >
                            Read
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(enq.id)}
                            className="p-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 transition-colors inline-flex items-center justify-center"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Read Enquiry Modal */}
      {selectedEnquiry && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-lg w-full p-8 shadow-2xl space-y-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <h3 className="text-xl font-bold text-white">Enquiry from {selectedEnquiry.name}</h3>
              <button
                onClick={() => setSelectedEnquiry(null)}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 bg-slate-950 p-4 rounded-2xl border border-slate-800">
                <div>
                  <div className="text-[11px] text-slate-400 uppercase tracking-wider">Visitor Email</div>
                  <a href={`mailto:${selectedEnquiry.email}`} className="text-sm font-semibold text-blue-400 hover:underline flex items-center gap-1 mt-0.5">
                    <span>{selectedEnquiry.email}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400 uppercase tracking-wider">Phone Number</div>
                  <div className="text-sm font-semibold text-white mt-0.5">{selectedEnquiry.phone || 'Not provided'}</div>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Full Message</div>
                <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 text-slate-200 text-sm leading-relaxed whitespace-pre-wrap">
                  {selectedEnquiry.message}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <span className="text-xs text-slate-500">Submitted on {new Date(selectedEnquiry.created_at).toLocaleString()}</span>
                <button
                  onClick={() => {
                    handleStatusToggle(selectedEnquiry);
                    setSelectedEnquiry({
                      ...selectedEnquiry,
                      status: selectedEnquiry.status === 'pending' ? 'completed' : 'pending'
                    });
                  }}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold ${
                    selectedEnquiry.status === 'pending'
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                      : 'bg-amber-600 hover:bg-amber-500 text-white'
                  }`}
                >
                  Mark as {selectedEnquiry.status === 'pending' ? 'Completed' : 'Pending'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
