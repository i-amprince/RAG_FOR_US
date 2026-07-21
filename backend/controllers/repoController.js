const {
  processRepository,
  searchRepository: searchRepositoryService,
  answerQuestion,
} = require("../services/repoService");

async function cloneRepository(req, res, next) {
  try {
    const { repoUrl } = req.body;

    const result = await processRepository(repoUrl);

    res.status(200).json(result);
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

module.exports = {
  cloneRepository,
  searchRepository,
  askRepository,
};
