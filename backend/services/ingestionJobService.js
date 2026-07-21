const crypto = require("crypto");
const { processRepository } = require("./repoService");
const logger = require("../utils/logger");

const jobs = new Map();

function createIngestionJob(repoUrl) {
  const jobId = crypto.randomUUID();
  const repoName = getRepoName(repoUrl);
  const now = new Date().toISOString();

  const job = {
    jobId,
    repoUrl,
    repoName,
    status: "queued",
    message: "Queued for ingestion.",
    result: null,
    error: null,
    createdAt: now,
    updatedAt: now,
  };

  jobs.set(jobId, job);
  setImmediate(() => runJob(jobId));

  return serializeJob(job);
}

function getIngestionJob(jobId) {
  const job = jobs.get(jobId);
  return job ? serializeJob(job) : null;
}

async function runJob(jobId) {
  const job = jobs.get(jobId);
  if (!job) return;

  updateJob(job, {
    status: "processing",
    message: "Cloning, scanning, chunking, and embedding repository.",
  });

  try {
    const result = await processRepository(job.repoUrl);
    updateJob(job, {
      status: "completed",
      message: "Repository indexed successfully.",
      result,
    });
  } catch (error) {
    logger.error("Ingestion job failed", {
      jobId,
      repoName: job.repoName,
      error: error.message,
    });

    updateJob(job, {
      status: "failed",
      message: "Repository ingestion failed.",
      error: error.message,
    });
  }
}

function updateJob(job, changes) {
  Object.assign(job, changes, {
    updatedAt: new Date().toISOString(),
  });
}

function serializeJob(job) {
  const { repoUrl, ...safeJob } = job;
  return safeJob;
}

function getRepoName(repoUrl) {
  try {
    return new URL(repoUrl).pathname.split("/").filter(Boolean).pop().replace(/\.git$/, "");
  } catch {
    return "";
  }
}

module.exports = {
  createIngestionJob,
  getIngestionJob,
};
