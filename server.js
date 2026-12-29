const express = require('express');
const session = require('express-session');

const app = express();
app.use(express.json());
app.use(express.static('public'));
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false
}));
app.use('/api/customers', require('./customers'));
app.use('/api/manager', require('./manager'));
app.use('/api/appointments', require('./appointments'));
app.use('/api/staff', require('./staff'));

app.listen(process.env.PORT || 3000, () => console.log('Running on http://localhost:3000'));