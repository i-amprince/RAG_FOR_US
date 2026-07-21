const { ingestRepository } = require("./ingestion/ingestionService");

async function processRepository(repoUrl) {
  const startTime = Date.now();

  const { repoName, files, chunks } = await ingestRepository(repoUrl);

  return {
    success: true,
    repository: repoName,
    filesScanned: files.length,
    chunksCreated: chunks.length,
    processingTime: `${Date.now() - startTime} ms`,
  };
}

module.exports = {
  processRepository,
};