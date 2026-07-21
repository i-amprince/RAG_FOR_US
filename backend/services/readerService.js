const readFiles = require("../utils/fileReader");

function readRepository(files) {
    return readFiles(files);
}

module.exports = {
    readRepository
};