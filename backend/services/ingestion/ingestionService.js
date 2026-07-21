const { cloneRepository } = require("../gitService");
const { scanRepository } = require("../scanService");
const { readRepository } = require("../readerService");
const { chunkFiles } = require("../../processors/chunkProcessor");

async function ingestRepository(repoUrl) {
  const { repoName, repoPath } = await cloneRepository(repoUrl);

  const scannedFiles = scanRepository(repoPath);

  const files = readRepository(scannedFiles);

  const chunks = await chunkFiles(files);

  return {
    repoName,
    files,
    chunks,
  };
}

module.exports = {
  ingestRepository,
};