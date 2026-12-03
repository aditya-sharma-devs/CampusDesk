/**
 * Email Service for CampusDesk (Thapar Institute of Engineering & Technology)
 * Handles transactional emails:
 * - Welcome emails on new user registration
 * - Student-only alerts when faculty cancels/reschedules a class
 * - Faculty notification emails when Admin approves/updates a room booking
 * Supports Resend, Brevo, SendGrid, and Nodemailer (SMTP/Gmail).
 */

const nodemailer = require('nodemailer');

const getPortalUrl = () => process.env.CLIENT_URL || 'http://localhost:3000';

/**
 * Generate responsive HTML template for CampusDesk Welcome Email
 */
function getWelcomeEmailHtml({ name, email, role, batch }) {
  const roleDisplay = role === 'FACULTY_ORGANISATION' ? 'Faculty / Organisation' : 'Student';
  const batchDisplay = role === 'STUDENT' ? (batch ? `Batch ${batch}` : 'Assigned Batch') : 'Academic Department';
  const portalUrl = getPortalUrl();

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Welcome to CampusDesk</title>
</head>
<body style="margin:0;padding:0;background-color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1e293b;">
  <div style="width:100%;background-color:#f8fafc;padding:36px 14px;">
    <div style="max-width:580px;margin:0 auto;background-color:#ffffff;border-radius:24px;overflow:hidden;border:1px solid #e2e8f0;">
      <div style="background:linear-gradient(135deg,#253fea 0%,#4f46e5 100%);padding:34px 28px;text-align:center;color:#ffffff;">
        <h1 style="margin:0 0 6px 0;font-size:24px;font-weight:900;letter-spacing:-0.5px;">Thapar CampusDesk</h1>
        <p style="margin:0;font-size:13px;color:#e0e9fe;font-weight:600;">Thapar Institute of Engineering &amp; Technology</p>
      </div>
      <div style="padding:32px 28px;">
        <div style="font-size:18px;font-weight:800;color:#0f172a;margin-bottom:12px;">Welcome aboard, ${name}!</div>
        <p style="font-size:14px;line-height:1.65;color:#475569;margin:0 0 22px 0;">
          Your institutional <strong>CampusDesk</strong> account has been created and is ready to use across TIET classrooms, schedules, bookings, and notifications.
        </p>
        <div style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:16px;padding:16px 20px;margin-bottom:24px;">
          <table width="100%" cellpadding="6" cellspacing="0" style="font-size:13px;">
            <tr><td style="color:#64748b;font-weight:600;" width="42%">Registered Email:</td><td style="color:#0f172a;font-weight:700;">${email}</td></tr>
            <tr><td style="color:#64748b;font-weight:600;">Account Role:</td><td style="color:#0f172a;font-weight:700;">${roleDisplay}</td></tr>
            <tr><td style="color:#64748b;font-weight:600;">Batch / Desk:</td><td style="color:#0f172a;font-weight:700;">${batchDisplay}</td></tr>
          </table>
        </div>
        <p style="font-size:13.5px;line-height:1.6;color:#475569;margin:0 0 26px 0;">
          ${role === 'STUDENT'
            ? 'Explore your batch timetable with automatic 15-minute class alerts and receive instant updates if a faculty member cancels or reschedules a session.'
            : 'Check open lecture halls across T, LT, F, E, L, and LP blocks, reserve rooms for events, manage your password-gated weekly classes, and ping batches.'}
        </p>
        <div style="text-align:center;">
          <a href="${portalUrl}" style="display:inline-block;background:linear-gradient(135deg,#253fea 0%,#4f46e5 100%);color:#ffffff;text-decoration:none;font-size:14px;font-weight:800;padding:13px 28px;border-radius:14px;">Open CampusDesk Dashboard →</a>
        </div>
      </div>
      <div style="background-color:#f8fafc;padding:20px 28px;border-top:1px solid #e2e8f0;text-align:center;font-size:11px;color:#94a3b8;">
        Thapar Institute of Engineering &amp; Technology, Patiala • Automated System Notification
      </div>
    </div>
  </div>
</body>
</html>
  `;
}

/**
 * Generate HTML template for student-only class cancellation email
 */
function getClassCancelledStudentHtml({
  studentName,
  batch,
  subject,
  subjectCode,
  classroom,
  day,
  slotLabel,
  facultyName,
  message
}) {
  const portalUrl = getPortalUrl();
  return `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><title>Class Cancelled Notice</title></head>
<body style="margin:0;padding:0;background-color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1e293b;">
  <div style="width:100%;background-color:#f8fafc;padding:32px 14px;">
    <div style="max-width:580px;margin:0 auto;background-color:#ffffff;border-radius:22px;overflow:hidden;border:1px solid #fecdd3;">
      <div style="background:linear-gradient(135deg,#e11d48 0%,#be123c 100%);padding:28px;text-align:center;color:#ffffff;">
        <h1 style="margin:0 0 6px 0;font-size:21px;font-weight:900;">Class Cancelled (This Week)</h1>
        <p style="margin:0;font-size:12px;color:#ffe4e6;font-weight:600;">Batch ${batch} • CampusDesk Student Notice</p>
      </div>
      <div style="padding:28px;">
        <p style="font-size:15px;font-weight:700;color:#0f172a;margin:0 0 10px 0;">Hello ${studentName || 'Student'},</p>
        <p style="font-size:13.5px;line-height:1.6;color:#475569;margin:0 0 18px 0;">${message}</p>
        <div style="background-color:#fff1f2;border:1px solid #fecdd3;border-radius:14px;padding:14px 18px;margin-bottom:22px;font-size:13px;">
          <div><strong>Subject:</strong> ${subject || 'Scheduled Lecture'}${subjectCode ? ` (${subjectCode})` : ''}</div>
          <div style="margin-top:6px;"><strong>Room Freed:</strong> ${classroom || 'Campus Hall'} • ${day || ''} ${slotLabel ? `(${slotLabel})` : ''}</div>
          <div style="margin-top:6px;"><strong>Instructor:</strong> ${facultyName || 'Faculty Member'}</div>
        </div>
        <div style="text-align:center;">
          <a href="${portalUrl}/student-dashboard" style="display:inline-block;background:#0f172a;color:#ffffff;text-decoration:none;font-size:13px;font-weight:800;padding:12px 24px;border-radius:12px;">View Updated Timetable →</a>
        </div>
      </div>
    </div>
  </div>
</body>
</html>
  `;
}

/**
 * Generate HTML template for Faculty when Admin approves/rejects a booking
 */
function getBookingStatusEmailHtml({
  facultyName,
  bookingId,
  roomNumber,
  block,
  day,
  slotLabel,
  description,
  category,
  status,
  adminRemarks,
  processedByName
}) {
  const isApproved = status === 'APPROVED';
  const portalUrl = getPortalUrl();
  const headerGrad = isApproved
    ? 'linear-gradient(135deg,#059669 0%,#0d9488 100%)'
    : 'linear-gradient(135deg,#e11d48 0%,#be123c 100%)';

  return `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><title>Booking Request ${status}</title></head>
<body style="margin:0;padding:0;background-color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1e293b;">
  <div style="width:100%;background-color:#f8fafc;padding:32px 14px;">
    <div style="max-width:580px;margin:0 auto;background-color:#ffffff;border-radius:22px;overflow:hidden;border:1px solid #e2e8f0;">
      <div style="background:${headerGrad};padding:28px;text-align:center;color:#ffffff;">
        <h1 style="margin:0 0 6px 0;font-size:21px;font-weight:900;">Classroom Booking ${isApproved ? 'Approved' : 'Updated'}</h1>
        <p style="margin:0;font-size:12px;opacity:0.9;font-weight:600;">Request ID: ${bookingId} • ${roomNumber} (${block})</p>
      </div>
      <div style="padding:28px;">
        <p style="font-size:15px;font-weight:700;color:#0f172a;margin:0 0 10px 0;">Hello ${facultyName || 'Faculty Member'},</p>
        <p style="font-size:13.5px;line-height:1.6;color:#475569;margin:0 0 18px 0;">
          Your reservation request for classroom <strong>${roomNumber}</strong> has been marked <strong>${status}</strong> by ${processedByName || 'Campus Administration'}.
        </p>
        <div style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:14px;padding:14px 18px;margin-bottom:22px;font-size:13px;">
          <div><strong>Venue:</strong> ${roomNumber} (${block})</div>
          <div style="margin-top:6px;"><strong>Schedule:</strong> ${day} • ${slotLabel}</div>
          <div style="margin-top:6px;"><strong>Purpose (${category}):</strong> ${description}</div>
          ${adminRemarks ? `<div style="margin-top:6px;"><strong>Admin Remarks:</strong> ${adminRemarks}</div>` : ''}
        </div>
        <div style="text-align:center;">
          <a href="${portalUrl}/dashboard" style="display:inline-block;background:#253fea;color:#ffffff;text-decoration:none;font-size:13px;font-weight:800;padding:12px 24px;border-radius:12px;">Open My Bookings →</a>
        </div>
      </div>
    </div>
  </div>
</body>
</html>
  `;
}

async function sendViaResend({ to, subject, html }) {
  const apiKey = process.env.RESEND_API_KEY;
  const fromEmail = process.env.EMAIL_FROM || 'CampusDesk <onboarding@resend.dev>';

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ from: fromEmail, to: [to], subject, html })
  });

  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Resend API failed');
  return { provider: 'Resend', id: data.id };
}

async function sendViaBrevo({ to, name, subject, html }) {
  const apiKey = process.env.BREVO_API_KEY;
  const fromEmail = process.env.EMAIL_FROM || 'admin@thapar.edu';

  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': apiKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sender: { name: 'CampusDesk TIET', email: fromEmail },
      to: [{ email: to, name: name || to }],
      subject,
      htmlContent: html
    })
  });

  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Brevo API failed');
  return { provider: 'Brevo', id: data.messageId };
}

async function sendViaSendGrid({ to, subject, html }) {
  const apiKey = process.env.SENDGRID_API_KEY;
  const fromEmail = process.env.EMAIL_FROM || 'campusdesk@thapar.edu';

  const response = await fetch('https://api.sendgrid.com/v3/mail/send', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      personalizations: [{ to: [{ email: to }] }],
      from: { email: fromEmail, name: 'CampusDesk TIET' },
      subject,
      content: [{ type: 'text/html', value: html }]
    })
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`SendGrid API error: ${errText}`);
  }
  return { provider: 'SendGrid' };
}

async function sendViaNodemailer({ to, subject, html }) {
  const host = (process.env.SMTP_HOST || 'smtp.gmail.com').trim();
  const port = parseInt(process.env.SMTP_PORT || '587', 10);
  const user = (process.env.SMTP_USER || process.env.EMAIL_USER || process.env.MAIL_USER || '').trim();
  const rawPass = process.env.SMTP_PASS || process.env.EMAIL_PASS || process.env.MAIL_PASS || '';
  const pass = host.toLowerCase().includes('gmail')
    ? String(rawPass).replace(/\s+/g, '')
    : String(rawPass);
  const from = process.env.EMAIL_FROM || `"CampusDesk TIET" <${user}>`;

  if (!user || !pass) throw new Error('SMTP user or password not configured');

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass }
  });

  const info = await transporter.sendMail({ from, to, subject, html });
  return { provider: 'Nodemailer/SMTP', id: info.messageId };
}

/**
 * Unified transactional email dispatcher with multi-provider support and safe fallback logging.
 */
async function deliverEmail({ to, name, subject, html, label = 'Email' }) {
  if (!to) return { success: false, message: 'No recipient email address.' };

  try {
    if (process.env.RESEND_API_KEY) {
      const res = await sendViaResend({ to, subject, html });
      console.log(`✉️ [Email Service] ${label} sent to ${to} via Resend (${res.id})`);
      return { success: true, ...res };
    }

    if (process.env.BREVO_API_KEY) {
      const res = await sendViaBrevo({ to, name, subject, html });
      console.log(`✉️ [Email Service] ${label} sent to ${to} via Brevo (${res.id})`);
      return { success: true, ...res };
    }

    if (process.env.SENDGRID_API_KEY) {
      const res = await sendViaSendGrid({ to, subject, html });
      console.log(`✉️ [Email Service] ${label} sent to ${to} via SendGrid`);
      return { success: true, ...res };
    }

    if (
      (process.env.SMTP_USER || process.env.EMAIL_USER || process.env.MAIL_USER) &&
      (process.env.SMTP_PASS || process.env.EMAIL_PASS || process.env.MAIL_PASS)
    ) {
      const res = await sendViaNodemailer({ to, subject, html });
      console.log(`✉️ [Email Service] ${label} sent to ${to} via SMTP (${res.id})`);
      return { success: true, ...res };
    }

    console.log(`📬 [Email Service - Simulated] ${label} queued for: ${to} | Subject: ${subject}`);
    return {
      success: true,
      simulated: true,
      message: 'Configure RESEND_API_KEY or SMTP_USER/SMTP_PASS in code/server/.env for live inbox delivery.'
    };
  } catch (error) {
    console.warn(`⚠️ [Email Service] Failed to send ${label} to ${to}:`, error.message);
    return { success: false, error: error.message };
  }
}

exports.sendWelcomeEmail = async ({ to, name, role, batch }) => {
  const subject = `Welcome to CampusDesk, ${name}! | Thapar Institute of Engineering & Technology`;
  const html = getWelcomeEmailHtml({ name, email: to, role, batch });
  return deliverEmail({ to, name, subject, html, label: 'Welcome Email' });
};

exports.sendClassCancelledEmailToStudent = async (params) => {
  const subject = `Class Cancelled: ${params.subject || 'Lecture'} (${params.batch}) • CampusDesk`;
  const html = getClassCancelledStudentHtml(params);
  return deliverEmail({
    to: params.to,
    name: params.studentName,
    subject,
    html,
    label: 'Student Cancellation Alert'
  });
};

exports.sendBookingStatusEmail = async (params) => {
  const subject = `Classroom Booking ${params.status}: ${params.roomNumber} (${params.bookingId}) • CampusDesk`;
  const html = getBookingStatusEmailHtml(params);
  return deliverEmail({
    to: params.to,
    name: params.facultyName,
    subject,
    html,
    label: `Booking ${params.status} Notice`
  });
};
