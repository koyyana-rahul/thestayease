const jwt = require("jsonwebtoken");

function protect(req, res, next) {
  const auth = req.headers.authorization;

  if (!auth || !auth.startsWith("Bearer ")) {
    return res.status(401).json({ success: false, message: "Unauthorized" });
  }

  const token = auth.split(" ")[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { userId: decoded.userId, role: decoded.role };
    return next();
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return res
        .status(401)
        .json({
          success: false,
          error: "TOKEN_EXPIRED",
          message: "Access token expired",
        });
    }

    return res.status(401).json({ success: false, message: "Invalid token" });
  }
}

module.exports = { protect };
