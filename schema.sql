CREATE TABLE departments (
  counter_no INT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  slot_minutes INT NOT NULL CHECK (slot_minutes > 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE staff (
  id SERIAL PRIMARY KEY,
  staff_code TEXT GENERATED ALWAYS AS ('S' || LPAD(id::text, 2, '0')) STORED UNIQUE,
  password_hash TEXT NOT NULL,
  counter_no INT NOT NULL UNIQUE REFERENCES departments(counter_no)
);

CREATE TABLE customers (
  id SERIAL PRIMARY KEY,
  customer_code TEXT GENERATED ALWAYS AS ('U' || LPAD(id::text, 4, '0')) STORED UNIQUE,
  name VARCHAR(100) NOT NULL,
  phone VARCHAR(10) NOT NULL CHECK (phone ~ '^[0-9]{10}$'),
  age INT NOT NULL CHECK (age BETWEEN 0 AND 120),
  gender VARCHAR(10) NOT NULL
);

CREATE TABLE appointments (
  id SERIAL PRIMARY KEY,
  customer_id INT NOT NULL REFERENCES customers(id),
  counter_no INT NOT NULL REFERENCES departments(counter_no),
  appt_date DATE NOT NULL,
  session_start TIME NOT NULL CHECK (session_start IN ('09:00','13:00','17:00')),
  appt_time TIME,
  kind CHAR(1) NOT NULL CHECK (kind IN ('T','W','E')),
  token_no INT NOT NULL,
  status VARCHAR(10) NOT NULL DEFAULT 'booked'
    CHECK (status IN ('booked','checked_in','serving','done','cancelled','no_show')),
  checked_in_at TIMESTAMPTZ,
  UNIQUE (counter_no, appt_date, kind, token_no)
);

CREATE UNIQUE INDEX one_booking_per_time
ON appointments (counter_no, appt_date, appt_time)
WHERE status <> 'cancelled';