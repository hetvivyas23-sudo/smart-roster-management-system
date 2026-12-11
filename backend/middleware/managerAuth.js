const crypto = require("crypto");

function managerAuth(req, res, next) {
    // Allow public read-only access
    if (["GET", "HEAD", "OPTIONS"].includes(req.method)) {
        return next();
    }

    const managerPassword = process.env.MANAGER_PASSWORD;

    // Block modifications if authorization is not configured
    if (!managerPassword) {
        return res.status(503).json({
            message: "Manager authorization is not configured."
        });
    }

    const providedPassword = req.get("X-Manager-Password") || "";

    const expectedHash = crypto
        .createHash("sha256")
        .update(managerPassword)
        .digest();

    const providedHash = crypto
        .createHash("sha256")
        .update(providedPassword)
        .digest();

    const isAuthorized = crypto.timingSafeEqual(
        expectedHash,
        providedHash
    );

    if (!isAuthorized) {
        return res.status(401).json({
            message: "Manager authorization required."
        });
    }

    next();
}

module.exports = managerAuth;