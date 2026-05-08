const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/apiError");
const { isStrongPassword } = require("../utils/password");
const { sendEmail } = require("../utils/email");
const { verifyFirebasePhoneIdToken } = require("../utils/firebaseAuth");

const ACCESS_TOKEN_EXPIRES_IN = "15m";
const REFRESH_TOKEN_EXPIRES_IN = "30d";
const OTP_EXPIRY_MS = 5 * 60 * 1000;
const OTP_RESEND_MS = 60 * 1000;
const EMAIL_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_REFRESH_TOKENS = 5;

function buildAccessToken(user) {
  return jwt.sign(
    { userId: user._id.toString(), role: user.role },
    process.env.JWT_SECRET,
    {
      expiresIn: ACCESS_TOKEN_EXPIRES_IN,
    },
  );
}

function buildRefreshToken(user) {
  return jwt.sign(
    { userId: user._id.toString(), role: user.role },
    process.env.JWT_REFRESH_SECRET,
    {
      expiresIn: REFRESH_TOKEN_EXPIRES_IN,
    },
  );
}

function normalizeEmail(email) {
  return String(email || "")
    .trim()
    .toLowerCase();
}

function normalizePhone(phone) {
  return String(phone || "").trim();
}

function signaledLoginAlert(user, ip) {
  return sendEmail({
    to: user.email,
    subject: "Suspicious login attempt detected",
    text: `We detected repeated failed login attempts for your StayEase account from ${ip || "an unknown IP"}.`,
  });
}

async function issueVerificationMessages(user, plainOtp, plainEmailToken) {
  const jobs = [];

  if (plainEmailToken) {
    jobs.push(
      sendEmail({
        to: user.email,
        subject: "Verify your StayEase email",
        text: `Verify your email here: ${process.env.API_BASE_URL || `http://localhost:${process.env.PORT || 5000}`}/api/auth/verify-email/${plainEmailToken}`,
      }),
    );
  }

  if (plainOtp) {
    jobs.push(
      sendEmail({
        to: user.email,
        subject: "StayEase phone verification code",
        text: `Your StayEase phone verification code is ${plainOtp}. If you are using Firebase phone auth in the app, complete verification there and submit Firebase idToken to backend.`,
      }),
    );
  }

  await Promise.allSettled(jobs);
}

exports.register = asyncHandler(async (req, res) => {
  const { name, email, phone, password, role } = req.body;
  const normalizedEmail = normalizeEmail(email);
  const normalizedPhone = normalizePhone(phone);

  const [emailExists, phoneExists] = await Promise.all([
    User.findOne({ email: normalizedEmail }),
    User.findOne({ phone: normalizedPhone }),
  ]);

  if (emailExists) {
    throw new ApiError("Validation failed", 409, [
      { field: "email", message: "Email already in use" },
    ]);
  }

  if (phoneExists) {
    throw new ApiError("Validation failed", 409, [
      { field: "phone", message: "Phone already in use" },
    ]);
  }

  if (!isStrongPassword(password)) {
    throw new ApiError("Validation failed", 400, [
      {
        field: "password",
        message:
          "Password must be 8+ chars with uppercase, number, and special char",
      },
    ]);
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({
    name,
    email: normalizedEmail,
    phone: normalizedPhone,
    passwordHash,
    role: ["tenant", "owner", "admin"].includes(role) ? role : "tenant",
  });

  const emailVerificationToken = user.generateEmailVerifyToken();
  const otp = String(Math.floor(100000 + Math.random() * 900000));
  user.otpCode = await bcrypt.hash(otp, 12);
  user.otpExpiry = new Date(Date.now() + OTP_EXPIRY_MS);
  user.lastOtpSentAt = new Date();
  await user.save();

  await issueVerificationMessages(user, otp, emailVerificationToken);

  return res.status(201).json({
    success: true,
    message: "Verification sent",
    userId: user._id,
  });
});

exports.login = asyncHandler(async (req, res) => {
  const { identifier, email, phone, password } = req.body;
  const lookup = String(identifier || email || phone || "").trim();
  const query = lookup.includes("@")
    ? { email: normalizeEmail(lookup) }
    : { phone: normalizePhone(lookup) };

  const user = await User.findOne(query).select(
    "+passwordHash +refreshTokens +otpCode +emailVerifyTokenHash +passwordResetTokenHash",
  );

  if (!user) {
    throw new ApiError("Validation failed", 401, [
      { field: "identifier", message: "Invalid credentials" },
    ]);
  }

  if (user.isDeleted) {
    throw new ApiError("Account no longer exists", 404);
  }

  if (user.isSuspended) {
    return res.status(403).json({
      success: false,
      message: "Account suspended",
      error: "suspended",
      reason: user.suspendReason || "Account suspended",
    });
  }

  if (user.isLocked()) {
    const unlocksAt = user.lockUntil;
    const remainingMinutes = Math.max(
      1,
      Math.ceil((unlocksAt.getTime() - Date.now()) / 60000),
    );
    return res.status(423).json({
      success: false,
      error: "locked",
      unlocksAt,
      remainingMinutes,
      message: "Account locked due to too many failed attempts",
    });
  }

  const valid = await user.comparePassword(password);
  if (!valid) {
    user.loginAttempts += 1;
    if (user.loginAttempts >= 5) {
      user.lockUntil = new Date(Date.now() + 30 * 60 * 1000);
      user.loginAttempts = 0;
      await user.save();
      await signaledLoginAlert(user, req.ip);
    } else {
      await user.save();
    }

    throw new ApiError("Validation failed", 401, [
      { field: "password", message: "Invalid credentials" },
    ]);
  }

  user.loginAttempts = 0;
  user.lockUntil = null;

  const accessToken = buildAccessToken(user);
  const refreshToken = buildRefreshToken(user);
  const device = req.headers["user-agent"] || "unknown";
  const ip = req.ip || req.connection?.remoteAddress || "unknown";

  user.refreshTokens.push({
    token: refreshToken,
    device,
    ip,
    createdAt: new Date(),
  });
  if (user.refreshTokens.length > MAX_REFRESH_TOKENS) {
    user.refreshTokens = user.refreshTokens.slice(-MAX_REFRESH_TOKENS);
  }

  await user.save();

  return res.status(200).json({
    success: true,
    message: "Login successful",
    accessToken,
    refreshToken,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatar: user.avatar,
    },
  });
});

