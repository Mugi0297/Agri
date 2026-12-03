const test = require('node:test');
const assert = require('node:assert/strict');
const { issueSessionToken, verifySessionToken, requireSession, requireAdmin } = require('../utils/sessionAuth');

function responseRecorder() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    }
  };
}

test('signed sessions carry an identity and role that can be verified', () => {
  const token = issueSessionToken({ id: 'farmer-42', role: 'farmer', name: 'Farmer' });
  assert.deepEqual(verifySessionToken(token), { id: 'farmer-42', role: 'farmer', name: 'Farmer' });
});

test('tampered, expired, malformed, and unrecognized-role sessions are rejected', () => {
  const token = issueSessionToken({ id: 'farmer-42', role: 'farmer', name: 'Farmer' });
  const [payload, signature] = token.split('.');
  assert.equal(verifySessionToken(`${payload}x.${signature}`), null);
  assert.equal(verifySessionToken('not-a-session-token'), null);
  assert.equal(verifySessionToken(issueSessionToken({ id: 'old', role: 'farmer', name: 'Old' }, 0)), null);
  assert.equal(verifySessionToken(issueSessionToken({ id: 'bad', role: 'buyer', name: 'Bad' })), null);
});

test('session middleware rejects missing credentials and attaches verified identity', () => {
  const unauthorized = responseRecorder();
  requireSession({ get: () => '' }, unauthorized, () => assert.fail('next must not be called'));
  assert.equal(unauthorized.statusCode, 401);

  const token = issueSessionToken({ id: 'farmer-42', role: 'farmer', name: 'Farmer' });
  const req = { get: () => `Bearer ${token}` };
  let called = false;
  requireSession(req, responseRecorder(), () => { called = true; });
  assert.equal(called, true);
  assert.equal(req.authUser.id, 'farmer-42');
});

test('only signed administrator sessions pass administrator authorization', () => {
  const denied = responseRecorder();
  requireAdmin({ authUser: { role: 'farmer' } }, denied, () => assert.fail('next must not be called'));
  assert.equal(denied.statusCode, 403);

  let called = false;
  requireAdmin({ authUser: { role: 'admin' } }, responseRecorder(), () => { called = true; });
  assert.equal(called, true);
});
