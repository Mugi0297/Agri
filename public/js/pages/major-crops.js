(function () {
  const GUIDE = {
    what_en: 'A complete guide to 35 crops suitable across Theni District taluks and hill pockets.',
    what_ta: 'தேனி மாவட்ட வட்டாரங்கள் மற்றும் மலைப்பகுதிகளுக்கு ஏற்ற 35 பயிர்களின் முழு வழிகாட்டி.',
    why_en: 'Helps farmers compare duration, soil, water needs, fertilizer, and diseases before sowing.',
    why_ta: 'விதைப்பதற்கு முன் பயிர் காலம், மண், நீர், உரம் மற்றும் நோய்களை அறிந்துகொள்ள உதவுகிறது.',
    how_en: 'Type an English or Tamil crop name in the search box, or pick a category pill.',
    how_ta: 'தேடல் பெட்டியில் தமிழ் அல்லது ஆங்கிலப் பெயரைத் தட்டச்சு செய்யவும் அல்லது பிரிவைத் தேர்ந்தெடுக்கவும்.',
    result_en: 'Clear crop cards with suitable taluks, NPK dosage, disease alerts, and harvest timing.',
    result_ta: 'உங்கள் பகுதிக்குப் பொருந்தும் பயிர் சாகுபடி, உரம் மற்றும் அறுவடை விவரங்கள் கிடைக்கும்.'
  };

  let activeCat = 'all';

  const SOIL_MAP = {
    red_loam: { en: 'Red Loam', ta: 'செம்மண்' },
    alluvial: { en: 'Alluvial', ta: 'வண்டல் மண்' },
    black_cotton: { en: 'Black Cotton', ta: 'கரிசல் மண்' },
    forest_laterite: { en: 'Hill Laterite', ta: 'மலை மண்' },
    sandy_loam: { en: 'Sandy Loam', ta: 'மணல் கலந்த செம்மண்' }
  };

  const SEASON_MAP = {
    kuruvai: { en: 'Kuruvai', ta: 'குறுவை' },
    samba: { en: 'Samba', ta: 'சம்பா' },
    summer: { en: 'Summer', ta: 'கோடை' },
    perennial: { en: 'Perennial', ta: 'பல்லாண்டு' }
  };

  const WATER_MAP = {
    low: { en: 'Low / Rainfed', ta: 'குறைவு / மானாவாரி' },
    medium: { en: 'Medium / Drip', ta: 'மிதமான / சொட்டு நீர்' },
    high: { en: 'High / Canal', ta: 'அதிக / கால்வாய் பாசனம்' }
  };

  async function loadCrops() {
    const grid = document.getElementById('major-crops-grid');
    const countBar = document.getElementById('crops-count-bar');
    if (!grid) return;

    const lang = window.TheniI18n.getLang();
    const q = document.getElementById('crops-search-input')?.value || '';
    const status = document.getElementById('crops-scope-select')?.value || 'all';

    try {
      const data = await window.TheniApp.apiFetch(
        `/api/crops?category=${encodeURIComponent(activeCat)}&status=${encodeURIComponent(status)}&q=${encodeURIComponent(q)}`
      );
      const crops = data.crops || [];
      if (countBar) {
        countBar.textContent =
          lang === 'ta'
            ? `காட்டப்படும் பயிர்கள்: ${crops.length}`
            : `Showing ${crops.length} verified crop profile(s) for Theni District`;
      }

      if (!crops.length) {
        grid.innerHTML = `<div class="card" style="grid-column:1/-1;"><p>${lang === 'ta' ? 'உங்கள் தேடலுக்குப் பொருந்தும் பயிர்கள் இல்லை.' : 'No crops match your search or filter.'}</p></div>`;
        return;
      }

      grid.innerHTML = crops
        .map((c) => {
          const soilsTxt = (c.soils || []).map((s) => SOIL_MAP[s]?.[lang] || s).join(', ');
          const seasonsTxt = (c.seasons || []).map((s) => SEASON_MAP[s]?.[lang] || s).join(', ');
          const waterTxt = (c.water_needs || []).map((w) => WATER_MAP[w]?.[lang] || w).join(' / ');
          const scopeLabel =
            c.cultivation_status === 'major'
              ? lang === 'ta'
                ? 'தேனியில் முக்கியப் பயிர்'
                : 'Major in Theni'
              : lang === 'ta'
              ? 'குறிப்பிட்ட / மலைப் பகுதி'
              : 'Localized Pocket';

          return `
            <div class="card card-hover" style="display:flex;flex-direction:column;gap:10px;">
              <img src="${window.TheniApp.escapeHtml(c.image || 'images/hero-theni-valley.jpg')}" alt="${window.TheniApp.escapeHtml(c.name_en)}" class="card-img-top" loading="lazy" />
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
                <span class="badge badge-green">${window.TheniApp.escapeHtml(lang === 'ta' ? c.category_ta : c.category)}</span>
                <span class="badge ${c.cultivation_status === 'major' ? 'badge-blue' : 'badge-amber'}">${scopeLabel}</span>
              </div>
              <div>
                <h3 style="font-size:1.03rem;color:var(--green-950);">${window.TheniApp.escapeHtml(lang === 'ta' ? c.name_ta : c.name_en)}</h3>
                <div style="font-size:0.8rem;color:var(--slate-500);font-weight:600;">${window.TheniApp.escapeHtml(lang === 'ta' ? c.name_en : c.name_ta)}</div>
              </div>
              <p style="font-size:0.84rem;color:var(--slate-700);">${window.TheniApp.escapeHtml(lang === 'ta' ? c.notes_ta : c.notes_en)}</p>
              <div style="font-size:0.8rem;color:var(--slate-700);display:flex;flex-direction:column;gap:4px;border-top:1px solid var(--slate-100);padding-top:8px;">
                <span>📍 <strong>${lang === 'ta' ? 'ஏற்ற வட்டாரங்கள்' : 'Taluks'}:</strong> ${window.TheniApp.escapeHtml(lang === 'ta' ? c.suitable_taluks_ta : c.suitable_taluks_en)}</span>
                <span>🗓️ <strong>${lang === 'ta' ? 'பருவம்' : 'Season'}:</strong> ${window.TheniApp.escapeHtml(seasonsTxt)} • ⏱️ ${window.TheniApp.escapeHtml(c.duration_days)}</span>
                <span>🪨 <strong>${lang === 'ta' ? 'மண்' : 'Soil'}:</strong> ${window.TheniApp.escapeHtml(soilsTxt)}</span>
                <span>💧 <strong>${lang === 'ta' ? 'நீர்' : 'Water'}:</strong> ${window.TheniApp.escapeHtml(waterTxt)}</span>
                <span>🧪 <strong>${lang === 'ta' ? 'உர அளவு' : 'Fertilizer'}:</strong> ${window.TheniApp.escapeHtml(c.npk_kg_acre)}</span>
                <span>🦠 <strong>${lang === 'ta' ? 'பொதுவான நோய்கள்' : 'Common Diseases'}:</strong> ${window.TheniApp.escapeHtml(lang === 'ta' ? c.diseases_ta : c.diseases_en)}</span>
                <span>🌾 <strong>${lang === 'ta' ? 'அறுவடை' : 'Harvest'}:</strong> ${window.TheniApp.escapeHtml(lang === 'ta' ? c.harvest_ta : c.harvest_en)}</span>
              </div>
            </div>`;
        })
        .join('');
    } catch (err) {
      grid.innerHTML = `<div class="alert alert-error" style="grid-column:1/-1;">${window.TheniApp.escapeHtml(err.message)}</div>`;
    }
  }

  function refreshAll() {
    window.TheniApp.renderFarmerGuide('major-crops-guide', GUIDE);
    loadCrops();
  }

  document.addEventListener('DOMContentLoaded', () => {
    refreshAll();
    window.addEventListener('theni:langchange', refreshAll);

    document.getElementById('crops-search-input')?.addEventListener('input', loadCrops);
    document.getElementById('crops-scope-select')?.addEventListener('change', loadCrops);
    document.querySelectorAll('#crops-category-pills .pill-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCat = btn.getAttribute('data-cat');
        document.querySelectorAll('#crops-category-pills .pill-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        loadCrops();
      });
    });
  });
})();
