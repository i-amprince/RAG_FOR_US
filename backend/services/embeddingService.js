const { OllamaEmbeddings } = require("@langchain/ollama");

const embeddings = new OllamaEmbeddings({
  model: process.env.EMBEDDING_MODEL || "nomic-embed-text",
});

const fs = require("fs/promises");
const path = require("path");

const EMBEDDING_CACHE_PATH = path.resolve(__dirname, "../../vector_db/embeddings-cache.json");

async function loadEmbeddingCache() {
  try {
    const data = await fs.readFile(EMBEDDING_CACHE_PATH, "utf8");
    return JSON.parse(data);
  } catch {
    return {};
  }
}

async function saveEmbeddingCache(cache) {
  await fs.writeFile(EMBEDDING_CACHE_PATH, JSON.stringify(cache, null, 2), "utf8");
}

async function generateEmbeddings(chunks) {
  const embeddedChunks = [];
  const batchSize = Number(process.env.EMBEDDING_BATCH_SIZE || 32);
  const cache = await loadEmbeddingCache();
  const toEmbed = [];
  const toEmbedIndexes = [];

  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    if (chunk.hash && cache[chunk.hash]) {
      embeddedChunks.push({ ...chunk, embedding: cache[chunk.hash] });
    } else {
      toEmbed.push(chunk.content);
      toEmbedIndexes.push(i);
    }
  }

  for (let index = 0; index < toEmbed.length; index += batchSize) {
    const batch = toEmbed.slice(index, index + batchSize);
    const vectors = await embeddings.embedDocuments(batch);
    vectors.forEach((vector, vectorIndex) => {
      const chunkIndex = toEmbedIndexes[index + vectorIndex];
      const chunk = chunks[chunkIndex];
      cache[chunk.hash] = vector;
      embeddedChunks.push({ ...chunk, embedding: vector });
    });
  }

  await saveEmbeddingCache(cache);
  return embeddedChunks;
}

async function generateQueryEmbedding(query) {
  return embeddings.embedQuery(query);
}

module.exports = {
  generateEmbeddings,
  generateQueryEmbedding,
};
