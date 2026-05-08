async function sendSms({ phone, message }) {
  // SMS OTP is now handled by Firebase Authentication on the client app.
  // Backend keeps this utility for backward compatibility/logging only.
  console.log(
    `[sms] skipped (Firebase Auth handles OTP) phone=${phone} message=${message}`,
  );
  return {
    skipped: true,
    provider: "firebase-auth-client",
    message:
      "Use Firebase Authentication (signInWithPhoneNumber) on client, then verify idToken on backend.",
  };
}

module.exports = { sendSms };
