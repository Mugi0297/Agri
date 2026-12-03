(function () {
  const FEATURED = [
    {
      icon: '🌱',
      href: 'crop-recommendation.html',
      en: 'AI Crop Recommendation',
      ta: 'AI பயிர் பரிந்துரை',
      desc_en: 'Enter your Theni taluk, soil, season & water source to get top matching crops and NPK doses.',
      desc_ta: 'உங்கள் தேனி பகுதி, மண், பருவம் மற்றும் நீர் வசதிக்கு ஏற்ற சிறந்த பயிர்களைத் தேர்ந்தெடுக்க உதவும்.'
    },
    {
      icon: '🔬',
      href: 'disease-detection.html',
      en: 'Crop Disease Detection',
      ta: 'பயிர் நோய் கண்டறிதல்',
      desc_en: 'Upload leaf photos for Gemini Vision diagnosis or browse verified Theni disease treatments.',
      desc_ta: 'இலைப் புகைப்படத்தை பதிவேற்றி நோய் விவரம் மற்றும் இயற்கை/வேதி தீர்வுகளை அறியலாம்.'
    },
    {
      icon: '🧪',
      href: 'soil-fertilizer.html',
      en: 'Soil & Fertilizer Guidance',
      ta: 'மண் & உர வழிகாட்டி',
      desc_en: 'Explore Theni soil types, calculate fertilizer bags per acre & locate local Soil Testing Labs.',
      desc_ta: 'செம்மண், கரிசல், வண்டல் மண் விவரம் மற்றும் ஏக்கர் உர அளவை எளிதாகக் கணக்கிடலாம்.'
    },
    {
      icon: '💬',
      href: 'chatbot.html',
      en: 'AI Agriculture Assistant',
      ta: 'AI வேளாண் உதவியாளர்',
      desc_en: 'Ask simple farming questions anytime in Tamil or English and receive practical guidance.',
      desc_ta: 'விவசாய சந்தேகங்களை தமிழ் அல்லது ஆங்கிலத்தில் கேட்டு உடனடி ஆலோசனை பெறலாம்.'
    }
  ];

  function renderFeaturedServices() {
    const grid = document.getElementById('home-featured-services');
    if (!grid) return;
    const lang = window.TheniI18n.getLang();
    grid.innerHTML = FEATURED.map(
      (f) => `
      <a href="${f.href}" class="card card-hover" style="display:flex;flex-direction:column;justify-content:space-between;gap:10px;">
        <div>
          <div style="font-size:1.85rem;margin-bottom:8px;">${f.icon}</div>
          <h3 style="font-size:1.02rem;color:var(--green-950);margin-bottom:6px;">${lang === 'ta' ? f.ta : f.en}</h3>
          <p style="font-size:0.85rem;color:var(--slate-600);">${lang === 'ta' ? f.desc_ta : f.desc_en}</p>
        </div>
        <span style="font-size:0.83rem;font-weight:700;color:var(--green-700);">${lang === 'ta' ? 'திறக்க →' : 'Open Tool →'}</span>
      </a>`
    ).join('');
  }

  async function loadHomeWeather() {
    const box = document.getElementById('home-weather-box');
    const badge = document.getElementById('home-weather-badge');
    if (!box || !badge) return;
    const lang = window.TheniI18n.getLang();
    try {
      const data = await window.TheniApp.apiFetch('/api/weather?locality=theni');
      if (data.source === 'live') {
        badge.textContent = lang === 'ta' ? 'நேரடி' : 'LIVE';
        badge.className = 'badge badge-green';
        const c = data.current;
        box.innerHTML = `
          <div style="display:flex;align-items:baseline;gap:12px;margin-bottom:6px;">
            <span style="font-size:2rem;font-weight:800;">${c.temperature_c}°C</span>
            <span>${lang === 'ta' ? c.condition.ta : c.condition.en}</span>
          </div>
          <div style="opacity:0.92;">
            📍 ${lang === 'ta' ? data.locality.name_ta : data.locality.name_en} • 💧 ${c.humidity_pct}% • 💨 ${c.wind_kmh} km/h
          </div>`;
      } else {
        badge.textContent = lang === 'ta' ? 'பருவகால குறிப்பு' : 'BASELINE REF';
        badge.className = 'badge badge-amber';
        const b = data.climate_baseline || { temp_min: 22, temp_max: 34 };
        box.innerHTML = `
          <div>${lang === 'ta' ? 'நேரடி வானிலை சேவை தற்போது இணைப்பில் இல்லை.' : 'Live weather service unreachable right now.'}</div>
          <div style="margin-top:6px;">📍 ${lang === 'ta' ? data.locality.name_ta : data.locality.name_en}: ${b.temp_min}°C – ${b.temp_max}°C</div>`;
      }
    } catch (err) {
      badge.textContent = '--';
      box.innerHTML = `<div style="opacity:0.9;">${window.TheniApp.escapeHtml(err.message)}</div>`;
    }
  }

  async function loadHomeNotifications() {
    const el = document.getElementById('home-notifications-list');
    const badge = document.getElementById('home-status-summary');
    if (!el) return;
    const lang = window.TheniI18n.getLang();
    try {
      const [notifRes, statusRes] = await Promise.all([
        window.TheniApp.apiFetch('/api/notifications'),
        window.TheniApp.apiFetch('/api/ai-status')
      ]);
      const items = (notifRes.notifications || []).slice(0, 3);
      if (badge) {
        const visionOk = statusRes.services?.disease_detection?.status === 'active';
        badge.textContent = visionOk
          ? lang === 'ta' ? 'AI இணைப்பு உள்ளது' : 'AI Connected'
          : lang === 'ta' ? 'தேனி வழிகாட்டி தயார்' : 'Theni Portal Ready';
      }
      el.innerHTML = items
        .map(
          (n) => `
          <div style="padding:11px 13px;border-radius:10px;background:var(--green-50);border:1px solid var(--green-100);">
            <div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:4px;">
              <span class="badge badge-green">${window.TheniApp.escapeHtml(n.type.toUpperCase())}</span>
              <span style="font-size:0.76rem;color:var(--slate-500);">${window.TheniApp.escapeHtml(n.locality)}</span>
            </div>
            <strong style="font-size:0.9rem;color:var(--green-950);">${window.TheniApp.escapeHtml(window.TheniI18n.pick(n, 'title'))}</strong>
            <p style="font-size:0.83rem;color:var(--slate-700);margin-top:3px;">${window.TheniApp.escapeHtml(window.TheniI18n.pick(n, 'message'))}</p>
          </div>`
        )
        .join('');
    } catch (err) {
      el.innerHTML = `<div class="alert alert-error">${window.TheniApp.escapeHtml(err.message)}</div>`;
    }
  }

  function refreshAll() {
    renderFeaturedServices();
    loadHomeWeather();
    loadHomeNotifications();
  }

  document.addEventListener('DOMContentLoaded', () => {
    refreshAll();
    window.addEventListener('theni:langchange', refreshAll);
  });
})();
