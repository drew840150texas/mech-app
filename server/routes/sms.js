const router = require('express').Router();
const db = require('../database');
const auth = require('../middleware/auth');
const { sendSmsNow } = require('../services/sms');

// List SMS messages
router.get('/', auth, (req, res) => {
  const { status } = req.query;
  let query = `
    SELECT s.*, c.name as customer_name, c.opted_out
    FROM sms_messages s
    LEFT JOIN customers c ON s.customer_id = c.id
  `;
  const params = [];
  if (status) {
    query += ' WHERE s.status = ?';
    params.push(status);
  }
  query += ' ORDER BY s.created_at DESC';
  res.json(db.prepare(query).all(...params));
});

// Queue a manual SMS
router.post('/', auth, (req, res) => {
  const { customer_id, booking_id, phone, message } = req.body;
  if (!phone || !message) return res.status(400).json({ error: 'phone and message required' });

  const result = db.prepare(`
    INSERT INTO sms_messages (customer_id, booking_id, phone, message, status, type)
    VALUES (?, ?, ?, ?, 'pending', 'manual')
  `).run(customer_id || null, booking_id || null, phone, message);

  res.status(201).json(db.prepare('SELECT * FROM sms_messages WHERE id = ?').get(result.lastInsertRowid));
});

// Send a pending SMS now
router.post('/:id/send', auth, async (req, res) => {
  const msg = db.prepare('SELECT * FROM sms_messages WHERE id = ?').get(req.params.id);
  if (!msg) return res.status(404).json({ error: 'Not found' });

  const result = await sendSmsNow(msg);
  res.json(result);
});

// Delete SMS
router.delete('/:id', auth, (req, res) => {
  db.prepare('DELETE FROM sms_messages WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

module.exports = router;
