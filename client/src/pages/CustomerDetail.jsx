import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Edit2, Trash2, Car, Phone, Mail, Calendar, MessageSquare, Ban } from 'lucide-react';
import { format } from 'date-fns';
import api from '../api';

export default function CustomerDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [customer, setCustomer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const res = await api.get(`/customers/${id}`);
      setCustomer(res.data);
      setForm({
        name: res.data.name, phone: res.data.phone, email: res.data.email,
        car_make: res.data.car_make, car_model: res.data.car_model,
        car_year: res.data.car_year, notes: res.data.notes,
        opted_out: res.data.opted_out,
      });
    } catch {
      navigate('/customers');
    }
    setLoading(false);
  }

  useEffect(() => { load(); }, [id]);

  async function save() {
    setSaving(true);
    try {
      await api.put(`/customers/${id}`, form);
      await load();
      setEditing(false);
    } catch {}
    setSaving(false);
  }

  async function deleteCustomer() {
    if (!confirm('Delete this customer? This cannot be undone.')) return;
    await api.delete(`/customers/${id}`);
    navigate('/customers');
  }

  async function toggleOptOut() {
    await api.put(`/customers/${id}`, { opted_out: !customer.opted_out });
    await load();
  }

  if (loading) return <div className="p-6 text-center text-gray-400">Loading...</div>;
  if (!customer) return null;

  return (
    <div className="max-w-lg mx-auto">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-4 pt-4 pb-3 flex items-center gap-3 sticky top-0 z-10">
        <button onClick={() => navigate('/customers')} className="p-2 -ml-2 text-gray-500">
          <ArrowLeft size={22} />
        </button>
        <h1 className="text-xl font-bold text-gray-900 flex-1 truncate">{customer.name}</h1>
        <button onClick={() => setEditing(true)} className="p-2 text-blue-600">
          <Edit2 size={20} />
        </button>
        <button onClick={deleteCustomer} className="p-2 text-red-500">
          <Trash2 size={20} />
        </button>
      </div>

      <div className="p-4 space-y-4">
        {/* Profile card */}
        <div className="bg-white rounded-2xl p-4 shadow-sm space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 rounded-full bg-blue-100 flex items-center justify-center">
              <span className="text-blue-700 font-bold text-2xl">{customer.name[0].toUpperCase()}</span>
            </div>
            <div>
              <p className="font-bold text-lg text-gray-900">{customer.name}</p>
              {customer.opted_out ? (
                <span className="text-xs text-red-500 font-medium bg-red-50 px-2 py-0.5 rounded-full">SMS Opted Out</span>
              ) : (
                <span className="text-xs text-green-600 font-medium bg-green-50 px-2 py-0.5 rounded-full">SMS Active</span>
              )}
            </div>
          </div>

          {customer.phone && (
            <InfoRow icon={Phone} label="Phone" value={customer.phone} />
          )}
          {customer.email && (
            <InfoRow icon={Mail} label="Email" value={customer.email} />
          )}
          {(customer.car_make || customer.car_model) && (
            <InfoRow
              icon={Car}
              label="Vehicle"
              value={[customer.car_year, customer.car_make, customer.car_model].filter(Boolean).join(' ')}
            />
          )}
          {customer.notes && (
            <div className="pt-2 border-t border-gray-100">
              <p className="text-xs text-gray-500 mb-1">Notes</p>
              <p className="text-sm text-gray-700">{customer.notes}</p>
            </div>
          )}
        </div>

        {/* Opt-out toggle */}
        <button
          onClick={toggleOptOut}
          className={`w-full flex items-center gap-3 rounded-xl p-4 shadow-sm ${
            customer.opted_out ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'
          }`}
        >
          <Ban size={20} className={customer.opted_out ? 'text-green-600' : 'text-red-500'} />
          <span className={`font-medium ${customer.opted_out ? 'text-green-700' : 'text-red-600'}`}>
            {customer.opted_out ? 'Re-enable SMS for this customer' : 'Opt out this customer from SMS'}
          </span>
        </button>

        {/* Booking history */}
        <div>
          <h2 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
            <Calendar size={16} /> Booking History
          </h2>
          {customer.bookings?.length === 0 ? (
            <div className="bg-white rounded-xl p-4 text-center text-gray-400 shadow-sm">
              No bookings yet
            </div>
          ) : (
            <div className="space-y-2">
              {customer.bookings?.map((b) => (
                <div key={b.id} className="bg-white rounded-xl p-3 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-sm text-gray-900">
                        {format(new Date(b.date), 'MMM d, yyyy')} at {b.time_slot}
                      </p>
                      <p className="text-xs text-gray-500">{b.service_type || 'Service'}</p>
                    </div>
                    <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                      b.status === 'confirmed' ? 'bg-green-100 text-green-700' :
                      b.status === 'declined' ? 'bg-red-100 text-red-700' :
                      'bg-gray-100 text-gray-600'
                    }`}>{b.status}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Edit modal */}
      {editing && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end" onClick={() => setEditing(false)}>
          <div
            className="bg-white w-full rounded-t-2xl p-6 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-bold mb-5">Edit Customer</h2>
            <div className="space-y-4">
              {[
                { label: 'Full Name', field: 'name', type: 'text' },
                { label: 'Phone', field: 'phone', type: 'tel' },
                { label: 'Email', field: 'email', type: 'email' },
                { label: 'Car Year', field: 'car_year', type: 'text' },
                { label: 'Car Make', field: 'car_make', type: 'text' },
                { label: 'Car Model', field: 'car_model', type: 'text' },
              ].map(({ label, field, type }) => (
                <div key={field}>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
                  <input
                    type={type}
                    value={form[field] || ''}
                    onChange={(e) => setForm({ ...form, [field]: e.target.value })}
                    className="w-full border border-gray-300 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              ))}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                <textarea
                  value={form.notes || ''}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  rows={3}
                  className="w-full border border-gray-300 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                />
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => setEditing(false)}
                  className="flex-1 bg-gray-100 text-gray-700 rounded-xl py-3 font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={save}
                  disabled={saving}
                  className="flex-1 bg-blue-600 text-white rounded-xl py-3 font-semibold disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function InfoRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-3">
      <Icon size={16} className="text-gray-400 shrink-0" />
      <div>
        <p className="text-xs text-gray-400">{label}</p>
        <p className="text-sm font-medium text-gray-900">{value}</p>
      </div>
    </div>
  );
}
