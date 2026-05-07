async function sendEmail({ to, subject, html, text }) {
  if (!process.env.SENDGRID_API_KEY) {
    console.log(`[email] to=${to} subject=${subject}`);
    return { skipped: true };
  }

  // Swap in @sendgrid/mail later if/when the project is connected to a real account.
  console.log(`[email] sendgrid configured for ${to} subject=${subject}`);
  return { sent: true };
}

module.exports = { sendEmail };
