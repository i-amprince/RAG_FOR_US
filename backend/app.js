const express = require("express");
const cors = require("cors");

const app = express();

const repoRoutes = require("./routes/repoRoutes");

app.use(cors());
app.use(express.json());

app.use("/api/repo", repoRoutes);
app.get("/", (req, res) => {
    res.send("RAG Backend Running 🚀");
});



module.exports = app;