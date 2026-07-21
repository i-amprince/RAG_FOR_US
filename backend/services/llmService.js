const { ChatOllama } = require("@langchain/ollama");

const model = process.env.RAG_LLM_MODEL || "qwen2.5-coder:7b";
const llm = new ChatOllama({ model, temperature: 0 });

async function generateAnswer(question, sources) {
  const context = sources
    .map((source, index) => `[${index + 1}] ${source.filePath}\n${source.content}`)
    .join("\n\n");
  const response = await llm.invoke(
    `Answer the question using only the repository context below. If the context does not contain the answer, say so. Cite source numbers such as [1].\n\nRepository context:\n${context}\n\nQuestion: ${question}`
  );

  return typeof response.content === "string" ? response.content : JSON.stringify(response.content);
}

module.exports = { generateAnswer, model };
