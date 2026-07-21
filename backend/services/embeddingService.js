const { OllamaEmbeddings } = require("@langchain/ollama");

const embeddings = new OllamaEmbeddings({
  model: process.env.EMBEDDING_MODEL || "nomic-embed-text",
});

async function generateEmbeddings(chunks) {
  const embeddedChunks = [];
  const batchSize = Number(process.env.EMBEDDING_BATCH_SIZE || 32);

  for (let index = 0; index < chunks.length; index += batchSize) {
    const batch = chunks.slice(index, index + batchSize);
    const vectors = await embeddings.embedDocuments(batch.map((chunk) => chunk.content));

    vectors.forEach((vector, vectorIndex) => {
      embeddedChunks.push({ ...batch[vectorIndex], embedding: vector });
    });
  }

  return embeddedChunks;
}

async function generateQueryEmbedding(query) {
  return embeddings.embedQuery(query);
}

module.exports = {
  generateEmbeddings,
  generateQueryEmbedding,
};
