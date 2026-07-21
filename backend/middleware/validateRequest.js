const AppError = require("../utils/appError");

function validateRepoUrl(req, res, next) {
  const { repoUrl } = req.body || {};

  if (typeof repoUrl !== "string" || !repoUrl.trim()) {
    return next(new AppError("repoUrl is required and must be a non-empty string.", 400));
  }

  try {
    const url = new URL(repoUrl);
    if (!["http:", "https:"].includes(url.protocol) || url.hostname !== "github.com") {
      throw new Error("Invalid URL");
    }
  } catch {
    return next(new AppError("repoUrl must be a valid GitHub HTTP(S) repository URL.", 400));
  }

  req.body.repoUrl = repoUrl.trim();
  return next();
}

function validateSearchRequest(req, res, next) {
  const { repoName, query, limit } = req.body || {};

  if (typeof repoName !== "string" || !repoName.trim()) {
    return next(new AppError("repoName is required.", 400));
  }
  if (typeof query !== "string" || !query.trim()) {
    return next(new AppError("query is required.", 400));
  }
  if (limit !== undefined && (!Number.isInteger(limit) || limit < 1 || limit > 20)) {
    return next(new AppError("limit must be an integer between 1 and 20.", 400));
  }

  return next();
}

function validateReviewRequest(req, res, next) {
  const { repoName, diff } = req.body || {};

  if (typeof repoName !== "string" || !repoName.trim()) {
    return next(new AppError("repoName is required.", 400));
  }
  if (typeof diff !== "string" || !diff.trim()) {
    return next(new AppError("diff is required and must be a non-empty string.", 400));
  }

  req.body.repoName = repoName.trim();
  req.body.diff = diff;
  return next();
}

module.exports = { validateRepoUrl, validateSearchRequest, validateReviewRequest };
