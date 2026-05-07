const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");

const refreshTokenSchema = new mongoose.Schema(
  {
    token: { type: String, required: true },
    device: { type: String, default: "unknown" },
    ip: { type: String, default: "unknown" },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true },
);

const notificationPrefsSchema = new mongoose.Schema(
  {
    sms: { type: Boolean, default: true },
    email: { type: Boolean, default: true },
    push: { type: Boolean, default: true },
  },
  { _id: false },
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      validate: {
        validator: (v) => /^\+91\d{10}$/.test(v),
        message: "Phone must be in +91XXXXXXXXXX format",
      },
    },
    passwordHash: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: ["tenant", "owner", "admin"],
      default: "tenant",
    },
    avatar: { type: String, default: "" },
    avatarPublicId: { type: String, default: "" },
    isVerified: { type: Boolean, default: false },
    isEmailVerified: { type: Boolean, default: false },
    isPhoneVerified: { type: Boolean, default: false },
    isSuspended: { type: Boolean, default: false },
    suspendReason: { type: String, default: "" },
    emailBounced: { type: Boolean, default: false },
    otpCode: { type: String, default: null, select: false },
    otpExpiry: { type: Date, default: null },
    lastOtpSentAt: { type: Date, default: null },
    refreshTokens: { type: [refreshTokenSchema], default: [] },
    notificationPrefs: { type: notificationPrefsSchema, default: () => ({}) },
    fcmToken: { type: String, default: "" },
    loginAttempts: { type: Number, default: 0 },
    lockUntil: { type: Date, default: null },
    subscriptionTier: {
      type: String,
      enum: ["free", "pro", "premium"],
      default: "free",
    },
    subscriptionId: { type: String, default: "" },
    billingCycleEnd: { type: Date, default: null },
    isDeleted: { type: Boolean, default: false },
    scheduledDeleteAt: { type: Date, default: null },
    emailVerifyTokenHash: { type: String, default: null, select: false },
    emailVerifyTokenExpiry: { type: Date, default: null },
    pendingEmail: { type: String, default: null },
    passwordResetTokenHash: { type: String, default: null, select: false },
    passwordResetTokenExpiry: { type: Date, default: null },
    pendingPhone: { type: String, default: null },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

userSchema.index({ email: 1 });
userSchema.index({ phone: 1 });

userSchema.methods.comparePassword = function comparePassword(plain) {
  return bcrypt.compare(plain, this.passwordHash);
};

userSchema.methods.isLocked = function isLocked() {
  return !!(this.lockUntil && this.lockUntil > Date.now());
};

userSchema.methods.generateEmailVerifyToken =
  function generateEmailVerifyToken() {
    const rawToken = crypto.randomBytes(32).toString("hex");
    this.emailVerifyTokenHash = crypto
      .createHash("sha256")
      .update(rawToken)
      .digest("hex");
    this.emailVerifyTokenExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000);
    return rawToken;
  };

userSchema.methods.generatePasswordResetToken =
  function generatePasswordResetToken() {
    const rawToken = crypto.randomBytes(32).toString("hex");
    this.passwordResetTokenHash = crypto
      .createHash("sha256")
      .update(rawToken)
      .digest("hex");
    this.passwordResetTokenExpiry = new Date(Date.now() + 60 * 60 * 1000);
    return rawToken;
  };

userSchema.pre("save", function preSave(next) {
  if (this.isModified("email")) this.email = this.email.toLowerCase();
  next();
});

module.exports = mongoose.model("User", userSchema);
