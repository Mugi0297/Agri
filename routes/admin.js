const express = require('express');
const { randomUUID } = require('crypto');
const { readJson } = require('../utils/jsonStore');
const { readRuntime, updateRuntime } = require('../utils/runtimeStore');
const asyncRoute = require('../utils/asyncRoute');
const { requireSession, requireAdmin } = require('../utils/sessionAuth');
const { sanitizeUser } = require('../utils/authHelper');
const { ensureUsersSeeded } = require('./auth');

const router = express.Router();

if (process.env.NODE_ENV === 'production') {
  router.use(requireSession);
  router.use((req, res, next) => {
    if (req.method === 'POST' && req.path === '/notifications' && req.authUser.role === 'officer') {
      return next();
    }
    return requireAdmin(req, res, next);
  });
}

router.get('/overview', asyncRoute(async (_req, res) => {
  const users = (await ensureUsersSeeded()).map(sanitizeUser);
  const requests = await readRuntime('runtime-requests.json', 'initial-requests.json') || [];
  const notifications = await readRuntime('runtime-notifications.json', 'initial-notifications.json') || [];
  const schemes = await readRuntime('runtime-schemes.json', 'schemes.json') || [];
  const localities = readJson('localities.json') || [];
  const crops = readJson('crops.json') || [];

  const stats = {
    total_users: users.length,
    farmers_count: users.filter((u) => u.role === 'farmer').length,
    officers_count: users.filter((u) => u.role === 'officer').length,
    total_requests: requests.length,
    pending_requests: requests.filter((r) => r.status === 'pending').length,
    resolved_requests: requests.filter((r) => r.status === 'resolved').length,
    notifications_count: notifications.length,
    schemes_count: schemes.length,
    localities_count: localities.length,
    crops_count: crops.length
  };

  res.json({ ok: true, stats, users });
}));

router.post('/notifications', asyncRoute(async (req, res) => {
  const { type, locality, title_en, title_ta, message_en, message_ta, author } = req.body || {};
  if (!title_en || !message_en) {
    return res.status(400).json({ ok: false, error: 'English title and message are required.' });
  }
  const item = {
    id: `NOTIF-${randomUUID()}`,
    type: ['advisory', 'scheme', 'tip', 'alert'].includes(type) ? type : 'tip',
    locality: String(locality || 'All Theni District Blocks').trim(),
    title_en: String(title_en).trim(),
    title_ta: String(title_ta || title_en).trim(),
    message_en: String(message_en).trim(),
    message_ta: String(message_ta || message_en).trim(),
    author: String(author || 'Theni District Agriculture Office').trim(),
    created_at: new Date().toISOString()
  };
  await updateRuntime('runtime-notifications.json', 'initial-notifications.json', (list) => [item, ...list]);
  return res.status(201).json({ ok: true, notification: item });
}));

router.delete('/notifications/:id', asyncRoute(async (req, res) => {
  let deleted = false;
  await updateRuntime('runtime-notifications.json', 'initial-notifications.json', (list) => {
    const filtered = list.filter((n) => n.id !== req.params.id);
    deleted = filtered.length !== list.length;
    return deleted ? filtered : undefined;
  });
  if (!deleted) return res.status(404).json({ ok: false, error: 'Notification not found.' });
  return res.json({ ok: true });
}));

router.post('/schemes', asyncRoute(async (req, res) => {
  const { category, name_en, name_ta, subsidy_en, subsidy_ta, relevance_theni_en, eligibility_en, apply_where_en } =
    req.body || {};
  if (!name_en || !subsidy_en) {
    return res.status(400).json({ ok: false, error: 'Scheme name and subsidy description are required.' });
  }
  const newScheme = {
    id: `scheme-${randomUUID()}`,
    category: String(category || 'State Development').trim(),
    category_ta: String(category || 'மாநில வளர்ச்சித் திட்டம்').trim(),
    name_en: String(name_en).trim(),
    name_ta: String(name_ta || name_en).trim(),
    subsidy_en: String(subsidy_en).trim(),
    subsidy_ta: String(subsidy_ta || subsidy_en).trim(),
    relevance_theni_en: String(relevance_theni_en || 'Applicable to verified Theni District farmers.').trim(),
    relevance_theni_ta: String(relevance_theni_en || 'தேனி மாவட்ட விவசாயிகளுக்குப் பொருந்தும்.').trim(),
    eligibility_en: String(eligibility_en || 'Valid Aadhaar, Chitta, Adangal in Theni District.').trim(),
    eligibility_ta: String(eligibility_en || 'தேனி மாவட்ட சிட்டா, அடங்கல் மற்றும் ஆதார் தேவை.').trim(),
    documents_en: 'Aadhaar Card, Chitta, Adangal, Bank Passbook',
    documents_ta: 'ஆதார் அட்டை, சிட்டா, அடங்கல், வங்கிப் புத்தகம்',
    apply_where_en: String(apply_where_en || 'Block Agriculture Extension Centre, Theni District').trim(),
    apply_where_ta: String(apply_where_en || 'வட்டார வேளாண்மை விரிவாக்க மையம், தேனி').trim(),
    official_url: 'https://www.tnagrisnet.tn.gov.in/'
  };
  await updateRuntime('runtime-schemes.json', 'schemes.json', (schemes) => [newScheme, ...schemes]);
  return res.status(201).json({ ok: true, scheme: newScheme });
}));

router.patch('/market-reference/:id', asyncRoute(async (req, res) => {
  const minP = Number(req.body?.min_price);
  const modalP = Number(req.body?.modal_price);
  const maxP = Number(req.body?.max_price);
  if (!Number.isFinite(minP) || !Number.isFinite(modalP) || !Number.isFinite(maxP) || minP < 0 || modalP < minP || maxP < modalP) {
    return res.status(400).json({
      ok: false,
      error: 'Enter valid prices where min <= modal <= max.',
      error_ta: 'சரியான விலைகளை உள்ளிடவும் (குறைந்த <= சராசரி <= அதிகபட்ச விலை).'
    });
  }
  let rate;
  let datasetExists = false;
  await updateRuntime('runtime-market.json', 'market-reference.json', (refData) => {
    datasetExists = Array.isArray(refData?.rates);
    if (!datasetExists) return;
    rate = refData.rates.find((record) => record.id === req.params.id);
    if (!rate) return;
    Object.assign(rate, { min_price: minP, modal_price: modalP, max_price: maxP });
    refData.reference_date = new Date().toISOString().slice(0, 10);
    return refData;
  });
  if (!datasetExists) return res.status(404).json({ ok: false, error: 'Market reference dataset not found.' });
  if (!rate) return res.status(404).json({ ok: false, error: 'Commodity rate record not found.' });
  return res.json({ ok: true, rate });
}));

module.exports = router;
