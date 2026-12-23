/**
 * OTP delivery — email (nodemailer) + SMS (Africa's Talking).
 *
 * Each channel activates only when its credentials exist:
 *   email → EMAIL_USER + EMAIL_PASSWORD (real Gmail app password)
 *   sms   → AT_API_KEY + AT_USERNAME (Africa's Talking; sandbox works free
 *           for registered sandbox numbers)
 *
 * When a channel is not configured, the code is logged to the server console.
 * For the PILOT, AUTH_DEV_EXPOSE_CODE=true additionally returns the code in
 * the API response (frontend shows a small "pilot mode" chip) so the whole
 * flow is testable without any provider account. Remove that flag for
 * production.
 */

const nodemailer = require('nodemailer');

const EMAIL_CONFIGURED = (() => {
  const user = process.env.EMAIL_USER || '';
  const pass = process.env.EMAIL_PASSWORD || '';
  return Boolean(user && pass) && !user.includes('your-email');
})();

const SMS_CONFIGURED = Boolean(process.env.AT_API_KEY && process.env.AT_USERNAME);

/**
 * Pilot code exposure — DEVELOPMENT ONLY, by construction.
 * Even if AUTH_DEV_EXPOSE_CODE=true is set in production env vars, this
 * returns false whenever NODE_ENV=production (Vercel production sets it).
 * The on-screen pilot code can therefore never be enabled in production.
 */
function exposeDevCode() {
  return (
    process.env.AUTH_DEV_EXPOSE_CODE === 'true' &&
    process.env.NODE_ENV !== 'production'
  );
}

/* ---------------- Email ---------------- */

let transporter = null;
function getTransporter() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST || 'smtp.gmail.com',
      port: Number(process.env.EMAIL_PORT || 587),
      secure: false,
      auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASSWORD },
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 10000,
    });
  }
  return transporter;
}

async function sendCodeEmail(identity, code) {
  if (!EMAIL_CONFIGURED) {
    console.log(`[OTP] Email not configured — code for ${identity}: ${code}`);
    return { sent: false, reason: 'email-not-configured' };
  }
  try {
    await getTransporter().sendMail({
      from: `"Amani" <${process.env.EMAIL_USER}>`,
      to: identity,
      subject: `Your Amani code: ${code}`,
      text: `Your Amani verification code is ${code}. It expires in 10 minutes.`,
      html: `<p>Your <strong>Amani</strong> verification code is</p>
             <p style="font-size:28px;font-weight:600;letter-spacing:6px">${code}</p>
             <p style="color:#6B7280">It expires in 10 minutes. If you didn't request it, ignore this email.</p>`,
    });
    console.log(`[OTP] Email code sent to ${identity}`);
    return { sent: true };
  } catch (err) {
    console.error(`[OTP] Email send failed for ${identity}:`, err.message);
    console.log(`[OTP] Fallback — code for ${identity}: ${code}`);
    return { sent: false, reason: 'send-failed' };
  }
}

/* ---------------- SMS (Africa's Talking) ---------------- */

async function sendCodeSms(identity, code) {
  if (!SMS_CONFIGURED) {
    console.log(`[OTP] SMS not configured — code for ${identity}: ${code}`);
    return { sent: false, reason: 'sms-not-configured' };
  }
  try {
    const body = new URLSearchParams({
      username: process.env.AT_USERNAME,
      to: identity,
      message: `Your Amani verification code is ${code}. Expires in 10 minutes.`,
      ...(process.env.AT_SENDER_ID ? { from: process.env.AT_SENDER_ID } : {}),
    });
    const res = await fetch('https://api.sandbox.africastalking.com/version1/messaging', {
      method: 'POST',
      headers: {
        apiKey: process.env.AT_API_KEY,
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json',
      },
      body,
    });
    if (!res.ok) throw new Error(`AT responded ${res.status}`);
    console.log(`[OTP] SMS code sent to ${identity}`);
    return { sent: true };
  } catch (err) {
    console.error(`[OTP] SMS send failed for ${identity}:`, err.message);
    console.log(`[OTP] Fallback — code for ${identity}: ${code}`);
    return { sent: false, reason: 'send-failed' };
  }
}

/* ---------------- Dispatch ---------------- */

async function deliverCode(method, identity, code) {
  const result =
    method === 'phone'
      ? await sendCodeSms(identity, code)
      : await sendCodeEmail(identity, code);

  return {
    ...result,
    devCode: exposeDevCode() && !result.sent ? code : undefined,
  };
}

/* ---------------- Email verification link (completable later) ---------------- */

async function sendVerificationEmail(identity, link) {
  if (!EMAIL_CONFIGURED) {
    console.log(`[OTP] Email not configured — verification link for ${identity}: ${link}`);
    return false;
  }
  try {
    await getTransporter().sendMail({
      from: `"Amani" <${process.env.EMAIL_USER}>`,
      to: identity,
      subject: 'Verify your Amani email',
      text: `Welcome to Amani. Verify your email: ${link} (valid 7 days). Your phone is already verified — you can sign in now and verify this email later.`,
      html: `<p>Welcome to <strong>Amani</strong>.</p>
             <p>Your phone number is verified. Confirm this email whenever it suits you:</p>
             <p><a href="${link}" style="display:inline-block;padding:12px 22px;border-radius:99px;background:#5ED6C1;color:#06211C;font-weight:600;text-decoration:none">Verify my email</a></p>
             <p style="color:#6B7280">Link valid 7 days. If you didn't create an Amani account, ignore this email.</p>`,
    });
    console.log(`[OTP] Verification email sent to ${identity}`);
    return true;
  } catch (err) {
    console.error(`[OTP] Verification email failed for ${identity}:`, err.message);
    return false;
  }
}

module.exports = { deliverCode, sendVerificationEmail, EMAIL_CONFIGURED, SMS_CONFIGURED, exposeDevCode };
