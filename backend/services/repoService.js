const { cloneRepository } = require("./gitService");
const { scanRepository } = require("./scanService");
const { readRepository } = require("./readerService");

async function processRepository(repoUrl) {
    const { repoName, repoPath } = await cloneRepository(repoUrl);

    const files = scanRepository(repoPath);

    const fileContents = readRepository(files);

    return {
        repoName,
        repoPath,
        totalFiles: fileContents.length,
        files: fileContents
    };
}

module.exports = {
    processRepository
};