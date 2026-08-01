const llmService = require("./llmService");

exports.fetchNews = async (companyName) => {
    return llmService.generateNewsSources(companyName);
};