exports.sendOtp = asyncHandler(async (req, res) => {
  const { phone } = req.body;
  const normalizedPhone = normalizePhone(phone);
  const user = await User.findOne({ phone: normalizedPhone });

  if (!user) {
    throw new ApiError("Validation failed", 404, [
      { field: "phone", message: "Phone not found" },
    ]);
  }

  if (
    user.lastOtpSentAt &&
    Date.now() - user.lastOtpSentAt.getTime() < OTP_RESEND_MS
  ) {
    const resendAfter = Math.ceil(
      (OTP_RESEND_MS - (Date.now() - user.lastOtpSentAt.getTime())) / 1000,
    );
    return res.status(429).json({
      success: false,
      error: "too_soon",
      resendAfter,
      message: "Please wait before requesting another OTP",
    });
  }

  const otp = String(Math.floor(100000 + Math.random() * 900000));
  user.otpCode = await bcrypt.hash(otp, 12);
  user.otpExpiry = new Date(Date.now() + OTP_EXPIRY_MS);
  user.lastOtpSentAt = new Date();
  await user.save();

  await Promise.allSettled([
    sendEmail({
      to: user.email,
      subject: "StayEase OTP Verification",
      text: `Your StayEase verification code is ${otp}. If using Firebase phone auth, complete Firebase OTP flow on client and send Firebase idToken to /api/auth/verify-otp.`,
    }),
  ]);

  return res.status(200).json({
    success: true,
    message:
      "OTP sent to email. For SMS OTP, use Firebase phone auth in client and verify with idToken.",
    resendAfter: 60,
  });
});

exports.verifyOtp = asyncHandler(async (req, res) => {
  const { phone, otp, idToken } = req.body;

  if (idToken) {
    const user = await User.findOne({ phone: normalizePhone(phone) });
    if (!user) {
      throw new ApiError("Validation failed", 404, [
        { field: "phone", message: "Phone not found" },
      ]);
    }

    await verifyFirebasePhoneIdToken(idToken, phone);
    user.isPhoneVerified = true;
    user.otpCode = null;
    user.otpExpiry = null;
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Phone verified via Firebase",
    });
  }

  const user = await User.findOne({ phone: normalizePhone(phone) }).select(
    "+otpCode",
  );

  if (!user || !user.otpCode || !user.otpExpiry) {
    throw new ApiError("Validation failed", 400, [
      { field: "otp", message: "OTP not found" },
    ]);
  }

  if (user.otpExpiry < new Date()) {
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

  user.isPhoneVerified = true;
  user.otpCode = null;
  user.otpExpiry = null;
  await user.save();

  return res.status(200).json({ success: true, message: "Phone verified" });
});

exports.logout = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) {
    throw new ApiError("Validation failed", 400, [
      { field: "refreshToken", message: "Refresh token is required" },
    ]);
  }

  await User.updateOne(
    { "refreshTokens.token": refreshToken },
    { $pull: { refreshTokens: { token: refreshToken } } },
  );

  return res.status(200).json({ success: true, message: "Logged out" });
});

