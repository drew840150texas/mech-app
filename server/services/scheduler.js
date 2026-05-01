const db = require('../database');
const { sendSmsNow } = require('./sms');

const FOLLOW_UP_DAYS = [2, 30, 60, 90];

function buildFollowUpMessage(customer, booking, dayOffset) {
  const carDesc = [customer.car_year, customer.car_make, customer.car_model]
    .filter(Boolean).join(' ') || 'your vehicle';
  const service = booking.service_type || 'your recent service';

  const templates = {
    2: `Hi ${customer.name}! Just checking in after your ${service} on your ${carDesc}. Hope everything is running smoothly! Reply STOP to opt out.`,
    30: `Hi ${customer.name}! It's been 30 days since your ${service} on your ${carDesc}. Time for a check-up? Give us a call! Reply STOP to opt out.`,
    60: `Hi ${customer.name}! 60 days ago we serviced your ${carDesc} (${service}). Is everything still running great? Reply STOP to opt out.`,
    90: `Hi ${customer.name}! 3 months since your ${service} on your ${carDesc}. Don't forget your next scheduled maintenance! Reply STOP to opt out.`,
  };

  return templates[dayOffset] || `Hi ${customer.name}, thanks for choosing us for your ${service}!`;
}

function addDays(dateStr, days) {
  const d = new Date(dateStr + 'T12:00:00');
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

function scheduleFollowUpSms(booking, customer) {
  for (const days of FOLLOW_UP_DAYS) {
    const scheduledDate = addDays(booking.date, days);
    const message = buildFollowUpMessage(customer, booking, days);

    db.prepare(`
      INSERT INTO sms_messages (customer_id, booking_id, phone, message, status, type, scheduled_for)
      VALUES (?, ?, ?, ?, 'pending', 'follow_up', ?)
    `).run(customer.id, booking.id, customer.phone, message, scheduledDate + 'T09:00:00');
  }
}

async function processScheduledSms() {
  const now = new Date().toISOString();
  const due = db.prepare(`
    SELECT * FROM sms_messages
    WHERE status = 'pending' AND type = 'follow_up'
    AND scheduled_for <= ?
  `).all(now);

  for (const msg of due) {
    await sendSmsNow(msg);
  }
}

module.exports = { scheduleFollowUpSms, processScheduledSms };
