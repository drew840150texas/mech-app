import { useEffect, useState, useCallback } from 'react';
import { format, addDays, startOfDay, isSameDay, isWeekend, getDay } from 'date-fns';
import { ChevronLeft, ChevronRight, Plus, X, Check, Ban } from 'lucide-react';
import api from '../api';

const TIME_SLOTS = [
  '9:00 AM', '10:00 AM', '11:00 AM', '12:00 PM',
  '1:00 PM', '2:00 PM', '3:00 PM', '4:00 PM', '5:00 PM'
];

const SERVICE_TYPES = [
  'Oil Change', 'Tire Rotation', 'Brake Service', 'Engine Tune-up',
  'Transmission Service', 'AC Service', 'Battery Replacement',
  'Wheel Alignment', 'Inspection', 'Other'
];

function getWorkingDays(count = 14) {
  const days = [];
  let d = new Date();
  while (days.length < count) {
    const day = getDay(d);
    if (day !== 0) days.push(new Date(d)); // exclude Sunday (0)
    d = addDays(d, 1);
  }
  return days;
}

export default function Calendar() {
  const [days] = useState(getWorkingDays(14));
  const [selectedDay, setSelectedDay] = useState(days[0]);
  const [bookedMap, setBookedMap] = useState({});
  const [bookings, setBookings] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [modal, setModal] = useState(null); // {slot, date} for new booking, or {booking} for existing
  const [form, setForm] = useState({ customer_id: '', service_type: '', notes: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const startDate = format(days[0], 'yyyy-MM-dd');
  const endDate = format(days[days.length - 1], 'yyyy-MM-dd');

  const loadAvailability = useCallback(async () => {
    try {
      const res = await api.get(`/bookings/availability?start=${startDate}&end=${endDate}`);
      setBookedMap(res.data.bookedMap);
    } catch {}
  }, [startDate, endDate]);

  const loadDayBookings = useCallback(async () => {
    const dateStr = format(selectedDay, 'yyyy-MM-dd');
    try {
      const res = await api.get(`/bookings?date=${dateStr}`);
      setBookings(res.data);
    } catch {}
  }, [selectedDay]);

  useEffect(() => { loadAvailability(); }, [loadAvailability]);
  useEffect(() => { loadDayBookings(); }, [loadDayBookings]);
  useEffect(() => {
    api.get('/customers').then(r => setCustomers(r.data)).catch(() => {});
  }, []);

  const selectedDateStr = format(selectedDay, 'yyyy-MM-dd');
  const bookedSlots = bookedMap[selectedDateStr] || [];

  function openNewBooking(slot) {
    if (bookedSlots.includes(slot)) return;
    setForm({ customer_id: '', service_type: '', notes: '' });
    setError('');
    setModal({ type: 'new', slot, date: selectedDateStr });
  }

  function openBookingDetail(booking) {
    setModal({ type: 'detail', booking });
  }

  async function submitBooking() {
    setSubmitting(true);
    setError('');
    try {
      await api.post('/bookings', {
        customer_id: form.customer_id || null,
        date: modal.date,
        time_slot: modal.slot,
        service_type: form.service_type,
        notes: form.notes,
      });
      await Promise.all([loadAvailability(), loadDayBookings()]);
      setModal(null);
    } catch (err) {
      setError(err.response?.data?.error || 'Booking failed');
    } finally {
      setSubmitting(false);
    }
  }

  async function updateStatus(id, status) {
    try {
      await api.patch(`/bookings/${id}`, { status });
      await Promise.all([loadAvailability(), loadDayBookings()]);
      setModal(null);
    } catch {}
  }

  async function deleteBooking(id) {
    if (!confirm('Delete this booking?')) return;
    try {
      await api.delete(`/bookings/${id}`);
      await Promise.all([loadAvailability(), loadDayBookings()]);
      setModal(null);
    } catch {}
  }

  function getSlotBooking(slot) {
    return bookings.find(b => b.time_slot === slot);
  }

  return (
    <div className="flex flex-col h-full">
      {/* Date selector */}
      <div className="bg-white border-b border-gray-200 px-4 pt-4 pb-2 sticky top-0 z-10">
        <h1 className="text-xl font-bold text-gray-900 mb-3">Calendar</h1>
        <div className="flex gap-2 overflow-x-auto pb-2 -mx-1 px-1">
          {days.map((day) => {
            const dateStr = format(day, 'yyyy-MM-dd');
            const isSelected = isSameDay(day, selectedDay);
            const isToday = isSameDay(day, new Date());
            const dayBookedCount = (bookedMap[dateStr] || []).length;
            return (
              <button
                key={dateStr}
                onClick={() => setSelectedDay(day)}
                className={`flex flex-col items-center rounded-xl px-3 py-2 min-w-[52px] transition-colors shrink-0 ${
                  isSelected
                    ? 'bg-blue-600 text-white'
                    : isToday
                    ? 'bg-blue-50 text-blue-600 border border-blue-200'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                <span className="text-xs font-medium">{format(day, 'EEE')}</span>
                <span className="text-lg font-bold leading-tight">{format(day, 'd')}</span>
                <span className="text-xs">{format(day, 'MMM')}</span>
                {dayBookedCount > 0 && (
                  <span className={`text-xs mt-1 font-medium ${isSelected ? 'text-blue-200' : 'text-blue-500'}`}>
                    {dayBookedCount}/{TIME_SLOTS.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Time slots */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        <p className="text-sm text-gray-500 font-medium mb-3">
          {format(selectedDay, 'EEEE, MMMM d')} · {TIME_SLOTS.length - bookedSlots.length} slots available
        </p>

        {TIME_SLOTS.map((slot) => {
          const booking = getSlotBooking(slot);
          const isBooked = bookedSlots.includes(slot);

          if (booking) {
            const statusBorder = {
              confirmed: 'border-green-500',
              pending: 'border-yellow-500',
              declined: 'border-red-400',
              cancelled: 'border-gray-300',
            }[booking.status] || 'border-blue-500';

            return (
              <button
                key={slot}
                onClick={() => openBookingDetail(booking)}
                className={`w-full bg-white rounded-xl p-4 shadow-sm border-l-4 ${statusBorder} text-left active:bg-gray-50 transition-colors`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-gray-900">{slot}</p>
                    <p className="text-sm text-gray-600 mt-0.5">
                      {booking.customer_name || 'Walk-in'} · {booking.service_type || 'Service'}
                    </p>
                    {(booking.car_make || booking.car_model) && (
                      <p className="text-xs text-gray-400 mt-0.5">
                        {[booking.car_year, booking.car_make, booking.car_model].filter(Boolean).join(' ')}
                      </p>
                    )}
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                    booking.status === 'confirmed' ? 'bg-green-100 text-green-700' :
                    booking.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                    booking.status === 'declined' ? 'bg-red-100 text-red-700' :
                    'bg-gray-100 text-gray-600'
                  }`}>
                    {booking.status}
                  </span>
                </div>
              </button>
            );
          }

          return (
            <button
              key={slot}
              onClick={() => openNewBooking(slot)}
              className="w-full bg-white rounded-xl p-4 shadow-sm border border-dashed border-gray-200 text-left active:bg-gray-50 transition-colors flex items-center gap-3"
            >
              <Plus size={18} className="text-gray-300" />
              <div>
                <p className="font-medium text-gray-900">{slot}</p>
                <p className="text-xs text-gray-400">Available — tap to book</p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Modal */}
      {modal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end" onClick={() => setModal(null)}>
          <div
            className="bg-white w-full rounded-t-2xl p-6 max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {modal.type === 'new' ? (
              <>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-bold">New Booking</h2>
                  <button onClick={() => setModal(null)} className="p-1 text-gray-400">
                    <X size={22} />
                  </button>
                </div>
                <p className="text-sm text-gray-500 mb-4">{format(new Date(modal.date), 'EEE, MMM d')} at {modal.slot}</p>

                {error && (
                  <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2 rounded-lg mb-4">
                    {error}
                  </div>
                )}

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Customer</label>
                    <select
                      value={form.customer_id}
                      onChange={(e) => setForm({ ...form, customer_id: e.target.value })}
                      className="w-full border border-gray-300 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                    >
                      <option value="">Walk-in / No customer</option>
                      {customers.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} {c.car_make ? `— ${c.car_year || ''} ${c.car_make} ${c.car_model || ''}`.trim() : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Service Type</label>
                    <select
                      value={form.service_type}
                      onChange={(e) => setForm({ ...form, service_type: e.target.value })}
                      className="w-full border border-gray-300 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                    >
                      <option value="">Select service...</option>
                      {SERVICE_TYPES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                    <textarea
                      value={form.notes}
                      onChange={(e) => setForm({ ...form, notes: e.target.value })}
                      rows={3}
                      className="w-full border border-gray-300 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                      placeholder="Optional notes..."
                    />
                  </div>

                  <button
                    onClick={submitBooking}
                    disabled={submitting}
                    className="w-full bg-blue-600 text-white rounded-xl py-3 text-base font-semibold disabled:opacity-50 active:bg-blue-700 transition-colors"
                  >
                    {submitting ? 'Booking...' : 'Confirm Booking'}
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-bold">Booking Details</h2>
                  <button onClick={() => setModal(null)} className="p-1 text-gray-400">
                    <X size={22} />
                  </button>
                </div>

                <div className="space-y-3 mb-6">
                  <div className="bg-gray-50 rounded-xl p-4 space-y-2">
                    <Row label="Customer" value={modal.booking.customer_name || 'Walk-in'} />
                    <Row label="Date" value={format(new Date(modal.booking.date), 'EEE, MMM d, yyyy')} />
                    <Row label="Time" value={modal.booking.time_slot} />
                    <Row label="Service" value={modal.booking.service_type || '—'} />
                    <Row label="Status" value={modal.booking.status} />
                    {(modal.booking.car_make || modal.booking.car_model) && (
                      <Row
                        label="Vehicle"
                        value={[modal.booking.car_year, modal.booking.car_make, modal.booking.car_model].filter(Boolean).join(' ')}
                      />
                    )}
                    {modal.booking.notes && <Row label="Notes" value={modal.booking.notes} />}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {modal.booking.status !== 'confirmed' && (
                    <button
                      onClick={() => updateStatus(modal.booking.id, 'confirmed')}
                      className="flex items-center justify-center gap-2 bg-green-600 text-white rounded-xl py-3 font-medium active:bg-green-700"
                    >
                      <Check size={18} /> Confirm
                    </button>
                  )}
                  {modal.booking.status !== 'declined' && (
                    <button
                      onClick={() => updateStatus(modal.booking.id, 'declined')}
                      className="flex items-center justify-center gap-2 bg-red-100 text-red-700 rounded-xl py-3 font-medium active:bg-red-200"
                    >
                      <Ban size={18} /> Decline
                    </button>
                  )}
                  <button
                    onClick={() => deleteBooking(modal.booking.id)}
                    className="col-span-2 flex items-center justify-center gap-2 bg-gray-100 text-gray-600 rounded-xl py-3 font-medium active:bg-gray-200"
                  >
                    <X size={18} /> Delete Booking
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex justify-between gap-2">
      <span className="text-sm text-gray-500">{label}</span>
      <span className="text-sm font-medium text-gray-900 text-right">{value}</span>
    </div>
  );
}
