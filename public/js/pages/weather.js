(function () {
  const GUIDE = {
    what_en: 'Shows live temperature, humidity, wind, and rainfall forecast for your Theni taluk.',
    what_ta: 'உங்கள் தேனி பகுதியின் வெப்பநிலை, ஈரப்பதம், காற்று மற்றும் மழை முன்னறிவிப்பைக் காட்டும்.',
    why_en: 'Spraying pesticides before rain wastes money and washes medicine off leaves.',
    why_ta: 'மழைக்கு முன் மருந்து தெளித்தால் பயனில்லாமல் போய் செலவு வீணாகும்.',
    how_en: 'Tap your Theni locality pill below to view today’s weather and 7-day forecast.',
    how_ta: 'கீழே உள்ள உங்கள் தேனி பகுதியின் பொத்தானைத் தட்டி 7 நாள் வானிலையைப் பார்க்கவும்.',
    result_en: 'Clear sunny, rainy, cloudy, and windy spray guidance tailored to your block.',
    result_ta: 'மருந்து தெளிக்கலாமா, பாசனம் செய்யலாமா என்ற எளிய ஆலோசனை கிடைக்கும்.'
  };

  let activeId = 'theni';

  function weatherVisual(icon) {
    const map = {
      sun: { emoji: '☀️', color: '#fef9c3', label_en: 'Sunny / Clear', label_ta: 'வெயில் / தெளிவு' },
      'cloud-sun': { emoji: '⛅', color: '#eff6ff', label_en: 'Partly Cloudy', label_ta: 'ஓரளவு மேகமூட்டம்' },
      cloud: { emoji: '☁️', color: '#f1f5f9', label_en: 'Cloudy', label_ta: 'மேகமூட்டம்' },
      mist: { emoji: '🌫️', color: '#f1f5f9', label_en: 'Mist / Fog', label_ta: 'பனிமூட்டம்' },
      drizzle: { emoji: '🌦️', color: '#eff6ff', label_en: 'Light Rain', label_ta: 'தூறல் மழை' },
      rain: { emoji: '🌧️', color: '#dbeafe', label_en: 'Rainy', label_ta: 'மழை' },
      storm: { emoji: '⛈️', color: '#fee2e2', label_en: 'Thunderstorm', label_ta: 'இடி மழை' }
    };
    return map[icon] || map['cloud-sun'];
  }

  async function initLocalities() {
    const pills = document.getElementById('weather-locality-pills');
    const lang = window.TheniI18n.getLang();
    try {
      const data = await window.TheniApp.apiFetch('/api/localities');
      pills.innerHTML = (data.localities || [])
        .map(
          (l) =>
            `<button type="button" class="pill-btn ${l.id === activeId ? 'active' : ''}" data-loc="${l.id}">
              📍 ${window.TheniApp.escapeHtml(lang === 'ta' ? l.name_ta : l.name_en)}
            </button>`
        )
        .join('');

      pills.querySelectorAll('.pill-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeId = btn.getAttribute('data-loc');
          pills.querySelectorAll('.pill-btn').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          loadWeather(activeId);
        });
      });
    } catch {
      pills.innerHTML = `<button type="button" class="pill-btn active" data-loc="theni">📍 ${lang === 'ta' ? 'தேனி' : 'Theni'}</button>`;
    }
  }

  async function loadWeather(locId) {
    const alertEl = document.getElementById('weather-status-alert');
    const mainGrid = document.getElementById('weather-main-grid');
    const forecastGrid = document.getElementById('weather-forecast-grid');
    const lang = window.TheniI18n.getLang();

    mainGrid.innerHTML = `<div class="card">${window.TheniI18n.t('common_loading')}</div>`;
    forecastGrid.innerHTML = '';

    try {
      const data = await window.TheniApp.apiFetch(`/api/weather?locality=${encodeURIComponent(locId)}`);
      const loc = data.locality;
      const locName = lang === 'ta' ? loc.name_ta : loc.name_en;

      if (data.source === 'live') {
        alertEl.innerHTML = `
          <div class="alert alert-success">
            <span>🛰️</span>
            <div>
              <strong>${lang === 'ta' ? 'நேரடி வானிலை (Open-Meteo)' : window.TheniApp.escapeHtml(data.provider)}</strong> — ${window.TheniApp.escapeHtml(locName)} (${loc.elevation_m}m)
            </div>
          </div>`;

        const c = data.current;
        const vis = weatherVisual(c.condition?.icon);
        const advs = lang === 'ta' ? data.advisory.ta : data.advisory.en;

        mainGrid.innerHTML = `
          <div class="card">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
              <div>
                <span class="badge badge-green" style="margin-bottom:8px;">${window.TheniI18n.t('badge_live')}</span>
                <h2 style="font-size:2.5rem;color:var(--green-900);line-height:1.1;">${c.temperature_c}°C</h2>
                <p style="font-size:1.05rem;font-weight:700;margin:6px 0 12px;">${window.TheniApp.escapeHtml(lang === 'ta' ? c.condition.ta : c.condition.en)}</p>
              </div>
              <div style="width:74px;height:74px;border-radius:18px;background:${vis.color};display:grid;place-items:center;font-size:2.5rem;">${vis.emoji}</div>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;font-size:0.9rem;">
              <div>💧 ${lang === 'ta' ? 'ஈரப்பதம்' : 'Humidity'}: <strong>${c.humidity_pct}%</strong></div>
              <div>🌡️ ${lang === 'ta' ? 'உணர் வெப்பம்' : 'Feels Like'}: <strong>${c.feels_like_c}°C</strong></div>
              <div>💨 ${lang === 'ta' ? 'காற்று வேகம்' : 'Wind'}: <strong>${c.wind_kmh} ${lang === 'ta' ? 'கி.மீ/மணி' : 'km/h'}</strong></div>
              <div>🌧️ ${lang === 'ta' ? 'மழை' : 'Rainfall'}: <strong>${c.precipitation_mm} ${lang === 'ta' ? 'மி.மீ' : 'mm'}</strong></div>
            </div>
            <p style="font-size:0.82rem;color:var(--slate-500);margin-top:12px;">💧 ${lang === 'ta' ? loc.water_sources_ta : loc.water_sources_en}</p>
          </div>

          <div class="card">
            <h3 style="margin-bottom:10px;">🌿 ${lang === 'ta' ? 'பயிர் பாதுகாப்பு & பாசன ஆலோசனை' : 'Field Spray & Irrigation Advisory'}</h3>
            <div style="display:flex;flex-direction:column;gap:10px;">
              ${advs.map((a) => `<div class="alert alert-info" style="font-size:0.88rem;">${window.TheniApp.escapeHtml(a)}</div>`).join('')}
            </div>
            <p style="font-size:0.82rem;color:var(--slate-600);margin-top:12px;">
              <strong>${lang === 'ta' ? 'வேளாண் அலுவலகம்' : 'Local Agri Office'}:</strong> ${window.TheniApp.escapeHtml(lang === 'ta' ? loc.agri_office_ta : loc.agri_office_en)}
            </p>
          </div>
        `;

        forecastGrid.innerHTML = (data.daily || [])
          .map((d) => {
            const dVis = weatherVisual(d.condition?.icon);
            return `
              <div class="card" style="padding:14px;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                  <div style="font-weight:700;font-size:0.88rem;color:var(--green-900);">${d.date}</div>
                  <span style="font-size:1.5rem;">${dVis.emoji}</span>
                </div>
                <div style="font-size:0.84rem;color:var(--slate-700);margin-bottom:6px;">${window.TheniApp.escapeHtml(lang === 'ta' ? d.condition.ta : d.condition.en)}</div>
                <div style="font-size:0.92rem;"><strong>${d.temp_max_c}°C</strong> / ${d.temp_min_c}°C</div>
                <div style="font-size:0.8rem;color:var(--blue-600);margin-top:4px;">🌧️ ${d.rain_mm} mm (${d.rain_prob_pct ?? 0}%)</div>
              </div>`;
          })
          .join('');
      } else {
        alertEl.innerHTML = `
          <div class="alert alert-warn">
            <span>⚠️</span>
            <div><strong>${window.TheniApp.escapeHtml(lang === 'ta' ? data.message_ta : data.message_en)}</strong></div>
          </div>`;

        const b = data.climate_baseline;
        mainGrid.innerHTML = `
          <div class="card">
            <span class="badge badge-amber" style="margin-bottom:8px;">${lang === 'ta' ? 'பருவகால குறிப்பு (நேரடி அல்ல)' : 'SEASONAL BASELINE (NOT LIVE)'}</span>
            <h3>${window.TheniApp.escapeHtml(locName)}</h3>
            <div style="display:flex;gap:12px;margin:12px 0;font-size:1.5rem;">☀️ ⛅ 🌧️ 💨</div>
            <p>${lang === 'ta' ? 'வழக்கமான வெப்பநிலை' : 'Normal Temperature Range'}: <strong>${b.temp_min}°C – ${b.temp_max}°C</strong></p>
            <p>${lang === 'ta' ? 'ஆண்டு சராசரி மழை' : 'Average Annual Rainfall'}: <strong>${b.avg_rain_mm} mm</strong></p>
            <p style="font-size:0.85rem;color:var(--slate-600);margin-top:8px;">💧 ${window.TheniApp.escapeHtml(lang === 'ta' ? loc.water_sources_ta : loc.water_sources_en)}</p>
          </div>
          <div class="card">
            <h3>${lang === 'ta' ? 'உள்ளூர் வேளாண் அலுவலகம்' : 'Local Agri Office'}</h3>
            <p style="margin-top:8px;">${window.TheniApp.escapeHtml(lang === 'ta' ? loc.agri_office_ta : loc.agri_office_en)}</p>
            <p style="font-size:0.86rem;color:var(--slate-600);margin-top:8px;"><strong>${lang === 'ta' ? 'முக்கிய பயிர்கள்' : 'Major Crops'}:</strong> ${loc.major_crops.join(', ')}</p>
          </div>
        `;
        forecastGrid.innerHTML = `<p style="color:var(--slate-500);">${lang === 'ta' ? '7 நாள் வானிலைக்கு நேரடி இணைய இணைப்பு தேவை.' : '7-day forecast requires live connection to Open-Meteo.'}</p>`;
      }
    } catch (err) {
      alertEl.innerHTML = `<div class="alert alert-error">${window.TheniApp.escapeHtml(err.message)}</div>`;
    }
  }

  function refreshAll() {
    window.TheniApp.renderFarmerGuide('weather-guide', GUIDE);
    initLocalities();
    loadWeather(activeId);
  }

  document.addEventListener('DOMContentLoaded', () => {
    refreshAll();
    window.addEventListener('theni:langchange', refreshAll);
  });
})();
