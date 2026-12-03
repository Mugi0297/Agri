(function () {
  const GUIDE = {
    what_en: 'Inspects leaf photos using online AI vision or provides verified Theni disease reference guides.',
    what_ta: 'இலைப் புகைப்படத்தை ஆன்லைன் AI மூலம் ஆய்வு செய்கிறது அல்லது தேனி நோய் வழிகாட்டியை வழங்குகிறது.',
    why_en: 'Spotting leaf spots, mildew, or rot early protects your banana, grape, or paddy yield.',
    why_ta: 'இலைப்புள்ளி, சாம்பல் நோய் அல்லது அழுகலை ஆரம்பத்திலேயே கண்டறிந்தால் மகசூலைக் காக்கலாம்.',
    how_en: 'Pick your crop & taluk, upload or capture a clear leaf photo, and tap Analyze Leaf Photo.',
    how_ta: 'பயிர் & பகுதியைத் தேர்ந்தெடுத்து, தெளிவான இலைப் படத்தைப் பதிவேற்றி ஆய்வு செய்யவும்.',
    result_en: 'Clear crop & disease name in English and Tamil, symptoms, causes, treatment & prevention.',
    result_ta: 'தமிழ் & ஆங்கில நோய் பெயர், அறிகுறிகள், காரணங்கள், சிகிச்சை மற்றும் தடுப்பு முறைகள் கிடைக்கும்.'
  };

  const MAX_SIZE_BYTES = 4 * 1024 * 1024;
  const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

  let selectedFile = null;
  let isAnalyzing = false;
  let guides = [];
  let lastResponse = null;

  async function loadInitData() {
    const locSelect = document.getElementById('dis-locality');
    const banner = document.getElementById('vision-status-banner');
    const lang = window.TheniI18n.getLang();
    window.TheniApp.renderFarmerGuide('disease-guide', GUIDE);

    try {
      const [locRes, statusRes, guideRes] = await Promise.all([
        window.TheniApp.apiFetch('/api/localities'),
        window.TheniApp.apiFetch('/api/ai-status'),
        window.TheniApp.apiFetch('/api/disease-guides')
      ]);

      const prevLoc = locSelect.value;
      locSelect.innerHTML = (locRes.localities || [])
        .map((l) => `<option value="${l.id}">${lang === 'ta' ? l.name_ta : l.name_en}</option>`)
        .join('');
      if (prevLoc && locSelect.querySelector(`option[value="${prevLoc}"]`)) locSelect.value = prevLoc;

      const ds = statusRes.services.disease_detection;
      if (ds.status === 'active') {
        banner.innerHTML = `<div class="alert alert-success"><span>🤖</span><div><strong>${window.TheniApp.escapeHtml(lang === 'ta' ? ds.label_ta : ds.label_en)}</strong></div></div>`;
      } else {
        banner.innerHTML = `<div class="alert alert-info"><span>📘</span><div><strong>${window.TheniApp.escapeHtml(lang === 'ta' ? ds.label_ta : ds.label_en)}</strong></div></div>`;
      }

      guides = guideRes.guides || [];
      renderLibrary();
      if (lastResponse) renderResult(lastResponse);
    } catch (err) {
      banner.innerHTML = `<div class="alert alert-error"><span>⚠️</span><div>${window.TheniApp.escapeHtml(err.message)}</div></div>`;
    }
  }

  function renderLibrary() {
    const grid = document.getElementById('disease-library-grid');
    if (!grid) return;
    const lang = window.TheniI18n.getLang();
    grid.innerHTML = guides
      .map(
        (g) => `
        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
            <span class="badge badge-green">${window.TheniApp.escapeHtml(lang === 'ta' ? g.crop_ta : g.crop_en)}</span>
            <span style="font-size:0.76rem;color:var(--slate-500);">📍 ${window.TheniApp.escapeHtml(lang === 'ta' ? g.hotspots_ta : g.hotspots_en)}</span>
          </div>
          <h4 style="color:var(--green-950);margin-bottom:6px;">${window.TheniApp.escapeHtml(lang === 'ta' ? g.disease_ta : g.disease_en)}</h4>
          <p style="font-size:0.84rem;color:var(--slate-700);margin-bottom:8px;"><strong>${lang === 'ta' ? 'அறிகுறிகள்' : 'Symptoms'}:</strong> ${window.TheniApp.escapeHtml(lang === 'ta' ? g.symptoms_ta : g.symptoms_en)}</p>
          <p style="font-size:0.82rem;color:var(--green-800);margin-bottom:5px;"><strong>🌿 ${lang === 'ta' ? 'இயற்கை & தடுப்பு' : 'Organic & Prevention'}:</strong> ${window.TheniApp.escapeHtml(lang === 'ta' ? g.organic_control_ta : g.organic_control_en)}</p>
          <p style="font-size:0.82rem;color:var(--slate-600);"><strong>🧪 ${lang === 'ta' ? 'பரிந்துரைக்கப்பட்ட சிகிச்சை' : 'Treatment'}:</strong> ${window.TheniApp.escapeHtml(lang === 'ta' ? g.chemical_control_ta : g.chemical_control_en)}</p>
        </div>`
      )
      .join('');
  }

  function showValidationError(msg) {
    const errBox = document.getElementById('dis-validation-error');
    if (!errBox) return;
    if (!msg) {
      errBox.style.display = 'none';
      errBox.textContent = '';
    } else {
      errBox.textContent = msg;
      errBox.style.display = 'flex';
    }
  }

  function handleFile(file) {
    const lang = window.TheniI18n.getLang();
    showValidationError('');
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      selectedFile = null;
      showValidationError(
        lang === 'ta'
          ? 'JPG, PNG அல்லது WEBP வடிவப் படங்கள் மட்டுமே அனுமதிக்கப்படும்.'
          : 'Only JPG, PNG, and WEBP images are supported.'
      );
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      selectedFile = null;
      showValidationError(
        lang === 'ta'
          ? 'படத்தின் அளவு 4 MB-க்குள் இருக்க வேண்டும்.'
          : 'Image size must be 4 MB or smaller.'
      );
      return;
    }

    selectedFile = file;
    const wrap = document.getElementById('dis-preview-wrap');
    const img = document.getElementById('dis-preview-img');
    const nameEl = document.getElementById('dis-file-name');
    const reader = new FileReader();
    reader.onload = (e) => {
      img.src = e.target.result;
      nameEl.textContent = `${file.name} (${Math.max(1, Math.round(file.size / 1024))} KB)`;
      wrap.style.display = 'block';
    };
    reader.readAsDataURL(file);
  }

  function resetAnalyzer() {
    selectedFile = null;
    lastResponse = null;
    document.getElementById('dis-file').value = '';
    document.getElementById('dis-camera-file').value = '';
    document.getElementById('dis-preview-wrap').style.display = 'none';
    document.getElementById('dis-reset-btn').style.display = 'none';
    showValidationError('');
    const lang = window.TheniI18n.getLang();
    document.getElementById('disease-result-box').innerHTML = `<p>${
      lang === 'ta'
        ? "பாதிக்கப்பட்ட இலையின் தெளிவான புகைப்படத்தைத் தேர்ந்தெடுத்து 'இலையை ஆய்வு செய்க' என்பதை அழுத்தவும்."
        : "Upload or capture a clear close-up photo of the affected leaf, then click 'Analyze Leaf Photo'."
    }</p>`;
  }

  function renderResult(data) {
    lastResponse = data;
    const box = document.getElementById('disease-result-box');
    const resetBtn = document.getElementById('dis-reset-btn');
    const lang = window.TheniI18n.getLang();
    if (resetBtn) resetBtn.style.display = 'inline-flex';

    if (data.mode === 'live-ai') {
      const a = data.analysis;
      if (!a.is_plant_image) {
        box.innerHTML = `
          <div class="alert alert-warn" style="margin-bottom:12px;">
            <span>📷</span>
            <div>
              <strong>${lang === 'ta' ? 'தெளிவான இலைப் படம் தேவை' : 'Clear Leaf Image Required'}</strong><br/>
              <span>${window.TheniApp.escapeHtml(lang === 'ta' ? a.symptoms_ta : a.symptoms_en)}</span>
            </div>
          </div>`;
        return;
      }

      const confHtml =
        a.confidence_reliable && typeof a.confidence_score === 'number'
          ? `<span class="badge badge-blue">${lang === 'ta' ? 'நம்பகத்தன்மை' : 'Confidence'}: ${a.confidence_score}%</span>`
          : '';

      const diseaseDisplay =
        lang === 'ta'
          ? `${a.disease_name_ta} (${a.disease_name_en})`
          : `${a.disease_name_en} (${a.disease_name_ta})`;
      const cropDisplay = lang === 'ta' ? `${a.crop_ta} (${a.crop_en})` : `${a.crop_en} (${a.crop_ta})`;

      box.innerHTML = `
        <div class="alert ${a.is_healthy ? 'alert-success' : 'alert-warn'}" style="margin-bottom:12px;">
          <span>${a.is_healthy ? '🌿' : '🔬'}</span>
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;width:100%;">
            <strong>${a.is_healthy ? (lang === 'ta' ? 'ஆரோக்கியமான இலை' : 'Healthy Leaf Detected') : (lang === 'ta' ? 'AI நோய் ஆய்வு முடிவு' : 'AI Leaf Analysis Result')}</strong>
            ${confHtml}
          </div>
        </div>
        <h4 style="color:var(--green-950);margin-bottom:4px;">${window.TheniApp.escapeHtml(diseaseDisplay)}</h4>
        <div style="font-size:0.84rem;color:var(--slate-600);margin-bottom:10px;">🌱 <strong>${lang === 'ta' ? 'பயிர்' : 'Crop'}:</strong> ${window.TheniApp.escapeHtml(cropDisplay)}</div>
        <div style="display:flex;flex-direction:column;gap:8px;font-size:0.88rem;color:var(--slate-700);">
          <p><strong>👁️ ${lang === 'ta' ? 'அறிகுறிகள்' : 'Symptoms Observed'}:</strong> ${window.TheniApp.escapeHtml(lang === 'ta' ? a.symptoms_ta : a.symptoms_en)}</p>
          <p><strong>🔎 ${lang === 'ta' ? 'காரணங்கள்' : 'Possible Causes'}:</strong> ${window.TheniApp.escapeHtml(lang === 'ta' ? a.causes_ta : a.causes_en)}</p>
          <p style="color:var(--green-800);"><strong>💊 ${lang === 'ta' ? 'சிகிச்சை முறை' : 'Recommended Treatment'}:</strong> ${window.TheniApp.escapeHtml(lang === 'ta' ? a.treatment_ta : a.treatment_en)}</p>
          <p><strong>🛡️ ${lang === 'ta' ? 'தடுப்பு முறைகள்' : 'Prevention Methods'}:</strong> ${window.TheniApp.escapeHtml(lang === 'ta' ? a.prevention_ta : a.prevention_en)}</p>
        </div>
        <div style="margin-top:14px;">
          <a href="farmer-assistance.html" class="btn btn-sm btn-outline">${lang === 'ta' ? 'வேளாண் அலுவலரிடம் உறுதிப்படுத்த →' : 'Confirm with Theni Agricultural Officer →'}</a>
        </div>
      `;
      return;
    }

    const ref = (data.referenceGuides || [])[0];
    box.innerHTML = `
      <div class="alert alert-info" style="margin-bottom:14px;">
        <span>📘</span>
        <div>
          <strong>${lang === 'ta' ? 'கல்வி குறிப்பு நூலக முறை (AI கணிப்பு அல்ல)' : 'Reference Library Mode (Not an AI Image Diagnosis)'}</strong><br/>
          <span>${window.TheniApp.escapeHtml(lang === 'ta' ? data.message_ta : data.message_en)}</span>
          <div style="font-size:0.79rem;margin-top:6px;">${lang === 'ta' ? 'சரிபார்க்கப்பட்ட படம்' : 'Uploaded photo'}: ${window.TheniApp.escapeHtml(data.imageMeta.originalName)} (${data.imageMeta.sizeKB} KB)</div>
        </div>
      </div>
      ${
        ref
          ? `<div style="padding:14px;border:1px solid var(--green-100);background:var(--green-50);border-radius:10px;">
              <span class="badge badge-green" style="margin-bottom:6px;">${lang === 'ta' ? 'கல்வி வழிகாட்டி' : 'Educational Reference'}: ${window.TheniApp.escapeHtml(lang === 'ta' ? ref.crop_ta : ref.crop_en)}</span>
              <h4 style="margin-bottom:6px;">${window.TheniApp.escapeHtml(lang === 'ta' ? ref.disease_ta : ref.disease_en)} (${window.TheniApp.escapeHtml(lang === 'ta' ? ref.disease_en : ref.disease_ta)})</h4>
              <p style="font-size:0.86rem;margin-bottom:6px;"><strong>${lang === 'ta' ? 'அறிகுறிகள்' : 'Symptoms'}:</strong> ${window.TheniApp.escapeHtml(lang === 'ta' ? ref.symptoms_ta : ref.symptoms_en)}</p>
              <p style="font-size:0.84rem;color:var(--green-800);margin-bottom:5px;"><strong>🌿 ${lang === 'ta' ? 'இயற்கை & தடுப்பு' : 'Prevention & Organic Care'}:</strong> ${window.TheniApp.escapeHtml(lang === 'ta' ? ref.organic_control_ta : ref.organic_control_en)}</p>
              <p style="font-size:0.84rem;color:var(--slate-700);"><strong>🧪 ${lang === 'ta' ? 'சிகிச்சை வழிகாட்டி' : 'Treatment Guide'}:</strong> ${window.TheniApp.escapeHtml(lang === 'ta' ? ref.chemical_control_ta : ref.chemical_control_en)}</p>
            </div>`
          : ''
      }
      <div style="margin-top:12px;">
        <a href="farmer-assistance.html" class="btn btn-sm btn-outline">${lang === 'ta' ? 'வேளாண் அலுவலருக்கு கோரிக்கை அனுப்புக →' : 'Ask Theni Agricultural Officer →'}</a>
      </div>
    `;
  }

  document.addEventListener('DOMContentLoaded', () => {
    loadInitData();
    window.addEventListener('theni:langchange', loadInitData);

    const dropzone = document.getElementById('dis-dropzone');
    const fileInput = document.getElementById('dis-file');
    const camInput = document.getElementById('dis-camera-file');

    dropzone?.addEventListener('click', () => fileInput.click());
    document.getElementById('dis-camera-btn')?.addEventListener('click', () => camInput.click());
    document.getElementById('dis-reset-btn')?.addEventListener('click', resetAnalyzer);

    fileInput?.addEventListener('change', (e) => handleFile(e.target.files[0]));
    camInput?.addEventListener('change', (e) => handleFile(e.target.files[0]));

    dropzone?.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropzone.classList.add('dragover');
    });
    dropzone?.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
    dropzone?.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzone.classList.remove('dragover');
      if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]);
    });

    document.getElementById('disease-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (isAnalyzing) return;
      const lang = window.TheniI18n.getLang();
      if (!selectedFile) {
        showValidationError(
          lang === 'ta' ? 'முதலில் இலைப் புகைப்படத்தைத் தேர்ந்தெடுக்கவும்.' : 'Please select or capture a crop leaf image first.'
        );
        return;
      }
      showValidationError('');
      isAnalyzing = true;
      const btn = document.getElementById('dis-submit-btn');
      const box = document.getElementById('disease-result-box');
      btn.disabled = true;
      btn.textContent = lang === 'ta' ? 'ஆய்வு செய்கிறது...' : 'Analyzing...';
      box.innerHTML = `<div class="alert alert-info">⏳ ${lang === 'ta' ? 'உங்கள் இலைப் படம் ஆய்வு செய்யப்படுகிறது...' : 'Analyzing your leaf photo, please wait...'}</div>`;

      const formData = new FormData();
      formData.append('image', selectedFile);
      formData.append('crop', document.getElementById('dis-crop').value);
      formData.append('locality_id', document.getElementById('dis-locality').value);
      formData.append('language', lang);

      try {
        const res = await fetch(window.TheniApp.getApiUrl('/api/disease-detect'), { method: 'POST', body: formData });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(lang === 'ta' && data.error_ta ? data.error_ta : data.error || 'Upload failed');
        }
        renderResult(data);
      } catch (err) {
        box.innerHTML = `<div class="alert alert-error">${window.TheniApp.escapeHtml(err.message)}</div>`;
      } finally {
        isAnalyzing = false;
        btn.disabled = false;
        btn.textContent = lang === 'ta' ? 'இலையை ஆய்வு செய்க' : 'Analyze Leaf Photo';
      }
    });
  });
})();
