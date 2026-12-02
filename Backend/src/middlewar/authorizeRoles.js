function normalizeRole(role) {
    return role === "sales_person" ? "sales" : role;
}

function authorizeRoles(...allowedRoles) {
    const normalizedAllowedRoles = allowedRoles.map(normalizeRole);

    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ message: "Authentication required." });
        }

        if (!normalizedAllowedRoles.includes(normalizeRole(req.user.role))) {
            return res.status(403).json({ message: "You do not have permission to do this." });
        }

        return next();
    };
}

module.exports = authorizeRoles;
