import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";

async function postJson(path, payload) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.success === false) {
    throw new Error(data.message || "Request failed. Please check the backend logs.");
  }

  return data;
}

async function getJson(path) {
  const response = await fetch(`${API_BASE_URL}${path}`);
  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.success === false) {
    throw new Error(data.message || "Request failed. Please check the backend logs.");
  }

  return data;
}

function wait(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function getRepoNameFromUrl(repoUrl) {
  try {
    const url = new URL(repoUrl);
    const parts = url.pathname.split("/").filter(Boolean);
    return parts[parts.length - 1]?.replace(/\.git$/, "") || "";
  } catch {
    return "";
  }
}

function App() {
  const [repoUrl, setRepoUrl] = useState("https://github.com/octocat/Spoon-Knife.git");
  const [repoName, setRepoName] = useState("Spoon-Knife");
  const [query, setQuery] = useState("What files are in this repository?");
  const [limit, setLimit] = useState(5);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [ingestResult, setIngestResult] = useState(null);
  const [ingestJob, setIngestJob] = useState(null);
  const [searchResult, setSearchResult] = useState(null);
  const [askResult, setAskResult] = useState(null);
  const [diff, setDiff] = useState("");
  const [reviewResult, setReviewResult] = useState(null);
  const [loadingAction, setLoadingAction] = useState("");

  async function runAction(actionName, request) {
    setError("");
    setStatus("");
    setLoadingAction(actionName);

    try {
      const data = await request();
      return data;
    } catch (err) {
      setError(err.message);
      return null;
    } finally {
      setLoadingAction("");
    }
  }

  async function handleIngest(event) {
    event.preventDefault();
    setSearchResult(null);
    setAskResult(null);
    setIngestResult(null);
    setIngestJob(null);
    setStatus("Starting repository ingestion.");

    const data = await runAction("ingest", () => startAndPollIngestion(repoUrl));

    if (data) {
      setIngestResult(data.result);
      setRepoName(data.result?.repository || data.repoName || getRepoNameFromUrl(repoUrl));
      setStatus("Repository indexed successfully.");
    }
  }

  async function startAndPollIngestion(nextRepoUrl) {
    const started = await postJson("/repo/ingest", { repoUrl: nextRepoUrl });
    let currentJob = started.job;
    setIngestJob(currentJob);
    setStatus(currentJob.message || "Repository ingestion started.");

    while (["queued", "processing"].includes(currentJob.status)) {
      await wait(1500);
      const statusResponse = await getJson(`/repo/jobs/${currentJob.jobId}`);
      currentJob = statusResponse.job;
      setIngestJob(currentJob);
      setStatus(currentJob.message || `Ingestion status: ${currentJob.status}`);
    }

    if (currentJob.status === "failed") {
      throw new Error(currentJob.error || currentJob.message || "Repository ingestion failed.");
    }

    return currentJob;
  }

  async function handleSearch(event) {
    event.preventDefault();
    setStatus("Searching indexed chunks.");

    const data = await runAction("search", () =>
      postJson("/repo/search", {
        repoName,
        query,
        limit: Number(limit),
      })
    );

    if (data) {
      setSearchResult(data);
      setStatus(`Found ${data.results?.length || 0} matching chunks.`);
    }
  }

  async function handleAsk(event) {
    event.preventDefault();
    setStatus("Retrieving context and asking the local model.");

    const data = await runAction("ask", () =>
      postJson("/repo/ask", {
        repoName,
        query,
        limit: Number(limit),
      })
    );

    if (data) {
      setAskResult(data);
      setStatus("Answer generated.");
    }
  }

  async function handleReview(event) {
    event.preventDefault();
    setStatus("Reviewing diff...");
    setReviewResult(null);
    const data = await runAction("review", () =>
      postJson("/repo/review", { repoName, diff })
    );
    if (data) {
      setReviewResult(data.comments || []);
      setStatus("Review complete.");
    }
  }

  const isBusy = Boolean(loadingAction);

  return (
    <main className="app">
      <section className="header">
        <div>
          <p className="eyebrow">GitHub RAG Tester</p>
          <h1>Index a repository, search chunks, and ask questions.</h1>
        </div>
        <div className="server-pill">Backend: {API_BASE_URL}</div>
      </section>

      <section className="panel">
        <h2>1. Index Repository</h2>
        <form onSubmit={handleIngest} className="form-grid">
          <label>
            GitHub repository URL
            <input
              value={repoUrl}
              onChange={(event) => {
                const nextUrl = event.target.value;
                setRepoUrl(nextUrl);
                const guessedName = getRepoNameFromUrl(nextUrl);
                if (guessedName) setRepoName(guessedName);
              }}
              placeholder="https://github.com/octocat/Spoon-Knife.git"
            />
          </label>
          <button disabled={isBusy} type="submit">
            {loadingAction === "ingest" ? "Indexing..." : "Index Repo"}
          </button>
        </form>

        {ingestResult && (
          <div className="result-grid">
            <Metric label="Repository" value={ingestResult.repository} />
            <Metric label="Files" value={ingestResult.filesScanned} />
            <Metric label="Chunks" value={ingestResult.chunksCreated} />
            <Metric label="Embedding" value={ingestResult.embeddingDimension} />
            <Metric label="Time" value={ingestResult.processingTime} />
          </div>
        )}

        {ingestJob && !ingestResult && (
          <div className="job-box">
            <strong>Status: {ingestJob.status}</strong>
            <span>{ingestJob.message}</span>
            <span>Job ID: {ingestJob.jobId}</span>
          </div>
        )}
      </section>

      <section className="panel">
        <h2>2. Search or Ask</h2>
        <form className="form-grid query-form">
          <label>
            Repository name
            <input value={repoName} onChange={(event) => setRepoName(event.target.value)} />
          </label>
          <label>
            Results limit
            <input
              type="number"
              min="1"
              max="20"
              value={limit}
              onChange={(event) => setLimit(event.target.value)}
            />
          </label>
          <label className="wide">
            Question / search query
            <textarea value={query} onChange={(event) => setQuery(event.target.value)} rows="4" />
          </label>
          <div className="button-row">
            <button disabled={isBusy} onClick={handleSearch} type="button">
              {loadingAction === "search" ? "Searching..." : "Search Chunks"}
            </button>
            <button disabled={isBusy} onClick={handleAsk} type="button">
              {loadingAction === "ask" ? "Asking..." : "Ask RAG"}
            </button>
          </div>
        </form>
      </section>

      {(status || error) && (
        <section className={`message ${error ? "error" : ""}`}>
          {error || status}
        </section>
      )}

      {askResult && (
        <section className="panel">
          <h2>Answer</h2>
          <p className="answer">{askResult.answer}</p>
          <h3>Sources</h3>
          <ResultList results={askResult.sources || []} showContent={false} />
        </section>
      )}

      {searchResult && (
        <section className="panel">
          <h2>Search Results</h2>
          <ResultList results={searchResult.results || []} showContent />
        </section>
      )}
      <section className="panel">
        <h2>3. PR Review</h2>
        <form className="form-grid" onSubmit={handleReview}>
          <label>
            Repository name
            <input value={repoName} onChange={e => setRepoName(e.target.value)} />
          </label>
          <label className="wide">
            Paste unified diff
            <textarea value={diff} onChange={e => setDiff(e.target.value)} rows="8" />
          </label>
          <button disabled={isBusy} type="submit">
            {loadingAction === "review" ? "Reviewing..." : "Review Diff"}
          </button>
        </form>
        {reviewResult && (
          <div>
            <h3>Review Comments</h3>
            <ul>
              {reviewResult.map((c, i) => (
                <li key={i}>
                  <strong>{c.file} [{Array.isArray(c.line) ? c.line.join('-') : c.line}]</strong>: {c.comment}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </main>
  );
}

function Metric({ label, value }) {
  return (
    <div className="metric">
      <span>{label}</span>
      <strong>{value ?? "-"}</strong>
    </div>
  );
}

function ResultList({ results, showContent }) {
  if (!results.length) {
    return <p className="muted">No results yet.</p>;
  }

  return (
    <div className="results">
      {results.map((result, index) => (
        <article className="result-card" key={`${result.id || result.filePath}-${index}`}>
          <div className="result-topline">
            <span>#{index + 1}</span>
            {typeof result.score === "number" && <span>Score: {result.score.toFixed(4)}</span>}
          </div>
          <p className="file-path">{result.filePath}</p>
          <p className="muted">
            Extension: {result.extension || "-"} | Chunk: {result.chunkIndex ?? "-"}
          </p>
          {showContent && <pre>{result.content}</pre>}
        </article>
      ))}
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
