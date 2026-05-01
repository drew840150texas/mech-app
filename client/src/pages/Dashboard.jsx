import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarDays, Users, MessageSquare, Clock, ChevronRight, CheckCircle2, AlertCircle } from 'lucide-react';
import { format, startOfDay, addDays } from 'date-fns';
import api from '../api';

function StatCard({ icon: Icon, label, value, color, onClick }) {
  return (
    <button
      onClick={onClick}
      className="bg-white rounded-2xl p-4 shadow-sm flex items-center gap-4 w-full text-left active:bg-gray-50 transition-colors"
    >
      <div className={`rounded-xl p-3 ${color}`}>
        <Icon size={24} className="text-white" />
      </div>
      <div className="flex-1">
        <p className="text-2xl font-bold text-gray-900">{value ?? '—'}</p>
        <p className="text-sm text-gray-500">{label}</p>
      </div>
      <ChevronRight size={18} className="text-gray-400" />
    </button>
  );
}

function BookingCard({ booking }) {
  const statusColors = {
    confirmed: 'bg-green-100 text-green-700',
    pending: 'bg-yellow-100 text-yellow-700',
    declined: 'bg-red-100 text-red-700',
    cancelled: 'bg-gray-100 text-gray-600',
  };

  return (
    <div className="bg-white rounded-xl p-4 shadow-sm border-l-4 border-blue-500">
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-gray-900 truncate">
            {booking.customer_name || 'Walk-in'}
          </p>
          <p className="text-sm text-gray-500">
            {booking.time_slot} · {booking.service_type || 'Service'}
          </p>
          {(booking.car_make || booking.car_model) && (
            <p className="text-xs text-gray-400 mt-0.5">
              {[booking.car_year, booking.car_make, booking.car_model].filter(Boolean).join(' ')}
            </p>
          )}
        </div>
        <span className={`text-xs font-medium px-2 py-1 rounded-full shrink-0 ${statusColors[booking.status] || 'bg-gray-100 text-gray-600'}`}>
          {booking.status}
        </span>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [todayBookings, setTodayBookings] = useState([]);
  const [stats, setStats] = useState({ customers: null, pendingSms: null, todayCount: null });
  const [loading, setLoading] = useState(true);
  const today = format(new Date(), 'yyyy-MM-dd');
  const username = localStorage.getItem('username');

  useEffect(() => {
    async function load() {
      try {
        const [bookingsRes, customersRes, smsRes] = await Promise.all([
          api.get(`/bookings?date=${today}`),
          api.get('/customers'),
          api.get('/sms?status=pending'),
        ]);
        setTodayBookings(bookingsRes.data);
        setStats({
          customers: customersRes.data.length,
          pendingSms: smsRes.data.length,
          todayCount: bookingsRes.data.length,
        });
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [today]);

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <div className="p-4 space-y-6 max-w-lg mx-auto">
      {/* Header */}
      <div className="pt-4">
        <p className="text-gray-500 text-sm">{greeting()},</p>
        <h1 className="text-2xl font-bold text-gray-900 capitalize">{username || 'Mechanic'}</h1>
        <p className="text-sm text-gray-400 mt-1">{format(new Date(), 'EEEE, MMMM d, yyyy')}</p>
      </div>

      {/* Stats */}
      <div className="space-y-3">
        <StatCard
          icon={CalendarDays}
          label="Bookings today"
          value={stats.todayCount}
          color="bg-blue-500"
          onClick={() => navigate('/calendar')}
        />
        <StatCard
          icon={Users}
          label="Total customers"
          value={stats.customers}
          color="bg-indigo-500"
          onClick={() => navigate('/customers')}
        />
        <StatCard
          icon={MessageSquare}
          label="Pending SMS messages"
          value={stats.pendingSms}
          color={stats.pendingSms > 0 ? 'bg-amber-500' : 'bg-green-500'}
          onClick={() => navigate('/sms')}
        />
      </div>

      {/* Today's bookings */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-gray-900">Today's Schedule</h2>
          <button onClick={() => navigate('/calendar')} className="text-sm text-blue-600 font-medium">
            View all
          </button>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1,2,3].map(i => (
              <div key={i} className="bg-white rounded-xl p-4 shadow-sm animate-pulse">
                <div className="h-4 bg-gray-200 rounded w-3/4 mb-2" />
                <div className="h-3 bg-gray-100 rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : todayBookings.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center shadow-sm">
            <CheckCircle2 size={36} className="text-green-400 mx-auto mb-2" />
            <p className="text-gray-500">No bookings for today</p>
            <button
              onClick={() => navigate('/calendar')}
              className="mt-3 text-sm text-blue-600 font-medium"
            >
              Book a slot
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {todayBookings.map((b) => (
              <BookingCard key={b.id} booking={b} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
