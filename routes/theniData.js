const express = require('express');
const { readJson } = require('../utils/jsonStore');
const { readRuntime } = require('../utils/runtimeStore');
const asyncRoute = require('../utils/asyncRoute');

const router = express.Router();

router.get('/localities', (_req, res) => {
  const localities = readJson('localities.json') || [];
  res.json({ ok: true, district: 'Theni', state: 'Tamil Nadu', localities });
});

router.get('/crops', (req, res) => {
  let crops = readJson('crops.json') || [];
  const { zone, soil, season, category, status, q } = req.query;
  if (zone) {
    crops = crops.filter((c) => c.best_zones.includes(zone));
  }
  if (soil) {
    crops = crops.filter((c) => c.soils.includes(soil));
  }
  if (season) {
    crops = crops.filter((c) => c.seasons.includes(season) || c.seasons.includes('perennial'));
  }
  if (category && category !== 'all') {
    crops = crops.filter((c) => c.category_key === category);
  }
  if (status && status !== 'all') {
    crops = crops.filter((c) => c.cultivation_status === status);
  }
  if (q && String(q).trim()) {
    const query = String(q).trim().toLowerCase();
    crops = crops.filter(
      (c) =>
        c.name_en.toLowerCase().includes(query) ||
        c.name_ta.toLowerCase().includes(query) ||
        c.suitable_taluks_en.toLowerCase().includes(query) ||
        c.suitable_taluks_ta.toLowerCase().includes(query) ||
        c.category.toLowerCase().includes(query) ||
        c.category_ta.toLowerCase().includes(query)
    );
  }
  res.json({ ok: true, count: crops.length, crops });
});

router.get('/soil-fertilizer', (_req, res) => {
  const data = readJson('soil-fertilizer.json') || {};
  res.json({ ok: true, ...data });
});

router.get('/schemes', asyncRoute(async (req, res) => {
  let schemes = await readRuntime('runtime-schemes.json', 'schemes.json') || [];
  const { category } = req.query;
  if (category && category !== 'all') {
    schemes = schemes.filter((s) => s.category.toLowerCase() === String(category).toLowerCase());
  }
  res.json({ ok: true, count: schemes.length, schemes });
}));

router.get('/notifications', asyncRoute(async (_req, res) => {
  const notifications = await readRuntime('runtime-notifications.json', 'initial-notifications.json') || [];
  res.json({ ok: true, count: notifications.length, notifications });
}));

router.get('/disease-guides', (_req, res) => {
  const guides = readJson('disease-guides.json') || [];
  res.json({ ok: true, count: guides.length, guides });
});

module.exports = router;
