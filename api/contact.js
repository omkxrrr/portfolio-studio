const tls = require('node:tls');

const EMAIL_RE = /^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

function sanitizeHeader(val) {
  return String(val || '').replace(/[\r\n]/g, '').trim();
}

function sendGmailTls({ user, pass, notifyTo, inquiryId, name, email, service, budget, message, timestamp }) {
  return new Promise((resolve, reject) => {
    const socket = tls.connect(465, 'smtp.gmail.com', { servername: 'smtp.gmail.com' });
    socket.setTimeout(10000);

    let buffer = '';
    const steps = [
      { expect: '220', send: 'EHLO localhost' },
      { expect: '250', send: 'AUTH LOGIN' },
      { expect: '334', send: Buffer.from(user).toString('base64') },
      { expect: '334', send: Buffer.from(pass).toString('base64') },
      { expect: '235', send: `MAIL FROM:<${sanitizeHeader(user)}>` },
      { expect: '250', send: `RCPT TO:<${sanitizeHeader(notifyTo)}>` },
      { expect: '250', send: 'DATA' },
      {
        expect: '354',
        send:
          `From: Portfolio Studio <${sanitizeHeader(user)}>\r\n` +
          `To: <${sanitizeHeader(notifyTo)}>\r\n` +
          `Reply-To: ${sanitizeHeader(name)} <${sanitizeHeader(email)}>\r\n` +
          `Subject: New Portfolio Inquiry [${inquiryId}] from ${sanitizeHeader(name)}\r\n` +
          `Content-Type: text/plain; charset=UTF-8\r\n\r\n` +
          `Reference ID: ${inquiryId}\r\n` +
          `Timestamp:    ${timestamp}\r\n` +
          `Name:         ${name}\r\n` +
          `Email:        ${email}\r\n` +
          `Service:      ${service}\r\n` +
          `Budget:       ${budget}\r\n\r\n` +
          `Message:\r\n${String(message).replace(/^\./gm, '..')}\r\n.`,
      },
      { expect: '250', send: 'QUIT' },
    ];

    let stepIdx = 0;

    socket.on('data', (chunk) => {
      buffer += chunk.toString('utf8');
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (line.length >= 4 && line[3] === ' ') {
          const current = steps[stepIdx];
          if (!current) {
            socket.end();
            return resolve();
          }
          if (!line.startsWith(current.expect)) {
            socket.destroy();
            return reject(new Error(`SMTP error: ${line}`));
          }
          socket.write(`${current.send}\r\n`);
          stepIdx += 1;
          if (stepIdx >= steps.length) {
            socket.end();
            return resolve();
          }
        }
      }
    });

    socket.on('timeout', () => {
      socket.destroy();
      reject(new Error('SMTP timeout'));
    });

    socket.on('error', reject);
  });
}

module.exports = async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
  const name = String(body.name || '').trim();
  const email = String(body.email || '').trim();
  const service = String(body.service || 'General').trim();
  const budget = String(body.budget || 'Not specified').trim();
  const message = String(body.message || '').trim();

  if (name.length < 2) {
    return res.status(400).json({ ok: false, error: 'Please enter your full name (at least 2 characters).' });
  }
  if (!EMAIL_RE.test(email)) {
    return res.status(400).json({ ok: false, error: 'Please enter a valid email address.' });
  }
  if (message.length < 15) {
    return res.status(400).json({ ok: false, error: 'Please enter a brief project description (at least 15 characters).' });
  }

  const inquiryId = `INQ-${String(Date.now()).slice(-4)}`;
  const timestamp = new Date().toISOString();

  const smtpUser = (process.env.SMTP_USER || '').trim();
  const smtpPass = (process.env.SMTP_PASS || '').replace(/\s+/g, '').trim();
  const notifyTo = (process.env.NOTIFY_TO || smtpUser || 'omkarmedhe50@gmail.com').trim();

  let emailSent = false;
  let note = 'Inquiry logged. Use WhatsApp button or add SMTP_USER/SMTP_PASS in Vercel env vars for email delivery.';

  if (smtpUser && smtpPass) {
    try {
      await sendGmailTls({
        user: smtpUser,
        pass: smtpPass,
        notifyTo,
        inquiryId,
        name,
        email,
        service,
        budget,
        message,
        timestamp,
      });
      emailSent = true;
      note = `Email notification sent to ${notifyTo}.`;
    } catch (err) {
      note = `Inquiry recorded, but SMTP send failed: ${err.message}`;
    }
  }

  return res.status(201).json({
    ok: true,
    id: inquiryId,
    emailSent,
    timestamp,
    message: note,
  });
};
