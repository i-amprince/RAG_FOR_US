const express = require("express");

const router = express.Router();

const { cloneRepository, searchRepository, askRepository } = require("../controllers/repoController");
const { validateRepoUrl, validateSearchRequest } = require("../middleware/validateRequest");

router.post("/clone", validateRepoUrl, cloneRepository);
router.post("/search", validateSearchRequest, searchRepository);
router.post("/ask", validateSearchRequest, askRepository);

module.exports = router;
