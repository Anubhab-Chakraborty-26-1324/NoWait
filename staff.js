const router = require('express').Router();
const bcrypt = require('bcrypt');
const pool = require('./db');

const TODAY = `(now() AT TIME ZONE 'Asia/Kolkata')::date`;
const NOW = `(now() AT TIME ZONE 'Asia/Kolkata')::time`;
const LATE = `(a.kind = 'T' AND a.checked_in_at AT TIME ZONE 'Asia/Kolkata'
              > a.appt_date + a.appt_time + interval '5 minutes')`;
const ORDER = `(a.kind <> 'E'), a.session_start,
  CASE WHEN a.kind = 'W' THEN 3 WHEN ${LATE} THEN 2 ELSE 1 END,
  a.appt_time, a.token_no`;

router.post('/login', async (req, res) => {
  const { code, password } = req.body;
  const { rows } = await pool.query(
    `SELECT s.* FROM staff s JOIN departments d USING (counter_no)
     WHERE s.staff_code = $1 AND d.is_active`,
    [String(code).trim().toUpperCase()]);
  if (!rows[0] || !(await bcrypt.compare(String(password), rows[0].password_hash))) {
    return res.status(401).json({ error: 'Wrong ID or password' });
  }
  req.session.staff = rows[0].counter_no;
  res.json({ ok: true });
});

router.use((req, res, next) => {
  if (!req.session.staff) return res.status(401).json({ error: 'Please log in' });
  next();
});

router.get('/queue', async (req, res) => {
    await pool.query(
    `UPDATE appointments SET status = 'no_show'
     WHERE counter_no = $1 AND status = 'booked'
       AND appt_date + session_start + interval '3 hours'
           < now() AT TIME ZONE 'Asia/Kolkata'`,
    [req.session.staff]);
    
  const { rows } = await pool.query(
    
    `SELECT a.id, c.name, a.status, to_char(a.appt_time, 'HH24:MI') AS time,
       a.kind || a.counter_no || LPAD(a.token_no::text, 3, '0') AS token,
       COALESCE(${LATE}, FALSE) AS late
     FROM appointments a JOIN customers c ON c.id = a.customer_id
     WHERE a.counter_no = $1 AND a.appt_date = ${TODAY}
       AND a.status IN ('booked', 'checked_in', 'serving')
     ORDER BY (a.status <> 'serving'), (a.status = 'booked'), ${ORDER}`,
    [req.session.staff]);
  res.json(rows);
});

// runs several queries as one transaction, one at a time per counter
async function inTransaction(counter, work) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT 1 FROM departments WHERE counter_no = $1 FOR UPDATE', [counter]);
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

router.post('/checkin/:id', async (req, res) => {
  await pool.query(
    `UPDATE appointments SET status = 'checked_in', checked_in_at = now()
     WHERE id = $1 AND counter_no = $2 AND status = 'booked' AND appt_date = ${TODAY}`,
    [req.params.id, req.session.staff]);
  res.json({ ok: true });
});

router.post('/next', async (req, res) => {
  const counter = req.session.staff;
  await inTransaction(counter, async (db) => {
    await db.query(
      `UPDATE appointments SET status = 'done'
       WHERE counter_no = $1 AND status = 'serving'`, [counter]);
    await db.query(
      `UPDATE appointments SET status = 'serving' WHERE id = (
         SELECT a.id FROM appointments a
         WHERE a.counter_no = $1 AND a.appt_date = ${TODAY} AND a.status = 'checked_in'
         ORDER BY ${ORDER} LIMIT 1)`, [counter]);
  });
  res.json({ ok: true });
});

router.post('/add', async (req, res) => {
  const { code, name, phone, age, gender, kind } = req.body;
  const counter = req.session.staff;
  try {
    const added = await inTransaction(counter, async (db) => {
      let customer;
      if (code) {
        customer = (await db.query(
          'SELECT id, customer_code FROM customers WHERE customer_code = $1',
          [code.trim().toUpperCase()])).rows[0];
        if (!customer) throw new Error('No customer with that ID');
      } else {
        if (!name?.trim() || !/^\d{10}$/.test(phone) || !age || !gender) {
          throw new Error('Enter an existing ID, or all details with a 10-digit phone');
        }
        customer = (await db.query(
          `INSERT INTO customers (name, phone, age, gender)
           VALUES ($1, $2, $3, $4) RETURNING id, customer_code`,
          [name.trim(), phone, age, gender])).rows[0];
      }
      const { rows } = await db.query(
        `INSERT INTO appointments (customer_id, counter_no, appt_date, session_start,
           kind, token_no, status, checked_in_at)
         SELECT $1::int, $2::int, ${TODAY},
           CASE WHEN ${NOW} < '13:00' THEN '09:00'::time
                WHEN ${NOW} < '17:00' THEN '13:00'::time ELSE '17:00'::time END,
           $3::char(1), COALESCE(MAX(token_no), 0) + 1, 'checked_in', now()
         FROM appointments
         WHERE counter_no = $2::int AND appt_date = ${TODAY} AND kind = $3::char(1)
         RETURNING kind || counter_no || LPAD(token_no::text, 3, '0') AS token`,
        [customer.id, counter, kind === 'E' ? 'E' : 'W']);
      return { token: rows[0].token, code: customer.customer_code };
    });
    res.json(added);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/logout', (req, res) => {
  delete req.session.staff;
  res.json({ ok: true });
});
module.exports = router;