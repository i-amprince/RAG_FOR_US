const express = require("express");
const cors = require("cors");

const app = express();

const repoRoutes = require("./routes/repoRoutes");
const { notFoundHandler, errorHandler } = require("./middleware/errorHandler");

app.use(cors());
app.use(express.json({ limit: "1mb" }));

app.use("/api/repo", repoRoutes);
app.get("/", (req, res) => {
    res.send("RAG Backend Running 🚀");
});
app.use(notFoundHandler);
app.use(errorHandler);


module.exports = app;
