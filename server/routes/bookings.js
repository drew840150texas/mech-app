const router = require('express').Router();
const db = require('../database');
const auth = require('../middleware/auth');
const { scheduleFollowUpSms } = require('../services/scheduler');

const TIME_SLOTS = [
  '9:00 AM', '10:00 AM', '11:00 AM', '12:00 PM',
  '1:00 PM', '2:00 PM', '3:00 PM', '4:00 PM', '5:00 PM'
];

// Get available slots for a date range (2 weeks)
router.get('/availability', auth, (req, res) => {
  const { start, end } = req.query;
  const booked = db.prepare(`
    SELECT date, time_slot FROM bookings
    WHERE date BETWEEN ? AND ? AND status NOT IN ('declined', 'cancelled')
  `).all(start, end);

  const bookedMap = {};
  for (const b of booked) {
    if (!bookedMap[b.date]) bookedMap[b.date] = [];
    bookedMap[b.date].push(b.time_slot);
  }

  res.json({ bookedMap, timeSlots: TIME_SLOTS });
});

// Get all bookings with customer info
router.get('/', auth, (req, res) => {
  const { date } = req.query;
  let query = `
    SELECT b.*, c.name as customer_name, c.phone as customer_phone,
           c.car_make, c.car_model, c.car_year
    FROM bookings b
    LEFT JOIN customers c ON b.customer_id = c.id
  `;
  const params = [];
  if (date) {
    query += ' WHERE b.date = ?';
    params.push(date);
  }
  query += ' ORDER BY b.date, b.time_slot';
  res.json(db.prepare(query).all(...params));
});

// Get single booking
router.get('/:id', auth, (req, res) => {
  const booking = db.prepare(`
    SELECT b.*, c.name as customer_name, c.phone as customer_phone,
           c.car_make, c.car_model, c.car_year
    FROM bookings b LEFT JOIN customers c ON b.customer_id = c.id
    WHERE b.id = ?
  `).get(req.params.id);
  if (!booking) return res.status(404).json({ error: 'Not found' });
  res.json(booking);
});

// Create booking — lock slot immediately on submission
router.post('/', auth, (req, res) => {
  const { customer_id, date, time_slot, service_type, notes } = req.body;
  if (!date || !time_slot) return res.status(400).json({ error: 'date and time_slot required' });

  // Check for conflict (locked slot)
  const conflict = db.prepare(`
    SELECT id FROM bookings
    WHERE date = ? AND time_slot = ? AND status NOT IN ('declined', 'cancelled')
  `).get(date, time_slot);

  if (conflict) return res.status(409).json({ error: 'Slot already booked' });

  const result = db.prepare(`
    INSERT INTO bookings (customer_id, date, time_slot, service_type, notes, status, locked_at)
    VALUES (?, ?, ?, ?, ?, 'confirmed', datetime('now'))
  `).run(customer_id || null, date, time_slot, service_type || '', notes || '');

  const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(result.lastInsertRowid);

  // Schedule follow-up SMS if customer has phone
  if (customer_id && service_type) {
    const customer = db.prepare('SELECT * FROM customers WHERE id = ?').get(customer_id);
    if (customer?.phone && !customer.opted_out) {
      scheduleFollowUpSms(booking, customer);
    }
  }

  res.status(201).json(booking);
});

// Update booking status — re-open slot if declined/cancelled
router.patch('/:id', auth, (req, res) => {
  const { status, service_type, notes, customer_id } = req.body;
  const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id);
  if (!booking) return res.status(404).json({ error: 'Not found' });

  const updates = [];
  const params = [];

  if (status !== undefined) { updates.push('status = ?'); params.push(status); }
  if (service_type !== undefined) { updates.push('service_type = ?'); params.push(service_type); }
  if (notes !== undefined) { updates.push('notes = ?'); params.push(notes); }
  if (customer_id !== undefined) { updates.push('customer_id = ?'); params.push(customer_id); }

  if (!updates.length) return res.status(400).json({ error: 'Nothing to update' });

  params.push(req.params.id);
  db.prepare(`UPDATE bookings SET ${updates.join(', ')} WHERE id = ?`).run(...params);

  const updated = db.prepare(`
    SELECT b.*, c.name as customer_name, c.phone as customer_phone,
           c.car_make, c.car_model, c.car_year
    FROM bookings b LEFT JOIN customers c ON b.customer_id = c.id
    WHERE b.id = ?
  `).get(req.params.id);

  res.json(updated);
});

// Delete booking
router.delete('/:id', auth, (req, res) => {
  db.prepare('DELETE FROM bookings WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

module.exports = router;
