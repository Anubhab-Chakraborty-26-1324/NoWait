const router = require('express').Router();
const pool = require('./db');

router.use((req, res, next) => {
  if (!req.session.customer) return res.status(401).json({ error: 'Please log in' });
  next();
});

router.get('/departments', async (req, res) => {
  const { rows } = await pool.query(
    'SELECT counter_no, name FROM departments WHERE is_active ORDER BY counter_no');
  res.json(rows);
});

router.get('/', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT a.id, d.name, to_char(a.appt_date, 'DD Mon YYYY') AS date,
            to_char(a.appt_time, 'HH24:MI') AS time, a.status,
            a.kind || a.counter_no || LPAD(a.token_no::text, 3, '0') AS token
     FROM appointments a JOIN departments d USING (counter_no)
     WHERE a.customer_id = $1 ORDER BY a.appt_date, a.appt_time`,
    [req.session.customer.id]);
  res.json(rows);
});

async function book(req, res, oldId) {
  const { date, session } = req.body;
  let { counter } = req.body;
  const customer = req.session.customer.id;
  if (!date || !['09:00', '13:00', '17:00'].includes(session)) {
    return res.status(400).json({ error: 'Choose a date and session' });
  }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    if (oldId) {
      // cancel the old one; ROLLBACK restores it if the new booking fails
      const old = (await client.query(
        `UPDATE appointments SET status = 'cancelled'
         WHERE id = $1 AND customer_id = $2 AND status = 'booked'
         RETURNING counter_no`,
        [oldId, customer])).rows[0];
      if (!old) throw new Error('This appointment cannot be rescheduled');
      counter = old.counter_no;
    }

    const dept = (await client.query(
      'SELECT slot_minutes FROM departments WHERE counter_no = $1 AND is_active FOR UPDATE',
      [counter])).rows[0];
    if (!dept) throw new Error('Department not available');

    const existing = await client.query(
      `SELECT 1 FROM appointments WHERE customer_id = $1 AND counter_no = $2
       AND appt_date = $3 AND status <> 'cancelled'`,
      [customer, counter, date]);
    if (existing.rowCount) throw new Error('You already have a booking here that day');

    const slot = (await client.query(
      `SELECT t::time AS time FROM generate_series(
         $1::date + $2::time,
         $1::date + $2::time + interval '3 hours' - make_interval(mins => $3::int),
         make_interval(mins => $3::int)) AS t
       WHERE t > now() AT TIME ZONE 'Asia/Kolkata'
         AND NOT EXISTS (SELECT 1 FROM appointments WHERE counter_no = $4
           AND appt_date = $1::date AND appt_time = t::time AND status <> 'cancelled')
       ORDER BY t LIMIT 1`,
      [date, session, dept.slot_minutes, counter])).rows[0];
    if (!slot) throw new Error('No free time in this session');

    await client.query(
      `INSERT INTO appointments
         (customer_id, counter_no, appt_date, session_start, appt_time, kind, token_no)
       SELECT $1::int, $2::int, $3::date, $4::time, $5::time, 'T', COALESCE(MAX(token_no), 0) + 1
       FROM appointments WHERE counter_no = $2::int AND appt_date = $3::date AND kind = 'T'`,
      [customer, counter, date, session, slot.time]);
    await client.query('COMMIT');
    res.json({ ok: true });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err);
    res.status(400).json({ error: err.message });
  } finally {
    client.release();
  }
}

router.post('/', (req, res) => book(req, res));
router.put('/:id', (req, res) => book(req, res, req.params.id));

router.delete('/:id', async (req, res) => {
  await pool.query(
    `UPDATE appointments SET status = 'cancelled'
     WHERE id = $1 AND customer_id = $2 AND status = 'booked'`,
    [req.params.id, req.session.customer.id]);
  res.json({ ok: true });
});

router.get('/live', async (req, res) => {
  const now = `(now() AT TIME ZONE 'Asia/Kolkata')`;
  const code = `kind || counter_no || LPAD(token_no::text, 3, '0')`;
  const mine = await pool.query(
    `SELECT id, counter_no FROM appointments
     WHERE customer_id = $1 AND appt_date = ${now}::date
       AND status IN ('booked', 'checked_in', 'serving')`,
    [req.session.customer.id]);

  const result = [];
  for (const m of mine.rows) {
    const { rows } = await pool.query(
      `WITH q AS (
         SELECT a.*, row_number() OVER (ORDER BY
           (a.status <> 'serving'), (a.kind <> 'E'), a.session_start,
           CASE WHEN a.kind = 'W' THEN 3
                WHEN a.kind = 'T' AND COALESCE(a.checked_in_at AT TIME ZONE 'Asia/Kolkata', ${now})
                     > a.appt_date + a.appt_time + interval '5 minutes' THEN 2
                ELSE 1 END,
           a.appt_time, a.token_no) AS pos
         FROM appointments a
         WHERE a.counter_no = $1 AND a.appt_date = ${now}::date
           AND (a.status IN ('serving', 'checked_in') OR a.id = $2 OR (a.status = 'booked'
                AND a.appt_date + a.appt_time + interval '5 minutes' >= ${now}))
       )
       SELECT ${code} AS token, q.status, q.pos::int - 1 AS ahead,
         GREATEST((q.pos - 1) * d.slot_minutes,
           CEIL(EXTRACT(EPOCH FROM (q.appt_date + q.appt_time - ${now})) / 60))::int AS wait,
         (SELECT ${code} FROM q WHERE status = 'serving' LIMIT 1) AS serving
       FROM q JOIN departments d USING (counter_no)
       WHERE q.id = $2`,
      [m.counter_no, m.id]);
    if (rows[0]) result.push(rows[0]);
  }
  res.json(result);
});

module.exports = router;