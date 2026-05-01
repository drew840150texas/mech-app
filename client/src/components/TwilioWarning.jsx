import { useEffect, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import api from '../api';

export default function TwilioWarning() {
  const [show, setShow] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    api.get('/settings').then((res) => {
      if (!res.data.twilio_configured) setShow(true);
    }).catch(() => {});
  }, []);

  if (!show || dismissed) return null;

  return (
    <div className="bg-amber-50 border-b border-amber-200 px-4 py-3 flex items-start gap-3">
      <AlertTriangle size={18} className="text-amber-600 mt-0.5 shrink-0" />
      <p className="text-sm text-amber-800 flex-1">
        <strong>Twilio not configured.</strong> SMS messages are being queued and will send once you add your credentials in Settings.
      </p>
      <button onClick={() => setDismissed(true)} className="text-amber-600 shrink-0 p-1">
        <X size={16} />
      </button>
    </div>
  );
}
