const { processRepository } = require("../services/repoService");

const cloneRepo = async (req, res) => {
    try {
        const { repoUrl } = req.body;

        if (!repoUrl) {
            return res.status(400).json({
                message: "Repository URL required"
            });
        }

        const result = await processRepository(repoUrl);

        res.json(result);

    } catch (err) {
        res.status(500).json({
            message: err.message
        });
    }
};

module.exports = { cloneRepo };