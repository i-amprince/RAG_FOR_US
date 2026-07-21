const parse = require('parse-diff');
const embeddingService = require('./embeddingService');
const vectorStoreService = require('./vectorStoreService');
const llmService = require('./llmService');

/**
 * Given a raw unified diff, returns structured review comments using LLM.
 * @param {string} repoName
 * @param {string} diff
 * @returns {Promise<{comments: Array<{file: string, line: number|[number,number], comment: string}>}>}
 */
async function reviewPullRequest({ repoName, diff }) {
  // 1. Parse the diff
  const files = parse(diff);
  const contextChunks = [];
  const changedSections = [];

  for (const file of files) {
    if (!file.to) continue; // skip deletions
    for (const chunk of file.chunks) {
      // For each changed hunk, get changed lines
      const changedLines = chunk.changes.filter(c => c.type === 'add' || c.type === 'del' || c.type === 'normal');
      const code = changedLines.map(c => c.content.replace(/^[-+ ]/, '')).join('\n');
      if (!code.trim()) continue;
      // 2. Embed changed code
      const embedding = await embeddingService.generateQueryEmbedding(code);
      // 3. Retrieve similar chunks from vector store
      const similarChunks = await vectorStoreService.similaritySearch(repoName, embedding, 5);
      contextChunks.push(...similarChunks);
      changedSections.push({ file: file.to, chunk, code });
    }
  }

  // 4. Prepare prompt for LLM
  const prompt = `You are a code reviewer. Given the following diff and related code context, provide structured review comments.\n\nDIFF:\n${diff}\n\nCONTEXT:\n${contextChunks.map(c => `File: ${c.file}\nLines: ${c.startLine}-${c.endLine}\n${c.code}`).join('\n---\n')}\n\nFor each issue, respond as a JSON object: {file, line (or [start,end]), comment}.`;

  // 5. Get review comments from LLM
  const llmResponse = await llmService.generateAnswer(prompt, []);
  let comments = [];
  try {
    comments = JSON.parse(llmResponse);
  } catch {
    comments = [{ file: 'ALL', line: null, comment: llmResponse }];
  }
  return { comments };
}

module.exports = { reviewPullRequest };