exports.refreshToken = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) {
    throw new ApiError("Validation failed", 400, [
      { field: "refreshToken", message: "Refresh token is required" },
    ]);
  }

  let payload;
  try {
    payload = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
  } catch (error) {
    throw new ApiError("Validation failed", 401, [
      { field: "refreshToken", message: "Invalid refresh token" },
    ]);
  }

  const user = await User.findById(payload.userId).select("+refreshTokens");
  if (!user || user.isDeleted) {
    throw new ApiError("Account no longer exists", 404);
  }

  const tokenExists = user.refreshTokens.some(
    (entry) => entry.token === refreshToken,
  );
  if (!tokenExists) {
    throw new ApiError("Validation failed", 401, [
      { field: "refreshToken", message: "Refresh token revoked" },
    ]);
  }

  user.refreshTokens = user.refreshTokens.filter(
    (entry) => entry.token !== refreshToken,
  );
  const newRefreshToken = buildRefreshToken(user);
  user.refreshTokens.push({
    token: newRefreshToken,
    device: req.headers["user-agent"] || "unknown",
    ip: req.ip || req.connection?.remoteAddress || "unknown",
    createdAt: new Date(),
  });

  if (user.refreshTokens.length > MAX_REFRESH_TOKENS) {
    user.refreshTokens = user.refreshTokens.slice(-MAX_REFRESH_TOKENS);
  }

  await user.save();

  return res.status(200).json({
    success: true,
    accessToken: buildAccessToken(user),
    refreshToken: newRefreshToken,
  });
});

exports.forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const normalizedEmail = normalizeEmail(email);
  const user = await User.findOne({ email: normalizedEmail });

  if (user) {
    const resetToken = user.generatePasswordResetToken();
    await user.save();
    await sendEmail({
      to: normalizedEmail,
      subject: "Reset your StayEase password",
      text: `${process.env.API_BASE_URL || `http://localhost:${process.env.PORT || 5000}`}/api/auth/reset-password/${resetToken}`,
    });
  }

  return res.status(200).json({
    success: true,
    message: "If the email exists, a reset link has been sent",
  });
});

exports.resetPassword = asyncHandler(async (req, res) => {
  const { token } = req.params;
  const { password } = req.body;

  if (!isStrongPassword(password)) {
    throw new ApiError("Validation failed", 400, [
      {
        field: "password",
        message:
          "Password must be 8+ chars with uppercase, number, and special char",
      },
    ]);
  }

  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  const user = await User.findOne({
    passwordResetTokenHash: tokenHash,
    passwordResetTokenExpiry: { $gt: new Date() },
  });

  if (!user) {
    throw new ApiError("Validation failed", 400, [
      { field: "token", message: "Invalid or expired reset token" },
    ]);
  }

  user.passwordHash = await bcrypt.hash(password, 12);
  user.passwordResetTokenHash = null;
  user.passwordResetTokenExpiry = null;
  user.refreshTokens = [];
  await user.save();

  await sendEmail({
    to: user.email,
    subject: "Password changed successfully",
    text: "Your StayEase password was changed successfully.",
  });

  return res
    .status(200)
    .json({ success: true, message: "Password reset successfully" });
});

exports.changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword, refreshToken } = req.body;
  const user = await User.findById(req.user.userId).select(
    "+passwordHash +refreshTokens",
  );

  if (!user) {
    throw new ApiError("Account no longer exists", 404);
  }

  const valid = await user.comparePassword(currentPassword);
  if (!valid) {
    throw new ApiError("Validation failed", 400, [
      { field: "currentPassword", message: "Current password is incorrect" },
    ]);
  }

  if (!isStrongPassword(newPassword)) {
    throw new ApiError("Validation failed", 400, [
      {
        field: "newPassword",
        message:
          "Password must be 8+ chars with uppercase, number, and special char",
      },
    ]);
  }

  user.passwordHash = await bcrypt.hash(newPassword, 12);
  user.refreshTokens = refreshToken
    ? user.refreshTokens.filter((entry) => entry.token === refreshToken)
    : [];
  await user.save();

  return res.status(200).json({ success: true, message: "Password changed" });
});

exports.verifyEmail = asyncHandler(async (req, res) => {
  const { token } = req.params;
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

  const user = await User.findOne({
    emailVerifyTokenHash: tokenHash,
    emailVerifyTokenExpiry: { $gt: new Date() },
  });

  if (!user) {
    throw new ApiError("Validation failed", 400, [
      { field: "token", message: "Invalid or expired token" },
    ]);
  }

  user.isEmailVerified = true;
  user.isVerified = user.role === "owner" ? user.isVerified : true;
  user.emailVerifyTokenHash = null;
  user.emailVerifyTokenExpiry = null;
  await user.save();

  return res.status(200).json({ success: true, message: "Email verified" });
});

exports.me = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.userId).select(
    "-passwordHash -otpCode -emailVerifyTokenHash -passwordResetTokenHash -refreshTokens",
  );
  return res.status(200).json({ success: true, user });
});
