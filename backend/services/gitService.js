const simpleGit = require("simple-git");
const path = require("path");
const fs = require("fs");

const git = simpleGit();

async function cloneRepository(repoUrl) {
    const repoName = new URL(repoUrl).pathname.split("/").filter(Boolean).pop().replace(/\.git$/, "");
    const repoPath = path.join(__dirname, "../uploads", repoName);

    if (fs.existsSync(repoPath)) {
        fs.rmSync(repoPath, { recursive: true, force: true });
    }

    await git.clone(repoUrl, repoPath);

    return {
        repoName,
        repoPath
    };
}

module.exports = {
    cloneRepository
};
