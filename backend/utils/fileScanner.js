const fs = require("fs");
const path = require("path");

const {
  IGNORE_FOLDERS,
  CODE_EXTENSIONS
} = require("./constants");

function scanDirectory(dirPath) {
  let files = [];

  const items = fs.readdirSync(dirPath);

  for (const item of items) {
    const fullPath = path.join(dirPath, item);
    const stats = fs.statSync(fullPath);

    if (stats.isDirectory()) {
      if (IGNORE_FOLDERS.includes(item)) continue;

      files = files.concat(scanDirectory(fullPath));
    } else {
      const ext = path.extname(item);

      if (CODE_EXTENSIONS.includes(ext)) {
        files.push({
          path: fullPath,
          extension: ext
        });
      }
    }
  }

  return files;
}

module.exports = scanDirectory;