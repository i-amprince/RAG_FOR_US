const fs = require("fs");

function readFiles(files) {
  return files.map(file => {
    const content = fs.readFileSync(file.path, "utf8");

    return {
      ...file,
      content
    };
  });
}

module.exports = readFiles;