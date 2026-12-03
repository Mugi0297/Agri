const crypto = require('crypto');

const configuredSecret = process.env.SESSION_SECRET || '';
const missingProductionSecret = process.env.NODE_ENV === 'production' && configuredSecret.length < 32;

function requireSessionConfiguration() {
  if (missingProductionSecret) {
    const error = new Error('Production requires SESSION_SECRET with at least 32 characters.');
    error.status = 503;
    throw error;
  }
}
const secret = configuredSecret || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_SECONDS = 12 * 60 * 60;

function encode(value) {
  return Buffer.from(JSON.stringify(value)).toString('base64url');
}

function sign(payload) {
  return crypto.createHmac('sha256', secret).update(payload).digest('base64url');
}

function issueSessionToken(user, ttlSeconds = TOKEN_TTL_SECONDS) {
  requireSessionConfiguration();
  const now = Math.floor(Date.now() / 1000);
  const payload = encode({
    sub: String(user.id),
    role: user.role,
    name: user.name,
    iat: now,
    exp: now + ttlSeconds
  });
  return `${payload}.${sign(payload)}`;
}

function verifySessionToken(token) {
  if (missingProductionSecret) return null;
  if (typeof token !== 'string' || token.length > 2048) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const expected = Buffer.from(sign(parts[0]));
  const supplied = Buffer.from(parts[1]);
  if (expected.length !== supplied.length || !crypto.timingSafeEqual(expected, supplied)) return null;

  try {
    const payload = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));
    if (
      typeof payload.sub !== 'string' ||
      !['farmer', 'officer', 'admin'].includes(payload.role) ||
      !Number.isInteger(payload.exp) ||
      payload.exp <= Math.floor(Date.now() / 1000)
    ) return null;
    return { id: payload.sub, role: payload.role, name: String(payload.name || '') };
  } catch {
    return null;
  }
}

function requireSession(req, res, next) {
  const authorization = req.get('authorization') || '';
  const match = /^Bearer ([^\s]+)$/.exec(authorization);
  const user = match ? verifySessionToken(match[1]) : null;
  if (!user) {
    return res.status(401).json({
      ok: false,
      error: 'Please sign in to continue.',
      error_ta: 'விசாரணைகளை அணுக உள்நுழையவும்.'
    });
  }
  req.authUser = user;
  return next();
}

function requireAdmin(req, res, next) {
  if (req.authUser?.role !== 'admin') {
    return res.status(403).json({
      ok: false,
      error: 'Administrator access is required.',
      error_ta: 'நிர்வாகி அணுகல் தேவை.'
    });
  }
  return next();
}

module.exports = { requireSessionConfiguration, issueSessionToken, verifySessionToken, requireSession, requireAdmin };
