const crypto = require("crypto");
const parser = require("@babel/parser");
const { RecursiveCharacterTextSplitter } = require("@langchain/textsplitters");
const logger = require("../utils/logger");

const AST_EXTENSIONS = new Set([".js", ".jsx", ".ts", ".tsx"]);
const MAX_AST_FILE_CHARS = Number(process.env.MAX_AST_FILE_CHARS || 1_000_000);
const MAX_CHUNK_LINES = Number(process.env.MAX_CHUNK_LINES || 220);

const textSplitter = new RecursiveCharacterTextSplitter({
  chunkSize: 1000,
  chunkOverlap: 200,
});

async function chunkFiles(files) {
  const chunks = [];

  for (const file of files) {
    if (AST_EXTENSIONS.has(file.extension)) {
      chunks.push(...chunkCodeFile(file));
      continue;
    }

    chunks.push(...(await chunkTextFile(file)));
  }

  return chunks;
}

function chunkCodeFile(file) {
  if (file.content.length > MAX_AST_FILE_CHARS) {
    logger.error("Skipping large source file during AST chunking", {
      filePath: file.path,
      size: file.content.length,
      maxSize: MAX_AST_FILE_CHARS,
    });
    return [];
  }

  let ast;
  try {
    ast = parser.parse(file.content, {
      sourceType: "unambiguous",
      errorRecovery: true,
      plugins: getParserPlugins(file.extension),
    });
  } catch (error) {
    logger.error("Skipping file after AST parse error", {
      filePath: file.path,
      error: error.message,
    });
    return [];
  }

  const codeChunks = [];
  const lineStarts = getLineStartIndexes(file.content);

  walk(ast.program, null, (node, parent) => {
    const chunkInfo = getChunkInfo(node, parent);
    const targetNode = chunkInfo?.targetNode || node;
    if (!chunkInfo || !targetNode.loc || targetNode.start == null || targetNode.end == null) return;

    const rawCode = file.content.slice(targetNode.start, targetNode.end);
    const baseChunk = {
      filePath: file.path,
      extension: file.extension,
      language: getLanguage(file.extension),
      type: chunkInfo.type,
      name: chunkInfo.name,
      startLine: targetNode.loc.start.line,
      endLine: targetNode.loc.end.line,
      content: rawCode,
    };

    codeChunks.push(...splitLargeChunk(baseChunk, lineStarts));
  });

  if (codeChunks.length === 0 && file.content.trim()) {
    const fallbackChunks = splitLargeChunk({
      filePath: file.path,
      extension: file.extension,
      language: getLanguage(file.extension),
      type: "file",
      name: getFileName(file.path),
      startLine: 1,
      endLine: file.content.split(/\r?\n/).length,
      content: file.content,
    }, lineStarts);

    return fallbackChunks.map((chunk, index) => finalizeChunk(chunk, index));
  }

  return codeChunks.map((chunk, index) => finalizeChunk(chunk, index));
}

async function chunkTextFile(file) {
  const documents = await textSplitter.createDocuments(
    [file.content],
    [
      {
        filePath: file.path,
        extension: file.extension,
      },
    ]
  );

  return documents.map((doc, index) => finalizeChunk({
    filePath: file.path,
    extension: file.extension,
    language: "text",
    type: "text",
    name: getFileName(file.path),
    startLine: doc.metadata?.loc?.lines?.from || null,
    endLine: doc.metadata?.loc?.lines?.to || null,
    content: doc.pageContent,
    metadata: doc.metadata,
  }, index));
}

function getParserPlugins(extension) {
  const plugins = [
    "classProperties",
    "classPrivateProperties",
    "classPrivateMethods",
    "decorators-legacy",
    "dynamicImport",
    "importMeta",
    "jsx",
    "objectRestSpread",
    "optionalCatchBinding",
    "topLevelAwait",
  ];

  if (extension === ".ts" || extension === ".tsx") {
    plugins.push("typescript");
  }

  return plugins;
}

