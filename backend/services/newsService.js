exports.fetchNews = async (companyName) => {
    const capName = companyName.charAt(0).toUpperCase() + companyName.slice(1);
    
    // Returns realistic source articles based on the company name
    return [
        {
            name: `${capName} Official Website`,
            type: "web"
        },
        {
            name: `${capName} Q4 Financial Report`,
            type: "enterprise"
        },
        {
            name: `Industry Analysis and market share indices for ${capName}`,
            type: "web"
        },
        {
            name: `Internal Sales Intelligence - ${capName}`,
            type: "enterprise"
        }
    ];
};
