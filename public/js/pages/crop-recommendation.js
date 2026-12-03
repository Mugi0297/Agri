(function () {
  const GUIDE = {
    what_en: 'Suggests the top matching crops for your exact farm conditions in Theni District.',
    what_ta: 'தேனி மாவட்டத்தில் உங்கள் நிலத்திற்கு மிகவும் பொருந்தும் பயிர்களைப் பரிந்துரைக்கும்.',
    why_en: 'Choosing the right crop avoids water stress, soil mismatch, and crop loss.',
    why_ta: 'சரியான பயிரைத் தேர்ந்தெடுப்பது நீர் பற்றாக்குறை மற்றும் பயிர் நஷ்டத்தைத் தவிர்க்கும்.',
    how_en: 'Select your locality, soil type, season, and water availability, then click the green button.',
    how_ta: 'உங்கள் பகுதி, மண், பருவம் மற்றும் நீர் வசதியைத் தேர்ந்தெடுத்து பொத்தானை அழுத்தவும்.',
    result_en: 'Crop match cards with photographs, expected yield, NPK dosage, and Save option.',
    result_ta: 'பயிர் புகைப்படங்கள், எதிர்பார்க்கும் மகசூல், உர அளவு மற்றும் சேமிக்கும் வசதி கிடைக்கும்.'
  };

  let lastResult = null;

  async function loadLocalities() {
    const select = document.getElementById('rec-locality');
    if (!select) return;
    const prev = select.value;
    const session = window.TheniApp.getSession();
    try {
      const data = await window.TheniApp.apiFetch('/api/localities');
      const lang = window.TheniI18n.getLang();
      select.innerHTML = (data.localities || [])
        .map(
          (l) =>
            `<option value="${l.id}" ${(prev || session?.locality_id) === l.id ? 'selected' : ''}>${
              lang === 'ta' ? l.name_ta : l.name_en
            }</option>`
        )
        .join('');
    } catch {
      select.innerHTML = `<option value="theni">Theni</option>`;
    }
  }

  function renderResults(data) {
    lastResult = data;
    const header = document.getElementById('rec-results-header');
    const grid = document.getElementById('rec-results-grid');
    if (!header || !grid) return;

    const lang = window.TheniI18n.getLang();
    const locName = lang === 'ta' ? data.inputs.locality.name_ta : data.inputs.locality.name_en;

    header.innerHTML = `
      <div class="alert alert-success" style="flex-direction:column;gap:4px;">
        <div><strong>🌱 ${lang === 'ta' ? 'தமிழ்நாடு வேளாண் / தேனி பயிர் பொருத்த அமைப்பு' : window.TheniApp.escapeHtml(data.engine)}</strong></div>
        <div>${lang === 'ta' ? 'தேர்ந்தெடுக்கப்பட்ட பகுதி' : 'Tailored for'}: <strong>${window.TheniApp.escapeHtml(locName)}</strong> (${data.recommendations.length} ${lang === 'ta' ? 'பொருத்தமான பயிர்கள்' : 'matches'})</div>
        <div style="font-size:0.81rem;opacity:0.9;">ℹ️ ${window.TheniApp.escapeHtml(lang === 'ta' ? data.estimate_note_ta : data.estimate_note_en)}</div>
      </div>`;

    if (!data.recommendations.length) {
      grid.innerHTML = `<div class="card"><p>${lang === 'ta' ? 'இந்த அமைப்பிற்குப் பொருத்தமான பயிர்கள் இல்லை. நீர் அல்லது பருவத்தை மாற்றி முயற்சிக்கவும்.' : 'No high-confidence matches for this exact combination. Try adjusting water availability or season.'}</p></div>`;
      return;
    }

    grid.innerHTML = data.recommendations
      .map((crop) => {
        const reasons = lang === 'ta' ? crop.reasons_ta : crop.reasons_en;
        return `
          <div class="card card-hover" style="display:flex;flex-direction:column;justify-content:space-between;gap:10px;">
            <div>
              <img src="${window.TheniApp.escapeHtml(crop.image || 'images/hero-theni-valley.jpg')}" alt="${window.TheniApp.escapeHtml(crop.name_en)}" class="card-img-top" loading="lazy" />
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
                <span class="badge badge-green">${window.TheniApp.escapeHtml(lang === 'ta' ? (crop.category_ta || crop.category) : crop.category)}</span>
                <strong style="color:var(--green-800);font-size:1rem;">${crop.suitability_score}% ${lang === 'ta' ? 'பொருத்தம்' : 'Match'}</strong>
              </div>
              <div class="progress-bar-bg" style="margin-bottom:10px;">
                <div class="progress-bar-fill" style="width:${crop.suitability_score}%;"></div>
              </div>
              <h3 style="font-size:1.02rem;color:var(--green-950);margin-bottom:6px;">${window.TheniApp.escapeHtml(lang === 'ta' ? crop.name_ta : crop.name_en)}</h3>
              <p style="font-size:0.84rem;color:var(--slate-700);margin-bottom:8px;">${window.TheniApp.escapeHtml(lang === 'ta' ? crop.notes_ta : crop.notes_en)}</p>
              <div style="font-size:0.81rem;color:var(--slate-600);display:flex;flex-direction:column;gap:4px;">
                <span>⏱️ <strong>${lang === 'ta' ? 'காலம்' : 'Duration'}:</strong> ${window.TheniApp.escapeHtml(lang === 'ta' ? crop.duration_days.replace(/days/gi, 'நாட்கள்') : crop.duration_days)}</span>
                <span>📦 <strong>${lang === 'ta' ? 'மகசூல்' : 'Yield'}:</strong> ${window.TheniApp.escapeHtml(lang === 'ta' ? crop.expected_yield_ta : crop.expected_yield_en)}</span>
                <span>🧪 <strong>${lang === 'ta' ? 'உரம் (NPK)' : 'NPK'}:</strong> ${window.TheniApp.escapeHtml(crop.npk_kg_acre)}</span>
              </div>
              <ul style="margin:8px 0 0 18px;font-size:0.8rem;color:var(--green-800);">
                ${reasons.map((r) => `<li>${window.TheniApp.escapeHtml(r)}</li>`).join('')}
              </ul>
            </div>
            <button type="button" class="btn btn-sm btn-outline save-crop-btn" data-crop-id="${crop.id}">
              ⭐ ${lang === 'ta' ? 'விவசாயி முகப்பில் சேமி' : 'Save to Farmer Dashboard'}
            </button>
          </div>`;
      })
      .join('');

    grid.querySelectorAll('.save-crop-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-crop-id');
        const found = data.recommendations.find((c) => c.id === id);
        if (found) {
          window.TheniApp.saveCropRecommendation({ ...found, locality_name: locName });
          window.TheniApp.showToast(
            lang === 'ta' ? `${found.name_ta} முகப்பில் சேமிக்கப்பட்டது!` : `Saved ${found.name_en} to your Farmer Dashboard!`
          );
        }
      });
    });
  }

  async function runRecommendation() {
    const payload = {
      locality_id: document.getElementById('rec-locality').value || 'theni',
      soil_type: document.getElementById('rec-soil').value,
      season: document.getElementById('rec-season').value,
      water_availability: document.getElementById('rec-water').value,
      category: document.getElementById('rec-category')?.value || 'all',
      farm_acres: document.getElementById('rec-acres').value
    };
    try {
      const res = await window.TheniApp.apiFetch('/api/recommend-crop', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      renderResults(res);
    } catch (err) {
      window.TheniApp.showToast(err.message);
    }
  }

  document.addEventListener('DOMContentLoaded', async () => {
    window.TheniApp.renderFarmerGuide('crop-rec-guide', GUIDE);
    await loadLocalities();
    await runRecommendation();

    document.getElementById('crop-rec-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      runRecommendation();
    });

    window.addEventListener('theni:langchange', async () => {
      window.TheniApp.renderFarmerGuide('crop-rec-guide', GUIDE);
      await loadLocalities();
      if (lastResult) renderResults(lastResult);
    });
  });
})();