function getChunkInfo(node, parent) {
  switch (node.type) {
    case "FunctionDeclaration":
      return { type: "function", name: node.id?.name || "anonymous_function" };
    case "ClassDeclaration":
      return { type: "class", name: node.id?.name || "AnonymousClass" };
    case "ClassMethod":
    case "ClassPrivateMethod":
    case "ObjectMethod":
      return { type: "method", name: getKeyName(node.key) };
    case "VariableDeclarator":
      if (node.init && ["ArrowFunctionExpression", "FunctionExpression"].includes(node.init.type)) {
        return { type: "function", name: getKeyName(node.id), targetNode: parent || node };
      }
      return null;
    case "ExportDefaultDeclaration":
      if (["ArrowFunctionExpression", "FunctionExpression"].includes(node.declaration?.type)) {
        return { type: "function", name: "default_export" };
      }
      return null;
    default:
      return null;
  }
}

function walk(node, parent, visit) {
  if (!node || typeof node.type !== "string") return;

  visit(node, parent);

  for (const key of Object.keys(node)) {
    if (shouldSkipKey(key)) continue;

    const value = node[key];
    if (Array.isArray(value)) {
      value.forEach((child) => walk(child, node, visit));
    } else if (value && typeof value.type === "string") {
      walk(value, node, visit);
    }
  }
}

function shouldSkipKey(key) {
  return ["loc", "start", "end", "leadingComments", "trailingComments", "innerComments"].includes(key);
}

function splitLargeChunk(chunk, lineStarts) {
  const lineCount = chunk.endLine - chunk.startLine + 1;
  if (lineCount <= MAX_CHUNK_LINES) {
    return [chunk];
  }

  const chunks = [];
  for (let startLine = chunk.startLine; startLine <= chunk.endLine; startLine += MAX_CHUNK_LINES) {
    const endLine = Math.min(startLine + MAX_CHUNK_LINES - 1, chunk.endLine);
    const startIndex = lineStarts[startLine - 1] ?? 0;
    const endIndex = lineStarts[endLine] ?? chunk.content.length;
    const contentOffset = lineStarts[chunk.startLine - 1] ?? 0;

    chunks.push({
      ...chunk,
      type: `${chunk.type}_part`,
      name: `${chunk.name}_lines_${startLine}_${endLine}`,
      startLine,
      endLine,
      content: chunk.content.slice(startIndex - contentOffset, endIndex - contentOffset).trimEnd(),
    });
  }

  return chunks;
}

function finalizeChunk(chunk, index) {
  const idBase = `${chunk.filePath}:${chunk.name}:${chunk.startLine}:${chunk.endLine}:${index}`;

  return {
    id: createHash(idBase),
    filePath: chunk.filePath,
    extension: chunk.extension,
    language: chunk.language,
    type: chunk.type,
    name: chunk.name,
    startLine: chunk.startLine,
    endLine: chunk.endLine,
    chunkIndex: index,
    content: chunk.content,
    hash: createHash(chunk.content),
    metadata: {
      ...(chunk.metadata || {}),
      filePath: chunk.filePath,
      extension: chunk.extension,
      language: chunk.language,
      type: chunk.type,
      name: chunk.name,
      startLine: chunk.startLine,
      endLine: chunk.endLine,
      hash: createHash(chunk.content),
    },
  };
}

function getLineStartIndexes(content) {
  const indexes = [0];
  for (let index = 0; index < content.length; index += 1) {
    if (content[index] === "\n") {
      indexes.push(index + 1);
    }
  }
  return indexes;
}

function getKeyName(key) {
  if (!key) return "anonymous";
  if (key.name) return key.name;
  if (key.value) return String(key.value);
  return "computed";
}

function getFileName(filePath) {
  return filePath.split(/[\\/]/).pop();
}

function getLanguage(extension) {
  if (extension === ".ts" || extension === ".tsx") return "typescript";
  return "javascript";
}

function createHash(content) {
  return crypto.createHash("sha256").update(content).digest("hex");
}

module.exports = {
  chunkFiles,
};
