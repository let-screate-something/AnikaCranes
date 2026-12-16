"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.safeEqual = safeEqual;
exports.createSessionToken = createSessionToken;
exports.verifySessionToken = verifySessionToken;
exports.issueSession = issueSession;
exports.clearSession = clearSession;
exports.requireAdmin = requireAdmin;
const node_crypto_1 = require("node:crypto");
const cookieName = "anika_admin_session";
const sessionSeconds = 8 * 60 * 60;
function signature(value, secret) {
    return (0, node_crypto_1.createHmac)("sha256", secret).update(value).digest("base64url");
}
function safeEqual(left, right) {
    const leftHash = (0, node_crypto_1.createHash)("sha256").update(left).digest();
    const rightHash = (0, node_crypto_1.createHash)("sha256").update(right).digest();
    return (0, node_crypto_1.timingSafeEqual)(leftHash, rightHash);
}
function createSessionToken(email, secret, now = Date.now()) {
    const payload = Buffer.from(JSON.stringify({ email, exp: Math.floor(now / 1000) + sessionSeconds })).toString("base64url");
    return `${payload}.${signature(payload, secret)}`;
}
function verifySessionToken(token, secret, now = Date.now()) {
    if (!token)
        return undefined;
    const [payload, providedSignature, extra] = token.split(".");
    if (!payload || !providedSignature || extra)
        return undefined;
    if (!safeEqual(providedSignature, signature(payload, secret)))
        return undefined;
    try {
        const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
        if (typeof parsed.email !== "string" || typeof parsed.exp !== "number" || parsed.exp <= Math.floor(now / 1000))
            return undefined;
        return parsed.email;
    }
    catch {
        return undefined;
    }
}
function issueSession(res, email, secret, secure, sameSite = secure ? "none" : "strict") {
    res.cookie(cookieName, createSessionToken(email, secret), {
        httpOnly: true,
        secure,
        sameSite,
        path: "/",
        maxAge: sessionSeconds * 1000,
    });
}
function clearSession(res, secure, sameSite = secure ? "none" : "strict") {
    res.clearCookie(cookieName, { httpOnly: true, secure, sameSite, path: "/" });
}
function requireAdmin(secret, adminEmail) {
    return (req, res, next) => {
        const email = verifySessionToken(req.cookies?.[cookieName], secret);
        if (!email || email.toLowerCase() !== adminEmail.toLowerCase()) {
            res.status(401).json({ error: "Admin session required." });
            return;
        }
        next();
    };
}
