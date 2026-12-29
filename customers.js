const router = require('express').Router();
const pool = require('./db');

router.post('/register', async (req, res) => {
  const { name, phone, age, gender } = req.body;
  if (!name?.trim() || !/^\d{10}$/.test(phone) || !age || !gender) {
    return res.status(400).json({ error: 'Fill all fields with a 10-digit phone number' });
  }

  const { rows } = await pool.query(
    `INSERT INTO customers (name, phone, age, gender)
     VALUES ($1, $2, $3, $4) RETURNING id, customer_code, name`,
    [name.trim(), phone, age, gender]
  );
  req.session.customer = rows[0];
  res.json(rows[0]);
});

router.post('/login', async (req, res) => {
  const { code, phone } = req.body;
  const { rows } = await pool.query(
    'SELECT id, customer_code, name FROM customers WHERE customer_code = $1 AND phone = $2',
    [String(code).trim().toUpperCase(), phone]
  );
  if (!rows[0]) return res.status(401).json({ error: 'Wrong ID or phone number' });
  req.session.customer = rows[0];
  res.json(rows[0]);
});

router.get('/me', (req, res) => {
  if (!req.session.customer) return res.status(401).json({ error: 'Not logged in' });
  res.json(req.session.customer);
});

router.post('/logout', (req, res) => {
  delete req.session.customer;
  res.json({ ok: true });
});

module.exports = router;