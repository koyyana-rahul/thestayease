const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const User = require("../models/User");
const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/apiError");
const { sendEmail } = require("../utils/email");
const { verifyFirebasePhoneIdToken } = require("../utils/firebaseAuth");
const { uploadImage } = require("../utils/cloudinary");

const OTP_EXPIRY_MS = 5 * 60 * 1000;

function normalizeEmail(email) {
  return String(email || "")
    .trim()
    .toLowerCase();
}

function normalizePhone(phone) {
  return String(phone || "").trim();
}

exports.getProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.userId).select(
    "-passwordHash -otpCode -emailVerifyTokenHash -passwordResetTokenHash -refreshTokens",
  );
  if (!user) throw new ApiError("Account no longer exists", 404);
  return res.status(200).json({ success: true, user });
});

exports.updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.userId);
  if (!user) throw new ApiError("Account no longer exists", 404);

  const { name, notificationPrefs } = req.body;
  if (name) user.name = name;
  if (notificationPrefs && typeof notificationPrefs === "object") {
    user.notificationPrefs = {
      ...user.notificationPrefs.toObject?.(),
      ...notificationPrefs,
    };
  }

  await user.save();
  return res.status(200).json({
    success: true,
    message: "Profile updated",
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      avatar: user.avatar,
    },
  });
});

exports.uploadAvatar = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError("Validation failed", 400, [
      { field: "avatar", message: "Avatar file is required" },
    ]);
  }

  const user = await User.findById(req.user.userId);
  if (!user) throw new ApiError("Account no longer exists", 404);

  const { url, publicId } = await uploadImage(req.file.buffer, {
    mimeType: req.file.detectedMime || req.file.mimetype,
    folder: `stayease/avatars/${user._id}`,
    format: "webp",
    quality: "auto",
    transformation: [
      { width: 400, height: 400, crop: "thumb", gravity: "face" },
    ],
  });
  user.avatar = url;
  user.avatarPublicId = publicId;
  await user.save();

  return res
    .status(200)
    .json({ success: true, message: "Avatar uploaded", avatar: url });
});

exports.changeEmail = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const normalizedEmail = normalizeEmail(email);
  const user = await User.findById(req.user.userId);
  if (!user) throw new ApiError("Account no longer exists", 404);

  const duplicate = await User.findOne({
    email: normalizedEmail,
    _id: { $ne: user._id },
  });
  if (duplicate) {
    throw new ApiError("Validation failed", 409, [
      { field: "email", message: "Email already in use" },
    ]);
  }

  const token = user.generateEmailVerifyToken();
  user.pendingEmail = normalizedEmail;
  user.isEmailVerified = false;
  await user.save();

  await sendEmail({
    to: normalizedEmail,
    subject: "Verify your new StayEase email",
    text: `${process.env.API_BASE_URL || `http://localhost:${process.env.PORT || 5000}`}/api/users/verify-new-email/${token}`,
  });

  return res
    .status(200)
    .json({ success: true, message: "Verification link sent to new email" });
});

exports.verifyNewEmail = asyncHandler(async (req, res) => {
  const { token } = req.params;
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  const user = await User.findById(req.user.userId).select(
    "+emailVerifyTokenHash",
  );
  if (!user) throw new ApiError("Account no longer exists", 404);

  if (!user.pendingEmail) {
    throw new ApiError("Validation failed", 400, [
      { field: "token", message: "No pending email change found" },
    ]);
  }

  if (
    user.emailVerifyTokenHash !== tokenHash ||
    !user.emailVerifyTokenExpiry ||
    user.emailVerifyTokenExpiry < new Date()
  ) {
    throw new ApiError("Validation failed", 400, [
      { field: "token", message: "Invalid or expired token" },
    ]);
  }

  user.email = user.pendingEmail;
  user.pendingEmail = null;
  user.isEmailVerified = true;
  user.emailVerifyTokenHash = null;
  user.emailVerifyTokenExpiry = null;
  await user.save();

  return res
    .status(200)
    .json({ success: true, message: "Email changed and verified" });
});

exports.changePhone = asyncHandler(async (req, res) => {
  const { phone } = req.body;
  const normalizedPhone = normalizePhone(phone);
  const user = await User.findById(req.user.userId);
  if (!user) throw new ApiError("Account no longer exists", 404);

  const duplicate = await User.findOne({
    phone: normalizedPhone,
    _id: { $ne: user._id },
  });
  if (duplicate) {
    throw new ApiError("Validation failed", 409, [
      { field: "phone", message: "Phone already in use" },
    ]);
  }

  const otp = String(Math.floor(100000 + Math.random() * 900000));
  user.pendingPhone = normalizedPhone;
  user.otpCode = await bcrypt.hash(otp, 12);
  user.otpExpiry = new Date(Date.now() + OTP_EXPIRY_MS);
  user.lastOtpSentAt = new Date();
  await user.save();

  await sendEmail({
    to: user.email,
    subject: "StayEase phone change verification code",
    text: `Your StayEase phone change OTP is ${otp}. If using Firebase phone auth, verify the new phone in app and submit Firebase idToken to /api/users/verify-new-phone.`,
  });

  return res.status(200).json({
    success: true,
    message:
      "OTP sent to email. For SMS OTP, use Firebase phone auth and verify using idToken.",
  });
});

