const router = require('express').Router();
const db = require('../database');
const auth = require('../middleware/auth');

const TWILIO_KEYS = ['twilio_account_sid', 'twilio_auth_token', 'twilio_phone'];

router.get('/', auth, (req, res) => {
  const rows = db.prepare('SELECT key, value FROM settings').all();
  const settings = {};
  for (const row of rows) {
    // Mask the auth token — only show last 4 chars
    if (row.key === 'twilio_auth_token' && row.value) {
      settings[row.key] = '••••••••' + row.value.slice(-4);
    } else {
      settings[row.key] = row.value;
    }
  }

  // Indicate if Twilio is configured
  const sid = settings['twilio_account_sid'];
  const token = db.prepare("SELECT value FROM settings WHERE key = 'twilio_auth_token'").get();
  const phone = settings['twilio_phone'];
  settings.twilio_configured = !!(sid && token?.value && phone);

  res.json(settings);
});

router.put('/', auth, (req, res) => {
  const { twilio_account_sid, twilio_auth_token, twilio_phone } = req.body;

  const upsert = db.prepare(`
    INSERT INTO settings (key, value) VALUES (?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value
  `);

  const txn = db.transaction(() => {
    if (twilio_account_sid !== undefined) upsert.run('twilio_account_sid', twilio_account_sid);
    if (twilio_phone !== undefined) upsert.run('twilio_phone', twilio_phone);
    // Only update auth token if a new non-masked value is provided
    if (twilio_auth_token && !twilio_auth_token.startsWith('••••')) {
      upsert.run('twilio_auth_token', twilio_auth_token);
    }
  });

  txn();
  res.json({ ok: true });
});

module.exports = router;
