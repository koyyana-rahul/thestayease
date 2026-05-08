const { Resend } = require("resend");

async function sendEmail({ to, subject, html, text }) {
  if (!process.env.RESEND_API_KEY) {
    console.log(`[email] to=${to} subject=${subject}`);
    return { skipped: true };
  }

  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const payload = {
      from: process.env.FROM_EMAIL || "onboarding@resend.dev",
      to: [to],
      subject,
      html: html || undefined,
      text: text || undefined,
    };

    const result = await resend.emails.send(payload);
    console.log(
      `[email] Resend sent for ${to} subject=${subject} id=${result?.data?.id || "n/a"}`,
    );
    return { sent: true, response: result };
  } catch (error) {
    console.error(
      `[email] Resend error:`,
      error && error.message ? error.message : error,
    );
    return {
      sent: false,
      error: error && error.message ? error.message : String(error),
    };
  }
}

module.exports = { sendEmail };
