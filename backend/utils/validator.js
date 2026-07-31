exports.isValidEmail = (email) => {
    if (!email || typeof email !== "string") return false;
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

exports.validateRegistration = (body) => {
    const { full_name, email, password, workspace_name } = body;
    if (!full_name || !email || !password || !workspace_name) {
        return "All registration fields (full_name, email, password, workspace_name) are required.";
    }
    if (!exports.isValidEmail(email)) {
        return "Invalid email format.";
    }
    if (password.length < 6) {
        return "Password must be at least 6 characters long.";
    }
    return null;
};
