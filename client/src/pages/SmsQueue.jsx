import { useEffect, useState } from 'react';
import { MessageSquare, Send, Trash2, Plus, X, RefreshCw } from 'lucide-react';
import { format } from 'date-fns';
import api from '../api';

const STATUS_COLORS = {
  pending: 'bg-yellow-100 text-yellow-700',
  queued: 'bg-blue-100 text-blue-700',
  sent: 'bg-green-100 text-green-700',
  failed: 'bg-red-100 text-red-700',
  cancelled: 'bg-gray-100 text-gray-500',
};

const STATUS_TABS = ['all', 'pending', 'queued', 'sent', 'failed', 'cancelled'];

export default function SmsQueue() {
  const [messages, setMessages] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [activeTab, setActiveTab] = useState('all');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(null);
  const [showCompose, setShowCompose] = useState(false);
  const [compose, setCompose] = useState({ customer_id: '', phone: '', message: '' });
  const [composing, setComposing] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const [msgRes, custRes] = await Promise.all([
        api.get(`/sms${activeTab !== 'all' ? `?status=${activeTab}` : ''}`),
        api.get('/customers'),
      ]);
      setMessages(msgRes.data);
      setCustomers(custRes.data);
    } catch {}
    setLoading(false);
  }

  useEffect(() => { load(); }, [activeTab]);

  async function sendNow(id) {
    setSending(id);
    try {
      await api.post(`/sms/${id}/send`);
      await load();
    } catch {}
    setSending(null);
  }

  async function deleteSms(id) {
    if (!confirm('Delete this message?')) return;
    await api.delete(`/sms/${id}`);
    await load();
  }

  async function submitCompose() {
    const phone = compose.customer_id
      ? customers.find(c => c.id === parseInt(compose.customer_id))?.phone
      : compose.phone;
    if (!phone || !compose.message.trim()) return;
    setComposing(true);
    try {
      await api.post('/sms', {
        customer_id: compose.customer_id || null,
        phone,
        message: compose.message,
      });
      setShowCompose(false);
      setCompose({ customer_id: '', phone: '', message: '' });
      await load();
    } catch {}
    setComposing(false);
  }

  function onCustomerChange(cid) {
    const customer = customers.find(c => c.id === parseInt(cid));
    setCompose({ ...compose, customer_id: cid, phone: customer?.phone || '' });
  }

  return (
    <div className="flex flex-col h-full">
      <div className="bg-white border-b border-gray-200 px-4 pt-4 pb-2 sticky top-0 z-10">
        <div className="flex items-center justify-between mb-3">
          <h1 className="text-xl font-bold text-gray-900">SMS Queue</h1>
          <div className="flex gap-2">
            <button onClick={load} className="p-2 text-gray-500 active:bg-gray-100 rounded-xl">
              <RefreshCw size={18} />
            </button>
            <button
              onClick={() => setShowCompose(true)}
              className="bg-blue-600 text-white rounded-xl px-4 py-2 text-sm font-semibold flex items-center gap-1.5"
            >
              <Plus size={16} /> Compose
            </button>
          </div>
        </div>

        {/* Status tabs */}
        <div className="flex gap-1 overflow-x-auto pb-1 -mx-1 px-1">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`shrink-0 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                activeTab === tab ? 'bg-blue-600 text-white' : 'text-gray-500 bg-gray-100'
              }`}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="bg-white rounded-xl p-4 shadow-sm animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-2/3 mb-2" />
              <div className="h-3 bg-gray-100 rounded w-full mb-1" />
              <div className="h-3 bg-gray-100 rounded w-3/4" />
            </div>
          ))
        ) : messages.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <MessageSquare size={40} className="mx-auto mb-2 opacity-30" />
            <p className="font-medium">No messages</p>
          </div>
        ) : (
          messages.map((msg) => (
            <div key={msg.id} className="bg-white rounded-xl p-4 shadow-sm">
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="min-w-0">
                  <p className="font-semibold text-sm text-gray-900 truncate">
                    {msg.customer_name || msg.phone}
                  </p>
                  <p className="text-xs text-gray-400">{msg.phone}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className={`text-xs px-2 py-1 rounded-full font-medium ${STATUS_COLORS[msg.status] || 'bg-gray-100 text-gray-600'}`}>
                    {msg.status}
                  </span>
                  <span className="text-xs text-gray-400 bg-gray-50 px-2 py-1 rounded-full">{msg.type}</span>
                </div>
              </div>

              <p className="text-sm text-gray-700 mb-2 leading-relaxed">{msg.message}</p>

              {msg.scheduled_for && (
                <p className="text-xs text-gray-400 mb-2">
                  Scheduled: {format(new Date(msg.scheduled_for), 'MMM d, yyyy h:mm a')}
                </p>
              )}
              {msg.sent_at && (
                <p className="text-xs text-gray-400 mb-2">
                  Sent: {format(new Date(msg.sent_at), 'MMM d, yyyy h:mm a')}
                </p>
              )}
              {msg.error && (
                <p className="text-xs text-red-500 mb-2">Error: {msg.error}</p>
              )}
              {msg.opted_out ? (
                <p className="text-xs text-red-400 italic">Customer has opted out</p>
              ) : null}

              {(msg.status === 'pending' || msg.status === 'queued' || msg.status === 'failed') && !msg.opted_out && (
                <div className="flex gap-2 mt-3 pt-3 border-t border-gray-100">
                  <button
                    onClick={() => sendNow(msg.id)}
                    disabled={sending === msg.id}
                    className="flex items-center gap-1.5 bg-blue-600 text-white rounded-lg px-3 py-2 text-sm font-medium disabled:opacity-50"
                  >
                    <Send size={14} /> {sending === msg.id ? 'Sending...' : 'Send Now'}
                  </button>
                  <button
                    onClick={() => deleteSms(msg.id)}
                    className="flex items-center gap-1.5 bg-gray-100 text-gray-600 rounded-lg px-3 py-2 text-sm font-medium"
                  >
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Compose modal */}
      {showCompose && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end" onClick={() => setShowCompose(false)}>
          <div
            className="bg-white w-full rounded-t-2xl p-6 max-h-[80vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold">Compose SMS</h2>
              <button onClick={() => setShowCompose(false)} className="p-1 text-gray-400"><X size={22} /></button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Customer (optional)</label>
                <select
                  value={compose.customer_id}
                  onChange={(e) => onCustomerChange(e.target.value)}
                  className="w-full border border-gray-300 rounded-xl px-4 py-3 text-base bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select customer...</option>
                  {customers.filter(c => c.phone && !c.opted_out).map((c) => (
                    <option key={c.id} value={c.id}>{c.name} — {c.phone}</option>
                  ))}
                </select>
              </div>

              {!compose.customer_id && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
                  <input
                    type="tel"
                    value={compose.phone}
                    onChange={(e) => setCompose({ ...compose, phone: e.target.value })}
                    placeholder="+1 555 000 0000"
                    className="w-full border border-gray-300 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Message</label>
                <textarea
                  value={compose.message}
                  onChange={(e) => setCompose({ ...compose, message: e.target.value })}
                  rows={4}
                  className="w-full border border-gray-300 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                  placeholder="Type your message..."
                />
                <p className="text-xs text-gray-400 mt-1 text-right">{compose.message.length}/160</p>
              </div>

              <button
                onClick={submitCompose}
                disabled={composing || (!compose.customer_id && !compose.phone) || !compose.message.trim()}
                className="w-full bg-blue-600 text-white rounded-xl py-3 text-base font-semibold disabled:opacity-50"
              >
                {composing ? 'Queuing...' : 'Queue Message'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
