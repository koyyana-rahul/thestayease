const { validationResult } = require("express-validator");
const ApiError = require("../utils/apiError");

function validateRequest(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  return next(
    new ApiError(
      "Validation failed",
      400,
      result.array().map((err) => ({ field: err.path, message: err.msg })),
    ),
  );
}

module.exports = { validateRequest };
