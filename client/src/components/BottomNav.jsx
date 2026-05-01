import { NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, CalendarDays, Users, MessageSquare, Settings, LogOut } from 'lucide-react';

const tabs = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/calendar', icon: CalendarDays, label: 'Calendar' },
  { to: '/customers', icon: Users, label: 'Customers' },
  { to: '/sms', icon: MessageSquare, label: 'SMS' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

export default function BottomNav() {
  const navigate = useNavigate();

  function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    navigate('/login');
  }

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 safe-bottom z-50">
      <div className="flex items-stretch">
        {tabs.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex-1 flex flex-col items-center justify-center py-3 min-h-[60px] transition-colors ${
                isActive ? 'text-blue-600' : 'text-gray-500 active:bg-gray-100'
              }`
            }
          >
            <Icon size={22} strokeWidth={1.8} />
            <span className="text-xs mt-1 font-medium">{label}</span>
          </NavLink>
        ))}
        <button
          onClick={logout}
          className="flex-1 flex flex-col items-center justify-center py-3 min-h-[60px] text-gray-500 active:bg-gray-100 transition-colors"
        >
          <LogOut size={22} strokeWidth={1.8} />
          <span className="text-xs mt-1 font-medium">Logout</span>
        </button>
      </div>
    </nav>
  );
}
