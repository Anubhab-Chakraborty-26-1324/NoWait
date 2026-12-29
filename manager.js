const router = require('express').Router();
const bcrypt = require('bcrypt');
const pool = require('./db');

router.post('/login', (req, res) => {
  const secret = process.env.MANAGER_PASSWORD;
  if (!secret || req.body.password !== secret) {
    return res.status(401).json({ error: 'Wrong password' });
  }
  req.session.manager = true;
  res.json({ ok: true });
});

router.use((req, res, next) => {
  if (!req.session.manager) return res.status(401).json({ error: 'Please log in' });
  next();
});

router.get('/departments', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT d.counter_no, d.name, d.slot_minutes, s.staff_code
     FROM departments d JOIN staff s ON s.counter_no = d.counter_no
     WHERE d.is_active ORDER BY d.counter_no`
  );
  res.json(rows);
});

router.post('/departments', async (req, res) => {
  const { name, minutes, password } = req.body;
  if (!name?.trim() || !(minutes > 0) || !password || password.length < 8) {
    return res.status(400).json({ error: 'Enter a name, minutes and a password of 8+ characters' });
  }
  const hash = await bcrypt.hash(password, 10);
  const client = await pool.connect();
  try {
    await client.query('BEGIN'); // both inserts succeed, or neither
    const { rows } = await client.query(
      `INSERT INTO departments (counter_no, name, slot_minutes)
       SELECT COALESCE(MAX(counter_no), 0) + 1, $1, $2 FROM departments
       RETURNING counter_no`,
      [name.trim(), minutes]
    );
    await client.query(
      'INSERT INTO staff (password_hash, counter_no) VALUES ($1, $2)',
      [hash, rows[0].counter_no]
    );
    await client.query('COMMIT');
    res.json({ ok: true });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
});

router.delete('/departments/:no', async (req, res) => {
  await pool.query('UPDATE departments SET is_active = FALSE WHERE counter_no = $1', [req.params.no]);
  res.json({ ok: true });
});

router.post('/logout', (req, res) => {
  delete req.session.manager; // keeps staff and customer logins
  res.json({ ok: true });
});

router.put('/departments/:no/password', async (req, res) => {
  const { password } = req.body;
  if (!password || password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters' });
  }
  const hash = await bcrypt.hash(password, 10);
  await pool.query('UPDATE staff SET password_hash = $1 WHERE counter_no = $2',
    [hash, req.params.no]);
  res.json({ ok: true });
});

module.exports = router;