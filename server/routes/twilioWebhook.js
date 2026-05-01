const db = require('../database');

// Twilio sends STOP/UNSTOP keywords here
module.exports = function twilioWebhook(req, res) {
  const body = (req.body.Body || '').trim().toUpperCase();
  const from = req.body.From || '';

  if (body === 'STOP' || body === 'STOPALL' || body === 'UNSUBSCRIBE') {
    // Mark customer as opted out
    const customer = db.prepare("SELECT id FROM customers WHERE phone = ?").get(from);
    if (customer) {
      db.prepare('UPDATE customers SET opted_out = 1 WHERE id = ?').run(customer.id);
      // Cancel all pending SMS for this customer
      db.prepare(
        "UPDATE sms_messages SET status = 'cancelled' WHERE customer_id = ? AND status = 'pending'"
      ).run(customer.id);
    }
  } else if (body === 'START' || body === 'UNSTOP') {
    const customer = db.prepare("SELECT id FROM customers WHERE phone = ?").get(from);
    if (customer) {
      db.prepare('UPDATE customers SET opted_out = 0 WHERE id = ?').run(customer.id);
    }
  }

  // Twilio expects TwiML response
  res.set('Content-Type', 'text/xml');
  res.send('<Response></Response>');
};
