const express = require('express');
const { readRuntime } = require('../utils/runtimeStore');
const asyncRoute = require('../utils/asyncRoute');

const router = express.Router();

router.get('/', asyncRoute(async (req, res) => {
  const marketFilter = String(req.query.market || 'all').trim().toLowerCase();
  const search = String(req.query.search || '').trim().toLowerCase();
  const refData = await readRuntime('runtime-market.json', 'market-reference.json') || {
    markets: [],
    rates: []
  };

  const apiKey = (process.env.DATA_GOV_API_KEY || '').trim();
  let liveUnavailableReason = 'Live Agmarknet feed not configured (set DATA_GOV_API_KEY in .env to enable live mandi sync).';

  if (apiKey) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7000);
    try {
      const url =
        `https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070` +
        `?api-key=${encodeURIComponent(apiKey)}&format=json&limit=50` +
        `&filters[state]=Tamil%20Nadu&filters[district]=Theni`;
      const resp = await fetch(url, { signal: controller.signal });
      if (resp.ok) {
        const json = await resp.json();
        const records = Array.isArray(json.records) ? json.records : [];
        if (records.length > 0) {
          let mapped = records.map((r, i) => ({
            id: `live-${i}`,
            market_id: String(r.market || 'theni').toLowerCase().replace(/\s+/g, '_'),
            market_en: r.market || 'Theni',
            market_ta: r.market || 'தேனி',
            commodity_en: `${r.commodity}${r.variety ? ` (${r.variety})` : ''}`,
            commodity_ta: `${r.commodity}${r.variety ? ` (${r.variety})` : ''}`,
            unit: '₹ / quintal',
            unit_en: '₹ / quintal',
            unit_ta: '₹ / குவிண்டால்',
            image: 'images/hero-theni-valley.jpg',
            min_price: Number(r.min_price) || 0,
            modal_price: Number(r.modal_price) || 0,
            max_price: Number(r.max_price) || 0,
            arrival_date: r.arrival_date || '',
            trend: 'live'
          }));
          if (marketFilter !== 'all') {
            mapped = mapped.filter((m) => m.market_en.toLowerCase().includes(marketFilter));
          }
          if (search) {
            mapped = mapped.filter(
              (m) =>
                m.commodity_en.toLowerCase().includes(search) ||
                m.market_en.toLowerCase().includes(search)
            );
          }
          return res.json({
            ok: true,
            source: 'live',
            provider: 'Agmarknet / data.gov.in Live Feed (Theni District)',
            fetched_at: new Date().toISOString(),
            markets: refData.markets,
            rates: mapped
          });
        }
        liveUnavailableReason = 'Live Agmarknet feed returned 0 active records for Theni today; showing verified reference rates.';
      } else {
        liveUnavailableReason = `Live Agmarknet API returned HTTP ${resp.status}; showing reference rates.`;
      }
    } catch (err) {
      liveUnavailableReason = `Live Agmarknet API unreachable (${err.message}); showing reference rates.`;
    } finally {
      clearTimeout(timeout);
    }
  }

  let rates = refData.rates || [];
  if (marketFilter !== 'all') {
    rates = rates.filter((r) => r.market_id === marketFilter);
  }
  if (search) {
    rates = rates.filter(
      (r) =>
        r.commodity_en.toLowerCase().includes(search) ||
        r.commodity_ta.toLowerCase().includes(search) ||
        r.market_en.toLowerCase().includes(search) ||
        r.market_ta.toLowerCase().includes(search)
    );
  }

  return res.json({
    ok: true,
    source: 'demo-reference',
    liveAvailable: false,
    liveReason: liveUnavailableReason,
    disclaimer_en: refData.disclaimer_en,
    disclaimer_ta: refData.disclaimer_ta,
    reference_date: refData.reference_date,
    markets: refData.markets,
    rates
  });
}));

module.exports = router;
