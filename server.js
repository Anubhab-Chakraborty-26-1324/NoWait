const express = require('express');
const session = require('express-session');
const PgStore = require('connect-pg-simple')(session);
const pool = require('./db');

const app = express();
app.set('trust proxy', 1); // needed behind Render
app.use(express.json());
app.use(express.static('public'));
app.use(session({
  store: new PgStore({ pool, createTableIfMissing: true }),
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { secure: !!process.env.RENDER, sameSite: 'lax' }
}));

app.use('/api/customers', require('./customers'));
app.use('/api/appointments', require('./appointments'));
app.use('/api/staff', require('./staff'));
app.use('/api/manager', require('./manager'));

app.listen(process.env.PORT || 3000, () => console.log('Server running'));