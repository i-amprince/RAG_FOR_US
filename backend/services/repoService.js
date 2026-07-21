const { ingestRepository } = require("./ingestion/ingestionService");
const { generateQueryEmbedding } = require("./embeddingService");
const { saveVectors, similaritySearch } = require("./vectorStoreService");
const { generateAnswer, model } = require("./llmService");
const logger = require("../utils/logger");

async function processRepository(repoUrl) {
  const startTime = Date.now();

  const { repoName, files, chunks } = await ingestRepository(repoUrl);
  // Remove duplicate chunks by hash (in case of incremental)
  const uniqueChunks = Object.values(Object.fromEntries(chunks.map(c => [c.hash, c])));
  const vectorStore = await saveVectors(repoName, uniqueChunks);

  logger.info("Repository indexed", {
    repository: repoName,
    filesScanned: files.length,
    chunksCreated: uniqueChunks.length,
    embeddingDimension: vectorStore.dimension,
  });

  return {
    success: true,
    repository: repoName,
    filesScanned: files.length,
    chunksCreated: uniqueChunks.length,
    embeddingDimension: vectorStore.dimension,
    processingTime: `${Date.now() - startTime} ms`,
  };
}

async function searchRepository({ repoName, query, limit = 5 }) {
  const queryEmbedding = await generateQueryEmbedding(query);
  const results = await similaritySearch(repoName, queryEmbedding, limit);
  return { repository: repoName, query, results };
}

async function answerQuestion({ repoName, query, limit = 5 }) {
  const retrieval = await searchRepository({ repoName, query, limit });
  const answer = await generateAnswer(query, retrieval.results);
  return {
    repository: repoName,
    question: query,
    model,
    answer,
    sources: retrieval.results.map(({ content, ...source }) => source),
  };
}

module.exports = {
  processRepository,
  searchRepository,
  answerQuestion,
};
