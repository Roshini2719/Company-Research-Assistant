exports.escapeHtml = (str) => {
    if (typeof str !== "string") return "";
    return str
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
};

exports.safeJsonParse = (str, fallback = {}) => {
    try {
        return JSON.parse(str);
    } catch (err) {
        return fallback;
    }
};
