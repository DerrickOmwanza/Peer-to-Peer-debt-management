/**
 * OTP delivery — SMTP email + Africa's Talking SMS.
 *
 * Production configuration is supplied only through deployment secrets:
 *   Email: EMAIL_USER, EMAIL_PASSWORD (optionally EMAIL_HOST/PORT/SECURE/FROM)
 *   SMS:   AT_API_KEY, AT_USERNAME, AT_ENVIRONMENT=production|sandbox
 *
 * OTP values are never written to logs. Development may expose a failed
 * delivery only when AUTH_DEV_EXPOSE_CODE=true and NODE_ENV is not production.
 */

const nodemailer = require('nodemailer');

function emailConfigured() {
  const user = process.env.EMAIL_USER || '';
  const pass = process.env.EMAIL_PASSWORD || '';
  return Boolean(user && pass) && !user.includes('your-email');
}

function smsConfigured() {
  return Boolean(process.env.AT_API_KEY && process.env.AT_USERNAME);
}

function exposeDevCode() {
  return process.env.AUTH_DEV_EXPOSE_CODE === 'true' && process.env.NODE_ENV !== 'production';
}

let transporter = null;
function getTransporter() {
  if (!transporter) {
    const port = Number(process.env.EMAIL_PORT || 587);
    transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST || 'smtp.gmail.com',
      port,
      secure: process.env.EMAIL_SECURE === 'true' || port === 465,
      auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASSWORD },
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 10000,
    });
  }
  return transporter;
}

async function sendCodeEmail(identity, code) {
  if (!emailConfigured()) return { sent: false, reason: 'email-not-configured' };
  try {
    const result = await getTransporter().sendMail({
      from: process.env.EMAIL_FROM || `"Amani" <${process.env.EMAIL_USER}>`,
      to: identity,
      subject: 'Your Amani verification code',
      text: `Your Amani verification code is ${code}. It expires in 10 minutes. If you did not request it, ignore this email.`,
      html: `<p>Your <strong>Amani</strong> verification code is</p>
        <p style="font-size:28px;font-weight:600;letter-spacing:6px">${code}</p>
        <p style="color:#6B7280">It expires in 10 minutes. If you didn't request it, ignore this email.</p>`,
    });
    if (!result.accepted?.length || result.rejected?.length) {
      return { sent: false, reason: 'email-rejected' };
    }
    console.info('[OTP] Email delivery accepted by SMTP');
    return { sent: true };
  } catch (err) {
    console.error('[OTP] Email delivery failed:', err.message);
    return { sent: false, reason: 'email-send-failed' };
  }
}

function smsApiUrl() {
  const environment = (process.env.AT_ENVIRONMENT || 'sandbox').toLowerCase();
  if (environment !== 'sandbox' && environment !== 'production') {
    throw new Error('AT_ENVIRONMENT must be sandbox or production');
  }
  const host = environment === 'production' ? 'api.africastalking.com' : 'api.sandbox.africastalking.com';
  return `https://${host}/version1/messaging`;
}

async function sendCodeSms(identity, code) {
  if (!smsConfigured()) return { sent: false, reason: 'sms-not-configured' };
  try {
    const body = new URLSearchParams({
      username: process.env.AT_USERNAME,
      to: identity,
      message: `Your Amani verification code is ${code}. It expires in 10 minutes.`,
      ...(process.env.AT_SENDER_ID ? { from: process.env.AT_SENDER_ID } : {}),
    });
    const response = await fetch(smsApiUrl(), {
      method: 'POST',
      headers: {
        apiKey: process.env.AT_API_KEY,
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json',
      },
      body,
      // A stalled provider call must fail fast (→ email fallback), not hang
      // until the serverless function is killed.
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error(`Africa's Talking responded ${response.status}`);

    const payload = await response.json();
    const recipients = payload.SMSMessageData?.Recipients || [];
    const recipient = recipients.find((item) => item.number === identity) || recipients[0];
    const statusCode = Number(recipient?.statusCode);
    if (!recipient || ![100, 101, 102, 200].includes(statusCode)) {
      console.error('[OTP] SMS provider did not accept delivery', {
        statusCode: Number.isFinite(statusCode) ? statusCode : 'unknown',
      });
      return { sent: false, reason: 'sms-rejected' };
    }
    console.info('[OTP] SMS delivery accepted by Africa\'s Talking');
    return { sent: true };
  } catch (err) {
    console.error('[OTP] SMS delivery failed:', err.message);
    return { sent: false, reason: 'sms-send-failed' };
  }
}

async function deliverCode(method, identity, code) {
  const result = method === 'phone'
    ? await sendCodeSms(identity, code)
    : await sendCodeEmail(identity, code);
  return { ...result, devCode: exposeDevCode() && !result.sent ? code : undefined };
}

async function sendVerificationEmail(identity, link) {
  if (!emailConfigured()) return false;
  try {
    const result = await getTransporter().sendMail({
      from: process.env.EMAIL_FROM || `"Amani" <${process.env.EMAIL_USER}>`,
      to: identity,
      subject: 'Verify your Amani email',
      text: `Welcome to Amani. Verify your email: ${link} (valid 7 days). Your phone is already verified — you can sign in now and verify this email later.`,
      html: `<p>Welcome to <strong>Amani</strong>.</p>
        <p>Your phone number is verified. Confirm this email whenever it suits you:</p>
        <p><a href="${link}" style="display:inline-block;padding:12px 22px;border-radius:99px;background:#5ED6C1;color:#06211C;font-weight:600;text-decoration:none">Verify my email</a></p>
        <p style="color:#6B7280">Link valid 7 days. If you didn't create an Amani account, ignore this email.</p>`,
    });
    return Boolean(result.accepted?.length && !result.rejected?.length);
  } catch (err) {
    console.error('[OTP] Verification email delivery failed:', err.message);
    return false;
  }
}

module.exports = {
  deliverCode,
  sendVerificationEmail,
  emailConfigured,
  smsConfigured,
  exposeDevCode,
  smsApiUrl,
};
