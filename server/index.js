require('dotenv').config();
const express = require('express');
const cors = require('cors');
const cron = require('node-cron');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/bookings', require('./routes/bookings'));
app.use('/api/customers', require('./routes/customers'));
app.use('/api/sms', require('./routes/sms'));
app.use('/api/settings', require('./routes/settings'));

// Twilio STOP webhook
app.post('/webhook/twilio/stop', require('./routes/twilioWebhook'));

// Health check
app.get('/api/health', (req, res) => res.json({ ok: true }));

// Start follow-up SMS scheduler (runs every hour)
const { processScheduledSms } = require('./services/scheduler');
cron.schedule('0 * * * *', processScheduledSms);

app.listen(PORT, () => {
  console.log(`Mechanic shop server running on port ${PORT}`);
});
