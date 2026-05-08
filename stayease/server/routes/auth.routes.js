const express = require("express");
const { body, param } = require("express-validator");
const {
  register,
  login,
  sendOtp,
  verifyOtp,
  logout,
  refreshToken,
  forgotPassword,
  resetPassword,
  changePassword,
  verifyEmail,
  me,
} = require("../controllers/auth.controller");
const { protect } = require("../middleware/auth.middleware");
const { validateRequest } = require("../middleware/validate.middleware");

const router = express.Router();

const name = body("name").trim().notEmpty().withMessage("Name is required");
const email = body("email")
  .isEmail()
  .withMessage("Email is invalid")
  .normalizeEmail();
const phone = body("phone")
  .matches(/^\+91\d{10}$/)
  .withMessage("Phone must be in +91XXXXXXXXXX format");
const password = body("password")
  .isLength({ min: 8 })
  .withMessage("Password must be at least 8 characters")
  .matches(/[A-Z]/)
  .withMessage("Password must contain an uppercase letter")
  .matches(/\d/)
  .withMessage("Password must contain a number")
  .matches(/[^A-Za-z0-9]/)
  .withMessage("Password must contain a special character");

router.post(
  "/register",
  [name, email, phone, password, validateRequest],
  register,
);

router.post(
  "/login",
  [
    body("identifier").optional().trim(),
    body("email")
      .optional()
      .isEmail()
      .withMessage("Email is invalid")
      .normalizeEmail(),
    body("phone")
      .optional()
      .matches(/^\+91\d{10}$/)
      .withMessage("Phone must be in +91XXXXXXXXXX format"),
    body("password").notEmpty().withMessage("Password is required"),
    body().custom((value) => {
      if (!value.identifier && !value.email && !value.phone) {
        throw new Error("Email or phone is required");
      }
      return true;
    }),
    validateRequest,
  ],
  login,
);

router.post("/send-otp", [phone, validateRequest], sendOtp);

router.post(
  "/verify-otp",
  [
    phone,
    body("otp")
      .optional()
      .isLength({ min: 6, max: 6 })
      .withMessage("OTP must be 6 digits")
      .isNumeric()
      .withMessage("OTP must be numeric"),
    body("idToken")
      .optional()
      .isString()
      .withMessage("idToken must be a string"),
    body().custom((value) => {
      if (!value.idToken && !value.otp) {
        throw new Error("Either otp or idToken is required");
      }
      return true;
    }),
    validateRequest,
  ],
  verifyOtp,
);

router.post(
  "/logout",
  [
    body("refreshToken").notEmpty().withMessage("Refresh token is required"),
    validateRequest,
  ],
  logout,
);

router.post(
  "/refresh-token",
  [
    body("refreshToken").notEmpty().withMessage("Refresh token is required"),
    validateRequest,
  ],
  refreshToken,
);

router.post("/forgot-password", [email, validateRequest], forgotPassword);

router.post(
  "/reset-password/:token",
  [
    param("token").isLength({ min: 10 }).withMessage("Token is required"),
    password,
    validateRequest,
  ],
  resetPassword,
);

router.post(
  "/change-password",
  [
    protect,
    body("currentPassword")
      .notEmpty()
      .withMessage("Current password is required"),
    body("newPassword")
      .isLength({ min: 8 })
      .withMessage("New password must be at least 8 characters"),
    validateRequest,
  ],
  changePassword,
);

router.get(
  "/verify-email/:token",
  [
    param("token").isLength({ min: 10 }).withMessage("Token is required"),
    validateRequest,
  ],
  verifyEmail,
);

router.get("/me", protect, me);

module.exports = router;
