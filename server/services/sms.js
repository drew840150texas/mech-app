const db = require('../database');

function getTwilioConfig() {
  const rows = db.prepare('SELECT key, value FROM settings WHERE key IN (?, ?, ?)').all(
    'twilio_account_sid', 'twilio_auth_token', 'twilio_phone'
  );
  const cfg = {};
  for (const r of rows) cfg[r.key] = r.value;
  return cfg;
}

function isTwilioConfigured(cfg) {
  return !!(cfg.twilio_account_sid && cfg.twilio_auth_token && cfg.twilio_phone);
}

async function sendSmsNow(msg) {
  const cfg = getTwilioConfig();

  if (!isTwilioConfigured(cfg)) {
    // Store message but mark as queued — no Twilio yet
    db.prepare("UPDATE sms_messages SET status = 'queued' WHERE id = ?").run(msg.id);
    return { ok: false, queued: true, reason: 'Twilio not configured' };
  }

  // Check customer opt-out
  if (msg.customer_id) {
    const customer = db.prepare('SELECT opted_out FROM customers WHERE id = ?').get(msg.customer_id);
    if (customer?.opted_out) {
      db.prepare("UPDATE sms_messages SET status = 'cancelled', error = 'Customer opted out' WHERE id = ?").run(msg.id);
      return { ok: false, reason: 'Customer opted out' };
    }
  }

  try {
    const twilio = require('twilio')(cfg.twilio_account_sid, cfg.twilio_auth_token);
    const result = await twilio.messages.create({
      body: msg.message,
      from: cfg.twilio_phone,
      to: msg.phone,
    });

    db.prepare(
      "UPDATE sms_messages SET status = 'sent', sent_at = datetime('now'), error = NULL WHERE id = ?"
    ).run(msg.id);

    return { ok: true, sid: result.sid };
  } catch (err) {
    db.prepare(
      "UPDATE sms_messages SET status = 'failed', error = ? WHERE id = ?"
    ).run(err.message, msg.id);
    return { ok: false, reason: err.message };
  }
}

module.exports = { sendSmsNow, isTwilioConfigured, getTwilioConfig };