exports.verifyNewPhone = asyncHandler(async (req, res) => {
  const { otp, idToken } = req.body;
  const user = await User.findById(req.user.userId).select("+otpCode");
  if (!user) throw new ApiError("Account no longer exists", 404);

  if (!user.pendingPhone) {
    throw new ApiError("Validation failed", 400, [
      { field: "otp", message: "No pending phone change found" },
    ]);
  }

  if (idToken) {
    await verifyFirebasePhoneIdToken(idToken, user.pendingPhone);

    user.phone = user.pendingPhone;
    user.pendingPhone = null;
    user.isPhoneVerified = true;
    user.otpCode = null;
    user.otpExpiry = null;
    await user.save();

    return res
      .status(200)
      .json({ success: true, message: "Phone changed and verified via Firebase" });
  }

  if (!user.otpCode || !user.otpExpiry || user.otpExpiry < new Date()) {
    throw new ApiError("Validation failed", 400, [
      { field: "otp", message: "OTP expired" },
    ]);
  }

  const matches = await bcrypt.compare(String(otp), user.otpCode);
  if (!matches) {
    throw new ApiError("Validation failed", 400, [
      { field: "otp", message: "Invalid OTP" },
    ]);
  }

  user.phone = user.pendingPhone;
  user.pendingPhone = null;
  user.isPhoneVerified = true;
  user.otpCode = null;
  user.otpExpiry = null;
  await user.save();

  return res
    .status(200)
    .json({ success: true, message: "Phone changed and verified" });
});

exports.updateFcmToken = asyncHandler(async (req, res) => {
  const { fcmToken } = req.body;
  const user = await User.findById(req.user.userId);
  if (!user) throw new ApiError("Account no longer exists", 404);

  user.fcmToken = fcmToken || "";
  await user.save();

  return res.status(200).json({ success: true, message: "FCM token updated" });
});

exports.listSessions = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.userId).select("+refreshTokens");
  if (!user) throw new ApiError("Account no longer exists", 404);

  const currentToken = req.headers["x-session-token"] || req.query.currentToken;

  const sessions = user.refreshTokens
    .map((session) => ({
      tokenId: session._id,
      device: session.device || "unknown",
      ip: session.ip || "unknown",
      lastActive: session.createdAt,
      isCurrent: currentToken ? session.token === currentToken : false,
    }))
    .sort((a, b) => new Date(b.lastActive) - new Date(a.lastActive));

  return res.status(200).json({ success: true, sessions });
});

exports.logoutSession = asyncHandler(async (req, res) => {
  const { tokenId } = req.params;
  const user = await User.findById(req.user.userId).select("+refreshTokens");
  if (!user) throw new ApiError("Account no longer exists", 404);

  const before = user.refreshTokens.length;
  user.refreshTokens = user.refreshTokens.filter(
    (session) => String(session._id) !== String(tokenId),
  );

  if (user.refreshTokens.length === before) {
    throw new ApiError("Validation failed", 404, [
      { field: "tokenId", message: "Session not found" },
    ]);
  }

  await user.save();
  return res.status(200).json({ success: true, message: "Session logged out" });
});

exports.logoutOtherSessions = asyncHandler(async (req, res) => {
  const { currentRefreshToken } = req.body;
  const user = await User.findById(req.user.userId).select("+refreshTokens");
  if (!user) throw new ApiError("Account no longer exists", 404);

  if (!currentRefreshToken) {
    throw new ApiError("Validation failed", 400, [
      {
        field: "currentRefreshToken",
        message: "Current refresh token is required",
      },
    ]);
  }

  user.refreshTokens = user.refreshTokens.filter(
    (session) => session.token === currentRefreshToken,
  );
  await user.save();

  return res
    .status(200)
    .json({ success: true, message: "Logged out all other devices" });
});

exports.deleteAccount = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.userId);
  if (!user) throw new ApiError("Account no longer exists", 404);

  user.isDeleted = true;
  user.deletedAt = new Date();
  user.scheduledDeleteAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  user.refreshTokens = [];
  await user.save();

  return res
    .status(200)
    .json({ success: true, message: "Account scheduled for deletion" });
});
