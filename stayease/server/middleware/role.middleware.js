const ApiError = require("../utils/apiError");

const deny = (res) =>
  res.status(403).json({ success: false, message: "Forbidden" });

function isTenant(req, res, next) {
  if (req.user?.role !== "tenant") return deny(res);
  return next();
}

function isOwner(req, res, next) {
  if (req.user?.role !== "owner") return deny(res);
  return next();
}

function isAdmin(req, res, next) {
  if (req.user?.role !== "admin") return deny(res);
  return next();
}

function isOwnerOrAdmin(req, res, next) {
  if (!["owner", "admin"].includes(req.user?.role)) return deny(res);
  return next();
}

function requireTier(tier) {
  const order = { free: 0, pro: 1, premium: 2 };
  return async (req, res, next) => {
    try {
      const User = require("../models/User");
      const user = await User.findById(req.user.userId);
      if (!user)
        return res
          .status(404)
          .json({ success: false, message: "User not found" });
      if (order[user.subscriptionTier] < order[tier]) {
        return res.status(403).json({
          success: false,
          message: `Upgrade required to access this feature. Required tier: ${tier}`,
        });
      }
      return next();
    } catch (error) {
      return next(error);
    }
  };
}

module.exports = { isTenant, isOwner, isAdmin, isOwnerOrAdmin, requireTier };
