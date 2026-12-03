const express = require('express');
const { randomUUID } = require('crypto');
const { readJson } = require('../utils/jsonStore');
const { readRuntime, updateRuntime } = require('../utils/runtimeStore');
const asyncRoute = require('../utils/asyncRoute');

const { requireSession } = require('../utils/sessionAuth');

const router = express.Router();
if (process.env.NODE_ENV === 'production') router.use(requireSession);
const REQUESTS_FILE = 'runtime-requests.json';

const REQUESTS_SEED = 'initial-requests.json';

router.get('/', asyncRoute(async (req, res) => {
  let list = await readRuntime(REQUESTS_FILE, REQUESTS_SEED) || [];
  const { farmer_id, locality_id, status } = req.query;
  const ownerId = req.authUser?.role === 'farmer' ? req.authUser.id : farmer_id;
  if (ownerId) {
    list = list.filter((r) => r.farmer_id === ownerId);
  }
  if (locality_id && locality_id !== 'all') {
    list = list.filter((r) => r.locality_id === locality_id);
  }
  if (status && status !== 'all') {
    list = list.filter((r) => r.status === status);
  }
  list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  res.json({ ok: true, count: list.length, requests: list });
}));

router.post('/', asyncRoute(async (req, res) => {
  const { farmer_id, farmer_name, locality_id, crop, category, priority, subject, description } =
    req.body || {};

  if (!farmer_name || String(farmer_name).trim().length < 2) {
    return res.status(400).json({ ok: false, error: 'Farmer name is required.', error_ta: 'விவசாயி பெயர் அவசியம்.' });
  }
  if (!subject || String(subject).trim().length < 4) {
    return res.status(400).json({ ok: false, error: 'Subject must be at least 4 characters.', error_ta: 'தலைப்பு குறைந்தது 4 எழுத்துகள் இருக்க வேண்டும்.' });
  }
  if (!description || String(description).trim().length < 8) {
    return res.status(400).json({ ok: false, error: 'Description must be at least 8 characters.', error_ta: 'விவரம் குறைந்தது 8 எழுத்துகள் இருக்க வேண்டும்.' });
  }

  const localities = readJson('localities.json') || [];
  const locality = localities.find((l) => l.id === locality_id);
  if (!locality) {
    return res.status(400).json({
      ok: false,
      error: 'Assistance requests must belong to a verified Theni District locality.',
      error_ta: 'தேனி மாவட்டப் பகுதிகளுக்கு மட்டுமே கோரிக்கை அனுப்ப முடியும்.'
    });
  }

  if (req.authUser && req.authUser.role !== 'farmer') {
    return res.status(403).json({ ok: false, error: 'Farmer access is required.' });
  }

  const now = new Date().toISOString();
  const newReq = {
    id: `REQ-${randomUUID()}`,
    farmer_id: req.authUser?.id || farmer_id || 'guest-farmer',
    farmer_name: req.authUser?.name || String(farmer_name).trim(),
    locality_id: locality.id,
    locality_name: locality.name_en,
    crop: String(crop || 'General').trim(),
    category: String(category || 'General Advisory').trim(),
    priority: ['normal', 'high'].includes(priority) ? priority : 'normal',
    subject: String(subject).trim(),
    description: String(description).trim(),
    status: 'pending',
    officer_response: '',
    officer_name: '',
    created_at: now,
    updated_at: now
  };

  await updateRuntime(REQUESTS_FILE, REQUESTS_SEED, (list) => [newReq, ...list]);
  return res.status(201).json({ ok: true, request: newReq });
}));

router.patch('/:id', asyncRoute(async (req, res) => {
  const { id } = req.params;
  const { status, officer_response, officer_name } = req.body || {};
  const validStatuses = ['pending', 'in_review', 'resolved'];

  if (status && !validStatuses.includes(status)) {
    return res.status(400).json({ ok: false, error: 'Invalid status value.' });
  }

  if (req.authUser?.role === 'farmer') {
    return res.status(403).json({ ok: false, error: 'Officer or administrator access is required.' });
  }

  let request;
  await updateRuntime(REQUESTS_FILE, REQUESTS_SEED, (list) => {
    request = list.find((record) => record.id === id);
    if (!request) return;
    if (status) request.status = status;
    if (officer_response !== undefined) request.officer_response = String(officer_response).trim();
    if (req.authUser) request.officer_name = req.authUser.name;
    else if (officer_name) request.officer_name = String(officer_name).trim();
    request.updated_at = new Date().toISOString();
    return list;
  });
  if (!request) return res.status(404).json({ ok: false, error: 'Assistance request not found.' });
  return res.json({ ok: true, request });
}));

module.exports = router;
