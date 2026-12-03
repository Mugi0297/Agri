(function () {
  const GUIDE = {
    what_en: 'Shows your daily weather, saved crops, market snapshot, and officer tips in one view.',
    what_ta: 'உங்கள் இன்றைய வானிலை, சேமித்த பயிர்கள், சந்தை விலை மற்றும் குறிப்புகளை ஒரே இடத்தில் காட்டும்.',
    why_en: 'Saves time every morning before heading to your farm or mandi.',
    why_ta: 'தினமும் வயலுக்கோ சந்தைக்கோ செல்லும் முன் தேவையான தகவல்களை உடனே அறிய உதவும்.',
    how_en: 'Check your cards below or tap any Quick Access button to run a tool.',
    how_ta: 'கீழே உள்ள அட்டைகளைப் பார்க்கவும் அல்லது விரைவு பொத்தான்களை அழுத்தவும்.',
    result_en: 'Better daily decisions on irrigation, spraying, and crop sales.',
    result_ta: 'பாசனம், மருந்து தெளிப்பு மற்றும் விற்பனையில் சரியான முடிவுகளை எடுக்கலாம்.'
  };

  const SOIL_LABELS = {
    red_loam: { en: 'Red Loamy Soil', ta: 'செம்மண்' },
    alluvial: { en: 'Alluvial Soil', ta: 'வண்டல் மண்' },
    black_cotton: { en: 'Black Cotton Soil', ta: 'கரிசல் மண்' },
    forest_laterite: { en: 'Hill Laterite Soil', ta: 'மலை மண்' },
    sandy_loam: { en: 'Sandy Loam Soil', ta: 'மணல் கலந்த செம்மண்' }
  };

  function getActiveFarmer() {
    return (
      window.TheniApp.getSession() || {
        id: 'farmer-demo-1',
        role: 'farmer',
        name: 'Karthikeyan M.',
        locality_id: 'cumbum',
        locality_name: 'Cumbum',
        soil_type: 'alluvial',
        farm_size_acres: 3.5,
        is_demo: true
      }
    );
  }

  function renderProfileSummary() {
    const user = getActiveFarmer();
    const session = window.TheniApp.getSession();
    const lang = window.TheniI18n.getLang();
    const soilLabel = SOIL_LABELS[user.soil_type]?.[lang] || user.soil_type || '';

    document.getElementById('farmer-greeting').textContent =
      lang === 'ta' ? `வணக்கம், ${user.name}` : `Welcome, ${user.name}`;
    document.getElementById('stat-locality').textContent = user.locality_name || 'Theni';
    document.getElementById('stat-farm').textContent = `${user.farm_size_acres || 2} ${lang === 'ta' ? 'ஏக்கர்' : 'Acres'} • ${soilLabel}`;

    const cta = document.getElementById('farmer-auth-cta');
    if (cta) {
      cta.innerHTML = session
        ? `<span class="badge badge-green">${lang === 'ta' ? 'உள்நுழைந்த நிலை' : 'Signed In'}: ${window.TheniApp.escapeHtml(session.role.toUpperCase())}</span>`
        : `<a href="login.html" class="btn btn-gold btn-sm">${lang === 'ta' ? 'உள்நுழைக / கணக்கு மாற்றுக' : 'Farmer Login / Switch'}</a>`;
    }
  }

  function renderQuickModules() {
    const el = document.getElementById('dash-quick-modules');
    if (!el) return;
    const lang = window.TheniI18n.getLang();
    const items = [
      { href: 'crop-recommendation.html', icon: '🌱', en: 'AI Crop Advice', ta: 'AI பயிர் பரிந்துரை' },
      { href: 'disease-detection.html', icon: '🔬', en: 'Disease Check', ta: 'நோய் கண்டறிதல்' },
      { href: 'major-crops.html', icon: '🌾', en: 'Major Crops', ta: 'தேனி முக்கிய பயிர்கள்' },
      { href: 'farmer-assistance.html', icon: '🤝', en: 'Ask Agri Officer', ta: 'உதவி கோருக' }
    ];
    el.innerHTML = items
      .map(
        (m) => `
        <a href="${m.href}" class="card card-hover" style="padding:14px;display:flex;align-items:center;gap:12px;">
          <span style="font-size:1.6rem;">${m.icon}</span>
          <strong style="font-size:0.92rem;color:var(--green-950);">${lang === 'ta' ? m.ta : m.en}</strong>
        </a>`
      )
      .join('');
  }

  async function loadFarmerWeather() {
    const panel = document.getElementById('farmer-weather-panel');
    if (!panel) return;
    const user = getActiveFarmer();
    const lang = window.TheniI18n.getLang();
    try {
      const data = await window.TheniApp.apiFetch(`/api/weather?locality=${encodeURIComponent(user.locality_id || 'theni')}`);
      if (data.source === 'live') {
        const c = data.current;
        const adv = lang === 'ta' ? data.advisory.ta[0] : data.advisory.en[0];
        panel.innerHTML = `
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:10px;">
            <div>
              <div style="font-size:2rem;font-weight:800;color:var(--green-900);">${c.temperature_c}°C</div>
              <div style="font-size:0.9rem;color:var(--slate-600);">${lang === 'ta' ? c.condition.ta : c.condition.en} • ${lang === 'ta' ? data.locality.name_ta : data.locality.name_en}</div>
            </div>
            <span class="badge badge-green">${lang === 'ta' ? 'நேரடி' : 'LIVE'}</span>
          </div>
          <div style="font-size:0.85rem;margin-bottom:10px;">
            💧 ${lang === 'ta' ? 'ஈரப்பதம்' : 'Humidity'}: ${c.humidity_pct}% |
            💨 ${lang === 'ta' ? 'காற்று' : 'Wind'}: ${c.wind_kmh} ${lang === 'ta' ? 'கி.மீ/மணி' : 'km/h'}
          </div>
          <div class="alert alert-success" style="font-size:0.84rem;">🌿 ${window.TheniApp.escapeHtml(adv)}</div>
        `;
      } else {
        panel.innerHTML = `
          <div class="alert alert-warn" style="font-size:0.85rem;">
            <div>
              ${window.TheniApp.escapeHtml(lang === 'ta' ? data.message_ta : data.message_en)}
              <div style="margin-top:6px;"><strong>${lang === 'ta' ? data.locality.name_ta : data.locality.name_en}:</strong> ${data.climate_baseline.temp_min}°C – ${data.climate_baseline.temp_max}°C</div>
            </div>
          </div>`;
      }
    } catch {
      panel.textContent = lang === 'ta' ? 'வானிலை கிடைக்கவில்லை.' : 'Weather unavailable.';
    }
  }

  function loadSavedCrops() {
    const list = document.getElementById('farmer-saved-crops-list');
    const stat = document.getElementById('stat-saved-crops');
    const saved = window.TheniApp.getSavedCrops();
    if (stat) stat.textContent = String(saved.length);
    if (!list) return;
    const lang = window.TheniI18n.getLang();

    if (!saved.length) {
      list.innerHTML = `
        <div class="alert alert-info" style="font-size:0.86rem;">
          ${lang === 'ta'
            ? 'இதுவரை பயிர் பரிந்துரை சேமிக்கப்படவில்லை. "பயிர் தேடுக" மூலம் உங்கள் நிலத்திற்கு ஏற்ற பயிர்களைச் சேமிக்கவும்.'
            : 'No saved crop plans yet. Click "+ Find Crops" to run AI Crop Recommendation and save your top crops.'}
        </div>`;
      return;
    }

    list.innerHTML = saved
      .slice(0, 4)
      .map(
        (c) => `
        <div style="padding:10px 12px;border:1px solid var(--slate-200);border-radius:10px;display:flex;justify-content:space-between;align-items:center;gap:10px;">
          <div style="display:flex;align-items:center;gap:10px;">
            ${c.image ? `<img src="${window.TheniApp.escapeHtml(c.image)}" alt="" class="thumb-img" />` : ''}
            <div>
              <strong style="font-size:0.9rem;color:var(--green-950);">${window.TheniApp.escapeHtml(lang === 'ta' ? c.name_ta : c.name_en)}</strong>
              <div style="font-size:0.78rem;color:var(--slate-600);">📍 ${window.TheniApp.escapeHtml(c.locality_name || 'Theni')}</div>
            </div>
          </div>
          <span class="badge badge-green">${c.suitability_score || 90}%</span>
        </div>`
      )
      .join('');
  }

  async function loadMarketSnapshot() {
    const el = document.getElementById('farmer-market-list');
    if (!el) return;
    const lang = window.TheniI18n.getLang();
    try {
      const data = await window.TheniApp.apiFetch('/api/market-prices');
      const items = (data.rates || []).slice(0, 4);
      const badgeLabel = data.source === 'live' ? window.TheniI18n.t('badge_live') : window.TheniI18n.t('badge_demo_ref');
      el.innerHTML = items
        .map(
          (r) => `
          <div style="padding:10px 12px;border:1px solid var(--slate-200);border-radius:10px;display:flex;justify-content:space-between;align-items:center;gap:10px;">
            <div style="display:flex;align-items:center;gap:10px;">
              ${r.image ? `<img src="${window.TheniApp.escapeHtml(r.image)}" alt="" class="thumb-img" />` : ''}
              <div>
                <strong style="font-size:0.88rem;">${window.TheniApp.escapeHtml(lang === 'ta' ? r.commodity_ta : r.commodity_en)}</strong>
                <div style="font-size:0.77rem;color:var(--slate-500);">${window.TheniApp.escapeHtml(lang === 'ta' ? r.market_ta : r.market_en)}</div>
              </div>
            </div>
            <div style="text-align:right;">
              <strong style="color:var(--green-800);font-size:0.95rem;">₹${r.modal_price}</strong>
              <div style="font-size:0.72rem;color:var(--slate-500);">${window.TheniApp.escapeHtml(lang === 'ta' ? (r.unit_ta || r.unit) : (r.unit_en || r.unit))} • ${badgeLabel}</div>
            </div>
          </div>`
        )
        .join('');
    } catch {
      el.innerHTML = `<p style="color:var(--slate-500);">Market rates unavailable.</p>`;
    }
  }

  async function loadRequestsCount() {
    const stat = document.getElementById('stat-requests');
    if (!stat) return;
    const user = getActiveFarmer();
    try {
      const data = await window.TheniApp.apiFetch(`/api/requests?farmer_id=${encodeURIComponent(user.id)}`);
      stat.textContent = String((data.requests || []).length);
    } catch (err) {
      stat.textContent = '0';
    }
  }

  async function loadTips() {
    const grid = document.getElementById('farmer-tips-grid');
    if (!grid) return;
    try {
      const data = await window.TheniApp.apiFetch('/api/notifications');
      grid.innerHTML = (data.notifications || [])
        .slice(0, 4)
        .map(
          (n) => `
          <div style="padding:11px 13px;border-radius:10px;background:var(--green-50);border:1px solid var(--green-100);">
            <div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:3px;">
              <span class="badge badge-green">${window.TheniApp.escapeHtml(n.type.toUpperCase())}</span>
              <span style="font-size:0.75rem;color:var(--slate-500);">${window.TheniApp.escapeHtml(n.locality)}</span>
            </div>
            <strong style="font-size:0.89rem;">${window.TheniApp.escapeHtml(window.TheniI18n.pick(n, 'title'))}</strong>
            <p style="font-size:0.82rem;color:var(--slate-700);margin-top:3px;">${window.TheniApp.escapeHtml(window.TheniI18n.pick(n, 'message'))}</p>
          </div>`
        )
        .join('');
    } catch (err) {
      grid.innerHTML = `<div class="alert alert-error">${window.TheniApp.escapeHtml(err.message)}</div>`;
    }
  }

  function init() {
    window.TheniApp.renderFarmerGuide('farmer-dash-guide', GUIDE);
    renderProfileSummary();
    renderQuickModules();
    loadFarmerWeather();
    loadSavedCrops();
    loadMarketSnapshot();
    loadRequestsCount();
    loadTips();
  }

  document.addEventListener('DOMContentLoaded', () => {
    init();
    window.addEventListener('theni:langchange', init);
  });
})();
