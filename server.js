import express from 'express';
import cors from 'cors';
import { Resend } from 'resend';

const app = express();
const PORT = 3001;

// Configure Resend client
const RESEND_KEY = process.env.RESEND_API_KEY
const resend = new Resend(RESEND_KEY);

// Middleware
app.use(cors());
app.use(express.json());

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Server is running' });
});

// Contact form endpoint
app.post('/api/contact', async (req, res) => {
  try {
    const { name, email, question } = req.body;

    // Validate required fields
    if (!name || !email || !question) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields'
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid email format'
      });
    }

    console.log('Sending email with Resend...');

    // Email HTML template
    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background-color: #f5f5f0; padding: 20px; border-radius: 8px; margin-bottom: 20px; }
          .content { background-color: #fff; padding: 20px; border: 1px solid #e0e0e0; border-radius: 8px; }
          .field { margin-bottom: 15px; }
          .label { font-weight: bold; color: #555; }
          .value { margin-top: 5px; }
          .footer { margin-top: 20px; padding-top: 20px; border-top: 1px solid #e0e0e0; font-size: 12px; color: #666; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h2 style="margin: 0; color: #212322;">New Contact Form Submission</h2>
          </div>
          <div class="content">
            <div class="field">
              <div class="label">Name:</div>
              <div class="value">${name}</div>
            </div>
            <div class="field">
              <div class="label">Email:</div>
              <div class="value"><a href="mailto:${email}">${email}</a></div>
            </div>
            <div class="field">
              <div class="label">Question:</div>
              <div class="value" style="white-space: pre-wrap;">${question}</div>
            </div>
          </div>
          <div class="footer">
            <p>This email was sent from the contact form on sevilvelsha.com</p>
          </div>
        </div>
      </body>
      </html>
    `;

    // Send email using Resend
    const { data, error } = await resend.emails.send({
      from: 'Sevil Velsha Contact Form <onboarding@resend.dev>',
      to: 'devteam2199@gmail.com',
      reply_to: email,
      subject: `Contact Form: Message from ${name}`,
      html: htmlContent,
      text: `Name: ${name}\nEmail: ${email}\n\nQuestion:\n${question}`
    });

    if (error) {
      console.error('Resend error details:', JSON.stringify(error, null, 2));
      return res.status(500).json({
        success: false,
        error: error.message || 'Failed to send email. Please try again later.'
      });
    }

    console.log('Email sent successfully:', data.id);

    return res.status(200).json({
      success: true,
      message: 'Email sent successfully'
    });

  } catch (error) {
    console.error('Error sending email:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to send email. Please try again later.'
    });
  }
});

// Simple rate limiter for /api/apply
const applyRateLimit = new Map();
const APPLY_RATE_MAX = 3;
const APPLY_RATE_WINDOW = 15 * 60 * 1000;
function checkApplyRateLimit(ip) {
  const now = Date.now();
  const record = applyRateLimit.get(ip);
  if (!record || now - record.windowStart > APPLY_RATE_WINDOW) {
    applyRateLimit.set(ip, { count: 1, windowStart: now });
    return true;
  }
  if (record.count >= APPLY_RATE_MAX) return false;
  record.count += 1;
  return true;
}

// Apply form endpoint
app.post('/api/apply', async (req, res) => {
  try {
    const ip = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.socket?.remoteAddress || 'unknown';
    if (!checkApplyRateLimit(ip)) {
      return res.status(429).json({ success: false, error: 'Too many submissions. Please wait a few minutes and try again.' });
    }

    const { fullName, email, currentRole, highStakes, whyNow, utm_source = '', utm_medium = '', utm_campaign = '' } = req.body;

    if (!fullName || !email || !currentRole || !highStakes || !whyNow) {
      return res.status(400).json({ success: false, error: 'Missing required fields' });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ success: false, error: 'Invalid email format' });
    }

    const timestamp = new Date().toLocaleString('en-US', {
      timeZone: 'UTC', weekday: 'short', year: 'numeric', month: 'short',
      day: 'numeric', hour: '2-digit', minute: '2-digit', timeZoneName: 'short',
    });

    const { data, error } = await resend.emails.send({
      from: 'Sevil Velsha <onboarding@resend.dev>',
      to: 'devteam2199@gmail.com',
      reply_to: email,
      subject: `New Application from ${fullName} — Executive Voice Intensive`,
      html: `<p><strong>Submitted:</strong> ${timestamp}</p><p><strong>Name:</strong> ${fullName}</p><p><strong>Email:</strong> ${email}</p><p><strong>Role:</strong> ${currentRole}</p><p><strong>Situation:</strong> ${highStakes}</p><p><strong>Why Now:</strong> ${whyNow}</p>${utm_source || utm_medium || utm_campaign ? `<p><strong>UTM:</strong> source=${utm_source} medium=${utm_medium} campaign=${utm_campaign}</p>` : ''}`,
      text: `New Application — ${timestamp}\n\nName: ${fullName}\nEmail: ${email}\nRole: ${currentRole}\nSituation: ${highStakes}\nWhy Now: ${whyNow}${utm_source || utm_medium || utm_campaign ? `\n\nUTM: source=${utm_source} medium=${utm_medium} campaign=${utm_campaign}` : ''}`,
    });

    if (error) {
      console.error('Resend error:', error);
      return res.status(500).json({ success: false, error: error.message });
    }

    return res.status(200).json({ success: true, id: data.id });
  } catch (err) {
    console.error('Error in /api/apply:', err);
    return res.status(500).json({ success: false, error: 'Failed to send email.' });
  }
});

// Global JSON error handler (catches Express 5 async errors)
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ success: false, error: err.message || 'Internal server error' });
});

// Start server
app.listen(PORT, () => {
  console.log(`✅ Server is running on http://localhost:${PORT}`);
  console.log(`📧 Contact form endpoint: http://localhost:${PORT}/api/contact`);
  console.log(`📝 Apply form endpoint: http://localhost:${PORT}/api/apply`);
  console.log(`📮 Email will be sent to:sevilvelsha@gmail.com `);
});
