const { cloneRepository } = require("../gitService");
const { scanRepository } = require("../scanService");
const { readRepository } = require("../readerService");
const { chunkFiles } = require("../../processors/chunkProcessor");
const { generateEmbeddings } = require("../embeddingService");
const AppError = require("../../utils/appError");

async function ingestRepository(repoUrl) {
  const { repoName, repoPath } = await cloneRepository(repoUrl);

  const scannedFiles = scanRepository(repoPath);

  if (scannedFiles.length === 0) {
    throw new AppError("No supported source files were found in this repository.", 422);
  }

  const files = readRepository(scannedFiles);

  const chunks = await chunkFiles(files);

  if (chunks.length === 0) {
    throw new AppError("No text chunks could be created from this repository.", 422);
  }

  const embeddedChunks = await generateEmbeddings(chunks);

  return {
    repoName,
    files,
    chunks: embeddedChunks,
  };
}

module.exports = {
  ingestRepository,
};
