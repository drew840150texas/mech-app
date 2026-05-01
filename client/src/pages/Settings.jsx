import { useEffect, useState } from 'react';
import { Settings2, Eye, EyeOff, Save, CheckCircle, AlertTriangle } from 'lucide-react';
import api from '../api';

export default function Settings() {
  const [settings, setSettings] = useState({ twilio_account_sid: '', twilio_auth_token: '', twilio_phone: '' });
  const [configured, setConfigured] = useState(false);
  const [showToken, setShowToken] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [tokenEditing, setTokenEditing] = useState(false);
  const [tokenValue, setTokenValue] = useState('');

  async function load() {
    setLoading(true);
    try {
      const res = await api.get('/settings');
      setSettings(res.data);
      setConfigured(!!res.data.twilio_configured);
      // Show masked token if present
      setTokenValue(res.data.twilio_auth_token || '');
    } catch {}
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSaved(false);
    try {
      await api.put('/settings', {
        twilio_account_sid: settings.twilio_account_sid,
        twilio_auth_token: tokenEditing ? tokenValue : tokenValue, // send masked or new value; server ignores masked
        twilio_phone: settings.twilio_phone,
      });
      await load();
      setSaved(true);
      setTokenEditing(false);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      setError(err.response?.data?.error || 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="p-6 text-center text-gray-400">Loading...</div>;

  const isMasked = tokenValue.startsWith('••••');

  return (
    <div className="max-w-lg mx-auto">
      <div className="bg-white border-b border-gray-200 px-4 pt-4 pb-3 sticky top-0 z-10">
        <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
          <Settings2 size={22} /> Settings
        </h1>
      </div>

      <div className="p-4 space-y-6">
        {/* Twilio status banner */}
        <div className={`flex items-start gap-3 p-4 rounded-2xl ${configured ? 'bg-green-50 border border-green-200' : 'bg-amber-50 border border-amber-200'}`}>
          {configured ? (
            <CheckCircle size={20} className="text-green-600 mt-0.5 shrink-0" />
          ) : (
            <AlertTriangle size={20} className="text-amber-600 mt-0.5 shrink-0" />
          )}
          <div>
            <p className={`font-semibold text-sm ${configured ? 'text-green-800' : 'text-amber-800'}`}>
              {configured ? 'Twilio Connected' : 'Twilio Not Configured'}
            </p>
            <p className={`text-xs mt-0.5 ${configured ? 'text-green-600' : 'text-amber-600'}`}>
              {configured
                ? 'SMS messages will be sent automatically.'
                : 'SMS messages are being queued. Add your Twilio credentials below to enable sending.'}
            </p>
          </div>
        </div>

        {/* Twilio settings form */}
        <form onSubmit={save} className="bg-white rounded-2xl p-5 shadow-sm space-y-5">
          <h2 className="font-semibold text-gray-900">Twilio Configuration</h2>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2 rounded-lg">{error}</div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Account SID</label>
            <input
              type="text"
              value={settings.twilio_account_sid || ''}
              onChange={(e) => setSettings({ ...settings, twilio_account_sid: e.target.value })}
              placeholder="ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
              className="w-full border border-gray-300 rounded-xl px-4 py-3 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Auth Token</label>
            <div className="relative">
              <input
                type={showToken ? 'text' : 'password'}
                value={tokenEditing ? tokenValue : (isMasked ? tokenValue : tokenValue)}
                onChange={(e) => { setTokenValue(e.target.value); setTokenEditing(true); }}
                onFocus={() => { if (isMasked) { setTokenValue(''); setTokenEditing(true); } }}
                placeholder={isMasked ? 'Enter new token to change' : 'xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx'}
                className="w-full border border-gray-300 rounded-xl px-4 py-3 pr-12 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="button"
                onClick={() => setShowToken(!showToken)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 p-1"
              >
                {showToken ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {isMasked && !tokenEditing && (
              <p className="text-xs text-gray-400 mt-1">Token is set. Click to replace with a new value.</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
            <input
              type="tel"
              value={settings.twilio_phone || ''}
              onChange={(e) => setSettings({ ...settings, twilio_phone: e.target.value })}
              placeholder="+15550000000"
              className="w-full border border-gray-300 rounded-xl px-4 py-3 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <p className="text-xs text-gray-400 mt-1">Your Twilio phone number in E.164 format (+1...)</p>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full bg-blue-600 text-white rounded-xl py-3 text-base font-semibold flex items-center justify-center gap-2 disabled:opacity-50 active:bg-blue-700 transition-colors"
          >
            {saved ? (
              <><CheckCircle size={18} /> Saved!</>
            ) : (
              <><Save size={18} /> {saving ? 'Saving...' : 'Save Settings'}</>
            )}
          </button>
        </form>

        {/* Webhook info */}
        <div className="bg-white rounded-2xl p-5 shadow-sm">
          <h2 className="font-semibold text-gray-900 mb-3">Twilio Webhook URL</h2>
          <p className="text-xs text-gray-500 mb-2">
            Set this URL in your Twilio console to handle opt-outs (STOP messages):
          </p>
          <div className="bg-gray-50 rounded-lg px-3 py-2 border border-gray-200">
            <code className="text-xs text-gray-700 break-all">
              {window.location.origin}/webhook/twilio/stop
            </code>
          </div>
          <p className="text-xs text-gray-400 mt-2">
            Configure as a Messaging webhook (HTTP POST) in your Twilio phone number settings.
          </p>
        </div>

        {/* App info */}
        <div className="bg-white rounded-2xl p-5 shadow-sm">
          <h2 className="font-semibold text-gray-900 mb-2">Account</h2>
          <p className="text-sm text-gray-500">
            Logged in as <strong>{localStorage.getItem('username')}</strong>
          </p>
          <p className="text-xs text-gray-400 mt-1">Default credentials: mechanic / mechanic123</p>
        </div>
      </div>
    </div>
  );
}
