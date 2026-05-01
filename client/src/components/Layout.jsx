import { Outlet, useLocation } from 'react-router-dom';
import BottomNav from './BottomNav';
import TwilioWarning from './TwilioWarning';

export default function Layout() {
  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <TwilioWarning />
      <main className="flex-1 overflow-y-auto pb-20">
        <Outlet />
      </main>
      <BottomNav />
    </div>
  );
}
