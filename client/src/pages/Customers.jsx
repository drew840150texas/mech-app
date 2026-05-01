import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Plus, ChevronRight, Car, Phone, X } from 'lucide-react';
import api from '../api';

function CustomerForm({ initial, onSave, onClose }) {
  const [form, setForm] = useState(
    initial || { name: '', phone: '', email: '', car_make: '', car_model: '', car_year: '', notes: '' }
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleSave() {
    if (!form.name.trim()) { setError('Name is required'); return; }
    setSaving(true);
    setError('');
    try {
      if (initial?.id) {
        await api.put(`/customers/${initial.id}`, form);
      } else {
        await api.post('/customers', form);
      }
      onSave();
    } catch (err) {
      setError(err.response?.data?.error || 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  const Field = ({ label, field, type = 'text', placeholder }) => (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      <input
        type={type}
        value={form[field]}
        onChange={(e) => setForm({ ...form, [field]: e.target.value })}
        placeholder={placeholder}
        className="w-full border border-gray-300 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-blue-500"
      />
    </div>
  );

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-end" onClick={onClose}>
      <div
        className="bg-white w-full rounded-t-2xl p-6 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold">{initial?.id ? 'Edit Customer' : 'New Customer'}</h2>
          <button onClick={onClose} className="p-1 text-gray-400"><X size={22} /></button>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2 rounded-lg mb-4">{error}</div>
        )}

        <div className="space-y-4">
          <Field label="Full Name *" field="name" placeholder="John Smith" />
          <Field label="Phone" field="phone" type="tel" placeholder="+1 555 000 0000" />
          <Field label="Email" field="email" type="email" placeholder="john@example.com" />
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-1">
              <label className="block text-sm font-medium text-gray-700 mb-1">Year</label>
              <input
                type="text"
                value={form.car_year}
                onChange={(e) => setForm({ ...form, car_year: e.target.value })}
                placeholder="2020"
                className="w-full border border-gray-300 rounded-xl px-3 py-3 text-base focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="col-span-1">
              <label className="block text-sm font-medium text-gray-700 mb-1">Make</label>
              <input
                type="text"
                value={form.car_make}
                onChange={(e) => setForm({ ...form, car_make: e.target.value })}
                placeholder="Toyota"
                className="w-full border border-gray-300 rounded-xl px-3 py-3 text-base focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="col-span-1">
              <label className="block text-sm font-medium text-gray-700 mb-1">Model</label>
              <input
                type="text"
                value={form.car_model}
                onChange={(e) => setForm({ ...form, car_model: e.target.value })}
                placeholder="Camry"
                className="w-full border border-gray-300 rounded-xl px-3 py-3 text-base focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
            <textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              rows={3}
              className="w-full border border-gray-300 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              placeholder="Allergies, preferences, etc."
            />
          </div>
          <button
            onClick={handleSave}
            disabled={saving}
            className="w-full bg-blue-600 text-white rounded-xl py-3 text-base font-semibold disabled:opacity-50 active:bg-blue-700 transition-colors"
          >
            {saving ? 'Saving...' : 'Save Customer'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Customers() {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  async function load(q = '') {
    setLoading(true);
    try {
      const res = await api.get(`/customers${q ? `?search=${encodeURIComponent(q)}` : ''}`);
      setCustomers(res.data);
    } catch {}
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  useEffect(() => {
    const t = setTimeout(() => load(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  return (
    <div className="flex flex-col h-full">
      <div className="bg-white border-b border-gray-200 px-4 pt-4 pb-3 sticky top-0 z-10">
        <div className="flex items-center justify-between mb-3">
          <h1 className="text-xl font-bold text-gray-900">Customers</h1>
          <button
            onClick={() => setShowForm(true)}
            className="bg-blue-600 text-white rounded-xl px-4 py-2 text-sm font-semibold flex items-center gap-1.5 active:bg-blue-700"
          >
            <Plus size={16} /> Add
          </button>
        </div>
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, phone, email..."
            className="w-full bg-gray-100 rounded-xl pl-9 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {loading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="bg-white rounded-xl p-4 shadow-sm animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-2/3 mb-2" />
              <div className="h-3 bg-gray-100 rounded w-1/3" />
            </div>
          ))
        ) : customers.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <p className="text-lg font-medium">No customers yet</p>
            <p className="text-sm mt-1">Tap "Add" to create your first customer</p>
          </div>
        ) : (
          customers.map((c) => (
            <button
              key={c.id}
              onClick={() => navigate(`/customers/${c.id}`)}
              className="w-full bg-white rounded-xl p-4 shadow-sm text-left flex items-center gap-3 active:bg-gray-50 transition-colors"
            >
              <div className="w-11 h-11 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                <span className="text-blue-700 font-bold text-lg">{c.name[0].toUpperCase()}</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-gray-900 truncate">{c.name}</p>
                <div className="flex items-center gap-3 mt-0.5">
                  {c.phone && (
                    <span className="text-xs text-gray-500 flex items-center gap-1">
                      <Phone size={11} /> {c.phone}
                    </span>
                  )}
                  {c.car_make && (
                    <span className="text-xs text-gray-500 flex items-center gap-1">
                      <Car size={11} /> {[c.car_year, c.car_make, c.car_model].filter(Boolean).join(' ')}
                    </span>
                  )}
                </div>
                {c.opted_out ? (
                  <span className="text-xs text-red-500 font-medium">SMS opted out</span>
                ) : null}
              </div>
              <ChevronRight size={18} className="text-gray-400 shrink-0" />
            </button>
          ))
        )}
      </div>

      {showForm && (
        <CustomerForm onSave={() => { setShowForm(false); load(search); }} onClose={() => setShowForm(false)} />
      )}
    </div>
  );
}
