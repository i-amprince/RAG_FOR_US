const {
  processRepository,
  searchRepository: searchRepositoryService,
  answerQuestion,
} = require("../services/repoService");
const {
  createIngestionJob,
  getIngestionJob,
} = require("../services/ingestionJobService");
const AppError = require("../utils/appError");

async function cloneRepository(req, res, next) {
  try {
    const { repoUrl } = req.body;

    const result = await processRepository(repoUrl);

    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

async function startIngestion(req, res, next) {
  try {
    const { repoUrl } = req.body;
    const job = createIngestionJob(repoUrl);

    res.status(202).json({
      success: true,
      message: "Repository ingestion started.",
      job,
    });
  } catch (error) {
    next(error);
  }
}

async function getIngestionStatus(req, res, next) {
  try {
    const job = getIngestionJob(req.params.jobId);

    if (!job) {
      throw new AppError("Ingestion job was not found.", 404);
    }

    res.status(200).json({
      success: true,
      job,
    });
  } catch (error) {
    next(error);
  }
}

async function searchRepository(req, res, next) {
  try {
    const result = await searchRepositoryService(req.body);
    res.status(200).json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
}

async function askRepository(req, res, next) {
  try {
    const result = await answerQuestion(req.body);
    res.status(200).json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
}

const { reviewPullRequest } = require("../services/reviewService");

async function reviewRepository(req, res, next) {
  try {
    const result = await reviewPullRequest(req.body);
    res.status(200).json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  cloneRepository,
  startIngestion,
  getIngestionStatus,
  searchRepository,
  askRepository,
  reviewRepository,
};
