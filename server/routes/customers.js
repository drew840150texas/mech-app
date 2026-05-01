const router = require('express').Router();
const db = require('../database');
const auth = require('../middleware/auth');

router.get('/', auth, (req, res) => {
  const { search } = req.query;
  let query = 'SELECT * FROM customers';
  const params = [];
  if (search) {
    query += ' WHERE name LIKE ? OR phone LIKE ? OR email LIKE ?';
    const s = `%${search}%`;
    params.push(s, s, s);
  }
  query += ' ORDER BY name';
  res.json(db.prepare(query).all(...params));
});

router.get('/:id', auth, (req, res) => {
  const customer = db.prepare('SELECT * FROM customers WHERE id = ?').get(req.params.id);
  if (!customer) return res.status(404).json({ error: 'Not found' });

  const bookings = db.prepare(
    'SELECT * FROM bookings WHERE customer_id = ? ORDER BY date DESC'
  ).all(req.params.id);

  res.json({ ...customer, bookings });
});

router.post('/', auth, (req, res) => {
  const { name, phone, email, car_make, car_model, car_year, notes } = req.body;
  if (!name) return res.status(400).json({ error: 'name required' });

  const result = db.prepare(`
    INSERT INTO customers (name, phone, email, car_make, car_model, car_year, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(name, phone || '', email || '', car_make || '', car_model || '', car_year || '', notes || '');

  res.status(201).json(db.prepare('SELECT * FROM customers WHERE id = ?').get(result.lastInsertRowid));
});

router.put('/:id', auth, (req, res) => {
  const { name, phone, email, car_make, car_model, car_year, notes, opted_out } = req.body;
  const customer = db.prepare('SELECT * FROM customers WHERE id = ?').get(req.params.id);
  if (!customer) return res.status(404).json({ error: 'Not found' });

  db.prepare(`
    UPDATE customers SET name=?, phone=?, email=?, car_make=?, car_model=?,
    car_year=?, notes=?, opted_out=? WHERE id=?
  `).run(
    name ?? customer.name, phone ?? customer.phone, email ?? customer.email,
    car_make ?? customer.car_make, car_model ?? customer.car_model,
    car_year ?? customer.car_year, notes ?? customer.notes,
    opted_out !== undefined ? (opted_out ? 1 : 0) : customer.opted_out,
    req.params.id
  );

  res.json(db.prepare('SELECT * FROM customers WHERE id = ?').get(req.params.id));
});

router.delete('/:id', auth, (req, res) => {
  db.prepare('DELETE FROM customers WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

module.exports = router;
