async function sendSms({ phone, message }) {
  if (!process.env.MSG91_API_KEY) {
    console.log(`[sms] phone=${phone} message=${message}`);
    return { skipped: true };
  }

  console.log(`[sms] MSG91 configured for ${phone}`);
  return { sent: true };
}

module.exports = { sendSms };
