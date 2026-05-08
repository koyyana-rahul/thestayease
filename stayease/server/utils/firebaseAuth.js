const fs = require("fs");
const path = require("path");
const admin = require("firebase-admin");

function normalizePhone(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 11 && digits.startsWith("0"))
    return `+91${digits.slice(1)}`;
  if (digits.length === 12 && digits.startsWith("91")) return `+${digits}`;
  if (String(phone).startsWith("+")) return String(phone).trim();
  return `+${digits}`;
}

function initFirebaseAdmin() {
  if (admin.apps.length) return admin;

  const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  const serviceAccountPath = process.env.FIREBASE_SERVICE_ACCOUNT_KEY_PATH;

  if (serviceAccountJson) {
    const parsed = JSON.parse(serviceAccountJson);
    admin.initializeApp({ credential: admin.credential.cert(parsed) });
    return admin;
  }

  if (serviceAccountPath) {
    const candidatePaths = [
      path.isAbsolute(serviceAccountPath)
        ? serviceAccountPath
        : path.resolve(process.cwd(), serviceAccountPath),
      path.resolve(__dirname, "..", serviceAccountPath),
    ];

    const existingPath = candidatePaths.find((p) => fs.existsSync(p));
    if (existingPath) {
      const content = fs.readFileSync(existingPath, "utf8");
      const parsed = JSON.parse(content);
      admin.initializeApp({ credential: admin.credential.cert(parsed) });
      return admin;
    }
  }

  // Fallback to default credentials if available in environment/runtime
  admin.initializeApp();
  return admin;
}

async function verifyFirebasePhoneIdToken(idToken, expectedPhone) {
  if (!idToken) throw new Error("Firebase idToken is required");

  const decoded = await initFirebaseAdmin().auth().verifyIdToken(idToken, true);

  if (!decoded || !decoded.phone_number) {
    throw new Error("Invalid Firebase phone token: phone number not present");
  }

  const expected = normalizePhone(expectedPhone);
  const actual = normalizePhone(decoded.phone_number);

  if (expected && actual && expected !== actual) {
    throw new Error("Firebase token phone does not match requested phone");
  }

  return decoded;
}

module.exports = {
  verifyFirebasePhoneIdToken,
  normalizePhone,
};
