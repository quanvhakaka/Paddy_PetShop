const crypto = require('crypto');

const ADMIN_ROLE_ID = '1';
const TOKEN_TTL_SECONDS = Number(process.env.AUTH_TOKEN_TTL || 60 * 60 * 8);
const SCRYPT_KEYLEN = 64;

const getSecret = () => {
    const secret = process.env.AUTH_SECRET;
    if (secret && secret.length >= 32) {
        return secret;
    }
    if (process.env.NODE_ENV === 'production') {
        throw new Error('AUTH_SECRET must be set to at least 32 characters in production');
    }
    if (!getSecret.devSecret) {
        getSecret.devSecret = crypto.randomBytes(32).toString('hex');
        console.warn('AUTH_SECRET is not set: using a temporary development secret. Tokens are invalidated on restart.');
    }
    return getSecret.devSecret;
};

const base64url = (buf) => Buffer.from(buf).toString('base64url');

const sign = (payloadB64) =>
    crypto.createHmac('sha256', getSecret()).update(payloadB64).digest('base64url');

const createToken = (payload) => {
    const body = { ...payload, exp: Math.floor(Date.now() / 1000) + TOKEN_TTL_SECONDS };
    const payloadB64 = base64url(JSON.stringify(body));
    return `${payloadB64}.${sign(payloadB64)}`;
};

const verifyToken = (token) => {
    if (typeof token !== 'string' || !token.includes('.')) return null;
    const [payloadB64, signature] = token.split('.');
    if (!payloadB64 || !signature) return null;

    const expected = Buffer.from(sign(payloadB64));
    const provided = Buffer.from(signature);
    if (expected.length !== provided.length || !crypto.timingSafeEqual(expected, provided)) {
        return null;
    }

    try {
        const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
        if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) return null;
        return payload;
    } catch (e) {
        return null;
    }
};

const hashPassword = (password) =>
    new Promise((resolve, reject) => {
        const salt = crypto.randomBytes(16);
        crypto.scrypt(password, salt, SCRYPT_KEYLEN, (err, derived) => {
            if (err) return reject(err);
            resolve(`scrypt$${salt.toString('hex')}$${derived.toString('hex')}`);
        });
    });

const isHashedPassword = (stored) => typeof stored === 'string' && stored.startsWith('scrypt$');

const verifyPassword = (password, stored) =>
    new Promise((resolve, reject) => {
        if (!isHashedPassword(stored)) return resolve(false);
        const [, saltHex, hashHex] = stored.split('$');
        if (!saltHex || !hashHex) return resolve(false);
        crypto.scrypt(password, Buffer.from(saltHex, 'hex'), SCRYPT_KEYLEN, (err, derived) => {
            if (err) return reject(err);
            const expected = Buffer.from(hashHex, 'hex');
            resolve(expected.length === derived.length && crypto.timingSafeEqual(expected, derived));
        });
    });

const authenticate = (req, res, next) => {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : null;
    req.user = token ? verifyToken(token) : null;
    next();
};

const requireAuth = (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({ success: false, message: 'Bạn cần đăng nhập để thực hiện thao tác này' });
    }
    next();
};

const requireAdmin = (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({ success: false, message: 'Bạn cần đăng nhập để thực hiện thao tác này' });
    }
    if (req.user.roleId !== ADMIN_ROLE_ID) {
        return res.status(403).json({ success: false, message: 'Bạn không có quyền thực hiện thao tác này' });
    }
    next();
};

// Allows a user to access only their own resources; admins can access any.
const requireSelfOrAdmin = (paramName) => (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({ success: false, message: 'Bạn cần đăng nhập để thực hiện thao tác này' });
    }
    if (req.user.roleId === ADMIN_ROLE_ID || req.user.id === String(req.params[paramName])) {
        return next();
    }
    return res.status(403).json({ success: false, message: 'Bạn không có quyền truy cập dữ liệu này' });
};

module.exports = {
    ADMIN_ROLE_ID,
    createToken,
    verifyToken,
    hashPassword,
    verifyPassword,
    isHashedPassword,
    authenticate,
    requireAuth,
    requireAdmin,
    requireSelfOrAdmin
};
