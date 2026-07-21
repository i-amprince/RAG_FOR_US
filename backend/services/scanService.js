const scanDirectory = require("../utils/fileScanner");

function scanRepository(repoPath) {
    return scanDirectory(repoPath);
}

module.exports = {
    scanRepository
};