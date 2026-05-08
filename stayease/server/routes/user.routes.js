const express = require("express");
const { body, param } = require("express-validator");
const { protect } = require("../middleware/auth.middleware");
const {
  uploadAvatar: uploadAvatarMiddleware,
  validateAvatarFile,
  avatarErrorHandler,
} = require("../middleware/upload.middleware");
const { validateRequest } = require("../middleware/validate.middleware");
const {
  getProfile,
  updateProfile,
  uploadAvatar: uploadAvatarController,
  changeEmail,
  verifyNewEmail,
  changePhone,
  verifyNewPhone,
  updateFcmToken,
  listSessions,
  logoutSession,
  logoutOtherSessions,
  deleteAccount,
} = require("../controllers/user.controller");

const router = express.Router();

const email = body("email")
  .isEmail()
  .withMessage("Email is invalid")
  .normalizeEmail();
const phone = body("phone")
  .matches(/^\+91\d{10}$/)
  .withMessage("Phone must be in +91XXXXXXXXXX format");

router.get("/profile", protect, getProfile);
router.put(
  "/profile",
  [
    protect,
    body("name")
      .optional()
      .trim()
      .notEmpty()
      .withMessage("Name cannot be empty"),
    validateRequest,
  ],
  updateProfile,
);
router.post(
  "/upload-avatar",
  protect,
  (req, res, next) =>
    uploadAvatarMiddleware.single("avatar")(req, res, (err) =>
      avatarErrorHandler(err, req, res, next),
    ),
  validateAvatarFile,
  uploadAvatarController,
);
router.post("/change-email", [protect, email, validateRequest], changeEmail);
router.get(
  "/verify-new-email/:token",
  [
    protect,
    param("token").notEmpty().withMessage("Token is required"),
    validateRequest,
  ],
  verifyNewEmail,
);
router.post("/change-phone", [protect, phone, validateRequest], changePhone);
router.post(
  "/verify-new-phone",
  [
    protect,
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
  verifyNewPhone,
);
router.put(
  "/fcm-token",
  [protect, body("fcmToken").optional().isString(), validateRequest],
  updateFcmToken,
);
router.get("/sessions", protect, listSessions);
router.delete(
  "/sessions/:tokenId",
  [
    protect,
    param("tokenId").notEmpty().withMessage("tokenId is required"),
    validateRequest,
  ],
  logoutSession,
);
router.delete(
  "/sessions",
  [
    protect,
    body("currentRefreshToken")
      .notEmpty()
      .withMessage("currentRefreshToken is required"),
    validateRequest,
  ],
  logoutOtherSessions,
);
router.delete("/account", protect, deleteAccount);

module.exports = router;
