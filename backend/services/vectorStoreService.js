const fs = require("fs/promises");
const path = require("path");
const AppError = require("../utils/appError");

const vectorDbPath = path.resolve(__dirname, "../../vector_db");

function getStorePath(repoName) {
  const safeName = repoName.replace(/[^a-zA-Z0-9._-]/g, "_");
  return path.join(vectorDbPath, `${safeName}.json`);
}

async function saveVectors(repoName, chunks) {
  await fs.mkdir(vectorDbPath, { recursive: true });
  const targetPath = getStorePath(repoName);
  const temporaryPath = `${targetPath}.${process.pid}.tmp`;

  // Load previous store for incremental update
  let prevChunks = [];
  try {
    const prev = JSON.parse(await fs.readFile(targetPath, "utf8"));
    prevChunks = prev.chunks || [];
  } catch {}

  // Build a map of previous chunks by hash
  const prevChunkMap = Object.fromEntries(prevChunks.map(c => [c.hash, c]));
  // Only keep new/changed chunks
  const newChunks = chunks.map(chunk => {
    if (chunk.hash && prevChunkMap[chunk.hash] && prevChunkMap[chunk.hash].embedding) {
      return { ...chunk, embedding: prevChunkMap[chunk.hash].embedding };
    }
    return chunk;
  });

  // Remove deleted chunks
  const hashes = new Set(chunks.map(c => c.hash));
  const finalChunks = newChunks.filter(c => hashes.has(c.hash));

  const record = {
    repository: repoName,
    createdAt: new Date().toISOString(),
    dimension: finalChunks[0]?.embedding?.length || 0,
    chunks: finalChunks,
  };

  await fs.writeFile(temporaryPath, JSON.stringify(record), "utf8");
  await fs.rename(temporaryPath, targetPath);
  return { path: targetPath, dimension: record.dimension };
}

async function similaritySearch(repoName, queryVector, limit = 5) {
  let store;
  try {
    store = JSON.parse(await fs.readFile(getStorePath(repoName), "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") {
      throw new AppError(`No indexed repository named '${repoName}' was found.`, 404);
    }
    throw error;
  }

  if (!store.dimension || queryVector.length !== store.dimension) {
    throw new AppError("The repository index is incompatible with the active embedding model.", 409);
  }

  return store.chunks
    .map((chunk) => ({
      ...chunk,
      score: cosineSimilarity(queryVector, chunk.embedding),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ embedding, ...chunk }) => chunk);
}

function cosineSimilarity(a, b) {
  let dotProduct = 0;
  let magnitudeA = 0;
  let magnitudeB = 0;
  for (let index = 0; index < a.length; index += 1) {
    dotProduct += a[index] * b[index];
    magnitudeA += a[index] ** 2;
    magnitudeB += b[index] ** 2;
  }
  return magnitudeA && magnitudeB ? dotProduct / Math.sqrt(magnitudeA * magnitudeB) : 0;
}

module.exports = { saveVectors, similaritySearch };
