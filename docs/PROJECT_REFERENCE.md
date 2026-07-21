# GitHub RAG Project Reference

## Current Features

- Clone public GitHub repositories.
- Scan source files and ignore generated folders.
- Chunk JS/TS code by AST function/class boundaries.
- Fallback text chunking for non-JS files.
- Generate embeddings using Ollama `nomic-embed-text`.
- Store vectors locally in `vector_db`.
- Search chunks by similarity.
- Ask questions using retrieved chunks + Ollama LLM.
- Simple React frontend for ingest, search, and ask.

## Main Flow

```text
Repo URL
-> clone repo
-> scan files
-> read files
-> AST/text chunk
-> generate embeddings
-> save vectors
-> search / ask
```

## Backend Files

### Entry

- `backend/server.js`
  Starts Express server.

- `backend/app.js`
  Configures Express, CORS, JSON body parsing, routes, and error handlers.

### Routes / Controllers

- `backend/routes/repoRoutes.js`
  Defines repo APIs:
  `POST /clone`, `POST /ingest`, `GET /jobs/:jobId`, `POST /search`, `POST /ask`.

- `backend/controllers/repoController.js`
  Receives requests and calls service functions.

### Services

- `backend/services/gitService.js`
  Clones GitHub repository into `backend/uploads`.

- `backend/services/scanService.js`
  Calls recursive file scanner.

- `backend/services/readerService.js`
  Reads scanned files from disk.

- `backend/services/ingestion/ingestionService.js`
  Main ingestion pipeline:
  clone -> scan -> read -> chunk -> embed.

- `backend/services/ingestionJobService.js`
  Runs ingestion in background jobs so frontend does not wait on one long request.

- `backend/services/embeddingService.js`
  Generates embeddings using Ollama.

- `backend/services/vectorStoreService.js`
  Saves and searches vector chunks in local JSON files.

- `backend/services/repoService.js`
  High-level repo operations:
  index repo, search repo, answer question.

- `backend/services/llmService.js`
  Sends retrieved context to Ollama chat model.

### Chunking

- `backend/processors/chunkProcessor.js`
  AST-based chunking for `.js`, `.jsx`, `.ts`, `.tsx`.
  Stores function/class name, line range, raw code, and hash.
  Uses text fallback for other supported files.

### Middleware

- `backend/middleware/validateRequest.js`
  Validates repo URL, repo name, query, and result limit.

- `backend/middleware/errorHandler.js`
  Sends consistent JSON errors.

### Utils

- `backend/utils/fileScanner.js`
  Recursively walks repo folders and filters allowed extensions.

- `backend/utils/fileReader.js`
  Reads file contents.

- `backend/utils/constants.js`
  Ignore folders and supported file extensions.

- `backend/utils/appError.js`
  Custom error class with HTTP status code.

- `backend/utils/logger.js`
  Simple JSON logger.

## Frontend Files

- `frontend/package.json`
  React/Vite dependencies and scripts.

- `frontend/index.html`
  App HTML entry.

- `frontend/src/main.jsx`
  Main React app:
  ingest repo, poll job status, search chunks, ask RAG.

- `frontend/src/styles.css`
  Simple styling.

## Data Folders

- `backend/uploads`
  Cloned repositories.

- `vector_db`
  Local JSON vector indexes.

## API Summary

### Start Ingestion

`POST /api/repo/ingest`

```json
{
  "repoUrl": "https://github.com/sindresorhus/slugify.git"
}
```

### Check Job

`GET /api/repo/jobs/:jobId`

### Search

`POST /api/repo/search`

```json
{
  "repoName": "slugify",
  "query": "what does this package do",
  "limit": 5
}
```

### Ask

`POST /api/repo/ask`

```json
{
  "repoName": "slugify",
  "query": "how is slugify implemented?",
  "limit": 5
}
```

## Run Commands

### Backend

```powershell
cd D:\PROJECT\rag-project\backend
npm install
npm.cmd run dev
```

### Frontend

```powershell
cd D:\PROJECT\rag-project\frontend
npm install
npm.cmd run dev
```

### Ollama

```powershell
ollama list
```

Required models:

```text
nomic-embed-text
qwen2.5-coder:7b
```

## Current Limitations

- Vector DB is local JSON, not Qdrant/Chroma yet.
- Jobs are stored in memory, so restart clears job status.
- Large repo limits are basic.
- Incremental re-indexing using hashes is not implemented yet.
- PR review feature is not implemented yet.

## Next Features

1. Add real vector DB.
2. Add incremental indexing with chunk hashes.
3. Add PR review endpoint.
4. Improve frontend source display.
5. Add README and API examples.
