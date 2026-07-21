const express = require("express");

const router = express.Router();

const { cloneRepo } = require("../controllers/repoController");

router.post("/clone", cloneRepo);

module.exports = router;