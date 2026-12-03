(function () {
  const GUIDE = {
    what_en: 'Explains Theni soil types with photos, NPK fertilizer bag counts, and local Soil Labs.',
    what_ta: 'தேனி மண் வகைகளைப் படங்களுடன் விளக்கி, ஏக்கருக்குத் தேவையான உர மூட்டைகளைக் கணக்கிடும்.',
    why_en: 'Balanced fertilizer saves money and protects long-term soil fertility.',
    why_ta: 'சரியான அளவு உரமிடுதல் செலவைக் குறைத்து மண்ணின் வளத்தைப் பாதுகாக்கும்.',
    how_en: 'Tap a soil type tab to read care tips, or enter your crop and acres in the calculator.',
    how_ta: 'மண் வகையைத் தட்டிப் பார்க்கவும் அல்லது பயிர் & ஏக்கர் அளவை உள்ளிட்டுக் கணக்கிடவும்.',
    result_en: 'Exact Urea, DAP, MOP, and compost requirements plus Soil Lab addresses.',
    result_ta: 'தேவையான யூரியா, டிஏபி, பொட்டாஷ் மற்றும் தொழுஉர அளவுகள் கிடைக்கும்.'
  };

  let soilData = null;
  let activeSoilId = 'red_loam';

  const CROP_NPK = {
    paddy: { n: 60, p: 20, k: 20, fym_t: 5, en: 'Paddy', ta: 'நெல்' },
    grapes: { n: 120, p: 120, k: 240, fym_t: 10, en: 'Panneer Grapes', ta: 'பன்னீர் திராட்சை' },
    cotton: { n: 48, p: 24, k: 24, fym_t: 5, en: 'Cotton', ta: 'பருத்தி' },
    maize: { n: 54, p: 25, k: 20, fym_t: 5, en: 'Maize', ta: 'மக்காச்சோளம்' },
    tomato: { n: 60, p: 80, k: 60, fym_t: 8, en: 'Tomato', ta: 'தக்காளி' },
    cardamom: { n: 30, p: 30, k: 60, fym_t: 6, en: 'Cardamom', ta: 'ஏலக்காய்' },
    groundnut: { n: 10, p: 20, k: 30, fym_t: 5, en: 'Groundnut', ta: 'நிலக்கடலை' }
  };

  function renderSoilTabs() {
    if (!soilData) return;
    const pills = document.getElementById('soil-pills');
    const card = document.getElementById('soil-detail-card');
    const lang = window.TheniI18n.getLang();

    pills.innerHTML = (soilData.soil_types || [])
      .map(
        (s) =>
          `<button type="button" class="pill-btn ${s.id === activeSoilId ? 'active' : ''}" data-soil="${s.id}">
            ${window.TheniApp.escapeHtml(lang === 'ta' ? s.name_ta : s.name_en)}
          </button>`
      )
      .join('');

    pills.querySelectorAll('.pill-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeSoilId = btn.getAttribute('data-soil');
        renderSoilTabs();
      });
    });

    const selected = (soilData.soil_types || []).find((s) => s.id === activeSoilId) || soilData.soil_types[0];
    if (selected) {
      const cropsList =
        lang === 'ta'
          ? selected.recommended_crops_ta || selected.recommended_crops || []
          : selected.recommended_crops_en || selected.recommended_crops || [];
      card.innerHTML = `
        <div class="grid grid-2" style="grid-template-columns:0.85fr 1.45fr;align-items:center;">
          <img src="${window.TheniApp.escapeHtml(selected.image || 'images/red-soil-field.jpg')}" alt="${window.TheniApp.escapeHtml(selected.name_en)}" style="width:100%;aspect-ratio:16/10;object-fit:cover;border-radius:12px;" />
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:8px;">
              <h3 style="color:var(--green-950);">${window.TheniApp.escapeHtml(lang === 'ta' ? selected.name_ta : selected.name_en)}</h3>
              <span class="badge badge-green">${lang === 'ta' ? 'மண் pH' : 'Soil pH'}: ${selected.ph_range}</span>
            </div>
            <p style="font-size:0.88rem;color:var(--slate-600);margin-bottom:6px;"><strong>📍 ${lang === 'ta' ? 'பகுதிகள்' : 'Theni Areas'}:</strong> ${window.TheniApp.escapeHtml(lang === 'ta' ? selected.prevalence_ta : selected.prevalence_en)}</p>
            <p style="font-size:0.88rem;color:var(--slate-700);margin-bottom:10px;">${window.TheniApp.escapeHtml(lang === 'ta' ? selected.characteristics_ta : selected.characteristics_en)}</p>
            <div class="alert alert-success" style="margin-bottom:10px;font-size:0.86rem;">
              <span>🧪</span>
              <div><strong>${lang === 'ta' ? 'உரப் பரிந்துரை' : 'Nutrient Guidance'}:</strong> ${window.TheniApp.escapeHtml(lang === 'ta' ? selected.nutrient_guidance_ta : selected.nutrient_guidance_en)}</div>
            </div>
            <div>
              <strong style="font-size:0.84rem;">${lang === 'ta' ? 'சிறந்த பயிர்கள்' : 'Best Suited Crops'}:</strong>
              ${cropsList.map((c) => `<span class="badge badge-slate" style="margin:2px;">${window.TheniApp.escapeHtml(c)}</span>`).join('')}
            </div>
          </div>
        </div>
      `;
    }
  }

  function renderLabsAndOrganic() {
    if (!soilData) return;
    const lang = window.TheniI18n.getLang();

    document.getElementById('soil-labs-list').innerHTML = (soilData.soil_testing_labs || [])
      .map(
        (lab) => `
        <div style="padding:12px;border:1px solid var(--slate-200);border-radius:10px;background:var(--green-50);">
          <strong style="color:var(--green-950);">${window.TheniApp.escapeHtml(lang === 'ta' ? lab.name_ta : lab.name_en)}</strong>
          <div style="font-size:0.83rem;color:var(--slate-700);margin-top:4px;">📍 ${window.TheniApp.escapeHtml(lang === 'ta' ? lab.address_ta : lab.address_en)}</div>
          <div style="font-size:0.82rem;color:var(--green-800);margin-top:4px;">🔬 ${window.TheniApp.escapeHtml(lang === 'ta' ? lab.services_ta : lab.services_en)}</div>
        </div>`
      )
      .join('');

    document.getElementById('organic-grid').innerHTML = (soilData.organic_amendments || [])
      .map(
        (org) => `
        <div class="card">
          <span class="badge badge-green" style="margin-bottom:8px;">${lang === 'ta' ? 'இயற்கை & உயிர் உரம்' : 'Organic / Bio'}</span>
          <h4 style="color:var(--green-950);margin-bottom:6px;">${window.TheniApp.escapeHtml(lang === 'ta' ? org.name_ta : org.name_en)}</h4>
          <p style="font-size:0.86rem;color:var(--slate-600);">${window.TheniApp.escapeHtml(lang === 'ta' ? org.benefit_ta : org.benefit_en)}</p>
        </div>`
      )
      .join('');
  }

  function calculateFertilizer() {
    const cropKey = document.getElementById('calc-crop').value;
    const acres = Math.max(0.5, Number(document.getElementById('calc-acres').value) || 1);
    const spec = CROP_NPK[cropKey] || CROP_NPK.paddy;

    const totalN = spec.n * acres;
    const totalP = spec.p * acres;
    const totalK = spec.k * acres;
    const dapKg = Math.round(totalP / 0.46);
    const nFromDap = dapKg * 0.18;
    const ureaKg = Math.max(0, Math.round((totalN - nFromDap) / 0.46));
    const mopKg = Math.round(totalK / 0.6);
    const fymTonnes = (spec.fym_t * acres).toFixed(1);

    const lang = window.TheniI18n.getLang();
    const cropTitle = lang === 'ta' ? spec.ta : spec.en;
    document.getElementById('fert-calc-result').innerHTML =
      lang === 'ta'
        ? `<div class="alert alert-success" style="flex-direction:column;gap:5px;">
            <strong>${cropTitle} • ${acres} ஏக்கர் (${totalN}:${totalP}:${totalK} கிலோ NPK)</strong>
            <div>• <strong>யூரியா (46% N):</strong> ~${ureaKg} கிலோ (${(ureaKg / 45).toFixed(1)} மூட்டை - 45 கிலோ)</div>
            <div>• <strong>டிஏபி (18:46:0):</strong> ~${dapKg} கிலோ (${(dapKg / 50).toFixed(1)} மூட்டை - 50 கிலோ)</div>
            <div>• <strong>பொட்டாஷ் (MOP 60% K):</strong> ~${mopKg} கிலோ (${(mopKg / 50).toFixed(1)} மூட்டை - 50 கிலோ)</div>
            <div>• <strong>தொழுஉரம் / மண்புழு உரம்:</strong> ${fymTonnes} டன்</div>
            <small style="opacity:0.88;">குறிப்பு: தேனி அல்லது பெரியகுளம் மண் பரிசோதனை அட்டை அடிப்படையில் அளவை சரிசெய்யவும்.</small>
          </div>`
        : `<div class="alert alert-success" style="flex-direction:column;gap:5px;">
            <strong>${cropTitle} • ${acres} Acres (${totalN}:${totalP}:${totalK} kg NPK)</strong>
            <div>• <strong>Urea (46% N):</strong> ~${ureaKg} kg (${(ureaKg / 45).toFixed(1)} bags of 45kg)</div>
            <div>• <strong>DAP (18:46:0):</strong> ~${dapKg} kg (${(dapKg / 50).toFixed(1)} bags of 50kg)</div>
            <div>• <strong>MOP (60% K):</strong> ~${mopKg} kg (${(mopKg / 50).toFixed(1)} bags of 50kg)</div>
            <div>• <strong>Farmyard Manure / Compost:</strong> ${fymTonnes} tonnes</div>
            <small style="opacity:0.88;">Note: Adjust exact dosage after receiving a Soil Health Card from Theni or Periyakulam Soil Lab.</small>
          </div>`;
  }

  async function init() {
    window.TheniApp.renderFarmerGuide('soil-guide', GUIDE);
    try {
      soilData = await window.TheniApp.apiFetch('/api/soil-fertilizer');
      renderSoilTabs();
      renderLabsAndOrganic();
      calculateFertilizer();
    } catch (err) {
      document.getElementById('soil-detail-card').innerHTML = `<div class="alert alert-error">${window.TheniApp.escapeHtml(err.message)}</div>`;
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    init();
    document.getElementById('fert-calc-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      calculateFertilizer();
    });
    window.addEventListener('theni:langchange', () => {
      window.TheniApp.renderFarmerGuide('soil-guide', GUIDE);
      renderSoilTabs();
      renderLabsAndOrganic();
      calculateFertilizer();
    });
  });
})();
