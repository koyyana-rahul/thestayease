const ApiError = require("../utils/apiError");

function errorHandler(err, req, res, next) {
  const statusCode = err.statusCode || 500;
  const payload = {
    success: false,
    message: err.message || "Server error",
  };

  if (err.errors?.length) payload.errors = err.errors;

  if (statusCode === 500) {
    console.error(err);
  }

  return res.status(statusCode).json(payload);
}

module.exports = { errorHandler, ApiError };
