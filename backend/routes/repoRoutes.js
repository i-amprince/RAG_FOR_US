const express = require("express");

const router = express.Router();

const {
  cloneRepository,
  startIngestion,
  getIngestionStatus,
  searchRepository,
  askRepository,
  reviewRepository,
} = require("../controllers/repoController");
const { validateRepoUrl, validateSearchRequest, validateReviewRequest } = require("../middleware/validateRequest");

router.post("/clone", validateRepoUrl, cloneRepository);
router.post("/ingest", validateRepoUrl, startIngestion);
router.get("/jobs/:jobId", getIngestionStatus);
router.post("/search", validateSearchRequest, searchRepository);
router.post("/ask", validateSearchRequest, askRepository);
router.post("/review", validateReviewRequest, reviewRepository);

module.exports = router;
