const { RecursiveCharacterTextSplitter } = require("@langchain/textsplitters");

const textSplitter = new RecursiveCharacterTextSplitter({
  chunkSize: 1000,
  chunkOverlap: 200,
});

async function chunkFiles(files) {
  const chunks = [];

  for (const file of files) {
    const documents = await textSplitter.createDocuments(
      [file.content],
      [
        {
          filePath: file.path,
          extension: file.extension,
        },
      ]
    );

    documents.forEach((doc, index) => {
      chunks.push({
        id: `${file.path}-${index}`,
        filePath: file.path,
        extension: file.extension,
        chunkIndex: index,
        content: doc.pageContent,
        metadata: doc.metadata,
      });
    });
  }

  return chunks;
}

module.exports = {
  chunkFiles,
};