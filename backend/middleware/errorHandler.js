const logger = require("../utils/logger");

function notFoundHandler(req, res) {
  res.status(404).json({ success: false, message: "Route not found." });
}

function errorHandler(error, req, res, next) { // eslint-disable-line no-unused-vars
  const statusCode = error.statusCode || (error.type === "entity.parse.failed" ? 400 : 500);
  logger.error("Request failed", {
    method: req.method,
    path: req.originalUrl,
    statusCode,
    error: error.message,
  });

  res.status(statusCode).json({
    success: false,
    message: statusCode >= 500 ? "Internal server error." : error.message,
    ...(error.details ? { details: error.details } : {}),
  });
}

module.exports = { notFoundHandler, errorHandler };
