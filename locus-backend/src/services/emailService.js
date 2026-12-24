const { httpError } = require("../utils/httpError");

const RESEND_URL = "https://api.resend.com/emails";

function codeEmail(code) {
  return `
  <div style="font-family:Arial,sans-serif;background:#1d1d1b;padding:32px;color:#F5F1D1">
    <h1 style="color:#CF928A;margin:0 0 8px">Welcome to Locus</h1>
    <p style="margin:0 0 24px">Escape the ordinary. Here is your verification code:</p>
    <div style="font-size:36px;letter-spacing:12px;font-weight:bold;color:#CF928A">${code}</div>
    <p style="margin:24px 0 0;font-size:13px;opacity:.7">The code expires in 10 minutes. If you did not sign up for Locus, ignore this email.</p>
  </div>`;
}

async function sendVerificationCode(email, code) {
  const key = process.env.RESEND_API_KEY;

  if (!key) {
    if (process.env.NODE_ENV === "production") {
      throw httpError("Email sending is not configured on the server.", 503);
    }
    // Dev fallback
    console.warn(`RESEND_API_KEY is missing. Verification code for ${email}: ${code}`);
    return;
  }

  const res = await fetch(RESEND_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: process.env.RESEND_FROM || "Locus <onboarding@resend.dev>",
      to: [email],
      subject: `${code} is your Locus code`,
      html: codeEmail(code),
      text: `Your Locus verification code is ${code}. It expires in 10 minutes.`,
    }),
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    console.error("Resend error:", res.status, body);
    throw httpError("We could not send the verification email. Try again later.", 502);
  }
}

module.exports = { sendVerificationCode };
