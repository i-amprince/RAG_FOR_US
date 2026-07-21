function log(level, message, metadata = {}) {
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    message,
    ...metadata,
  };

  console[level === "error" ? "error" : "log"](JSON.stringify(entry));
}

module.exports = {
  info: (message, metadata) => log("info", message, metadata),
  error: (message, metadata) => log("error", message, metadata),
};
